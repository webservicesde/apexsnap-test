import type { APIRoute } from 'astro';
import Stripe from 'stripe';
import { db, isConfigValid } from '../../lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const { sessionId, invoiceId, amount } = await request.json();
    if (!sessionId || !invoiceId || !amount) {
      return new Response(JSON.stringify({ error: 'Session ID, Invoice ID, and amount are required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const stripeSecretKey = import.meta.env.STRIPE_SECRET_KEY;

    if (stripeSecretKey && stripeSecretKey !== 'your_stripe_secret_key_here') {
      const stripe = new Stripe(stripeSecretKey);
      
      // Retrieve session from Stripe
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      
      if (session.payment_status !== 'paid') {
        return new Response(JSON.stringify({ error: 'Payment has not been completed.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // If Firebase is configured, perform secure server-side database update
      if (isConfigValid && db) {
        const ref = doc(db, 'invoices', invoiceId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const inv = snap.data();
          
          const subtotalPaid = (session.amount_subtotal || 0) / 100;
          const taxPaid = (session.total_details?.amount_tax || 0) / 100;
          const totalPaid = (session.amount_total || 0) / 100;
          
          const actualTaxRate = subtotalPaid > 0 ? (taxPaid / subtotalPaid) * 100 : (inv.taxRate || 8.0);
          
          // Recalculate invoice taxes based on the actual tax rate
          const baseSubtotal = inv.subtotal !== undefined ? inv.subtotal : (inv.amountDue / (1 + (inv.taxRate || 8.0) / 100));
          const newTaxAmount = baseSubtotal * (actualTaxRate / 100);
          const newAmountDue = baseSubtotal + newTaxAmount;
          
          const currentPaid = inv.amountPaid || 0;
          const newPaid = currentPaid + totalPaid;
          const status = newPaid >= (newAmountDue - 0.05) ? 'paid' : 'partially-paid'; // allow minor rounding tolerance
          
          await updateDoc(ref, {
            taxRate: actualTaxRate,
            taxAmount: newTaxAmount,
            amountDue: newAmountDue,
            amountPaid: newPaid,
            status
          });
          
          // Also update the associated booking if it exists
          if (inv.bookingId) {
            const bookingRef = doc(db, 'bookings', inv.bookingId);
            await updateDoc(bookingRef, {
              taxRate: actualTaxRate,
              tax: newTaxAmount,
              totalPrice: newAmountDue
            });
          }
        }
      }

      return new Response(JSON.stringify({ verified: true, mockMode: false }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } else {
      // Mock Sandbox Checkout Verification
      console.log(`[Stripe Sandbox Simulation] Verifying mock checkout session: ${sessionId}`);
      
      // Delay slightly to simulate network verification latency
      await new Promise(resolve => setTimeout(resolve, 800));

      // In mock mode, the client-side database (LocalStorage) must be updated by the client
      return new Response(JSON.stringify({ verified: true, mockMode: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  } catch (error: any) {
    console.error("Error verifying Stripe Checkout session:", error);
    return new Response(JSON.stringify({ error: error.message || 'Server error.' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
