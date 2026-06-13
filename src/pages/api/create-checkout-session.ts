import type { APIRoute } from 'astro';
import Stripe from 'stripe';
import { db, isConfigValid } from '../../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const { invoiceId, amount, customerEmail } = await request.json();
    if (!invoiceId || !amount) {
      return new Response(JSON.stringify({ error: 'Invoice ID and amount are required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const stripeSecretKey = import.meta.env.STRIPE_SECRET_KEY;
    
    // In Astro, request.url can be used to resolve the site base URL dynamically
    const requestUrl = new URL(request.url);
    const siteUrl = `${requestUrl.protocol}//${requestUrl.host}`;

    if (stripeSecretKey && stripeSecretKey !== 'your_stripe_secret_key_here') {
      const stripe = new Stripe(stripeSecretKey);

      // Fetch the invoice's original estimated tax rate from Firestore to calculate pre-tax subtotal
      let invoiceTaxRate = 8.0;
      if (isConfigValid && db) {
        try {
          const invoiceRef = doc(db, 'invoices', invoiceId);
          const invoiceSnap = await getDoc(invoiceRef);
          if (invoiceSnap.exists()) {
            const invData = invoiceSnap.data();
            invoiceTaxRate = invData.taxRate !== undefined ? invData.taxRate : 8.0;
          }
        } catch (dbError) {
          console.error("Error fetching invoice for tax calculation:", dbError);
        }
      }

      // Back-calculate the pre-tax subtotal of the payment amount
      const preTaxAmount = Number(amount) / (1 + invoiceTaxRate / 100);

      // Create a Stripe Checkout Session
      let session: Stripe.Checkout.Session;
      try {
        session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          customer_email: customerEmail || undefined,
          billing_address_collection: 'required',
          line_items: [
            {
              price_data: {
                currency: 'usd',
                product_data: {
                  name: `Event Activation Payment - Invoice #${invoiceId}`,
                  description: `Payment for booking associated with invoice ${invoiceId}`,
                },
                unit_amount: Math.round(preTaxAmount * 100), // amount in cents
                tax_behavior: 'exclusive', // Let Stripe add calculated tax on top of this subtotal
              },
              quantity: 1,
            },
          ],
          mode: 'payment',
          success_url: `${siteUrl}/portal?session_id={CHECKOUT_SESSION_ID}&invoiceId=${invoiceId}&amount=${amount}`,
          cancel_url: `${siteUrl}/portal?payment=cancelled`,
          automatic_tax: { enabled: true } // Stripe automatic tax calculation enabled
        });
      } catch (taxError: any) {
        console.warn("Stripe Automatic Tax creation failed, retrying without automatic tax:", taxError.message);
        // Fallback: retry without automatic tax, using the total amount directly
        session = await stripe.checkout.sessions.create({
          payment_method_types: ['card'],
          customer_email: customerEmail || undefined,
          billing_address_collection: 'required',
          line_items: [
            {
              price_data: {
                currency: 'usd',
                product_data: {
                  name: `Event Activation Payment - Invoice #${invoiceId}`,
                  description: `Payment for booking associated with invoice ${invoiceId}`,
                },
                unit_amount: Math.round(Number(amount) * 100), // amount in cents (use full amount)
              },
              quantity: 1,
            },
          ],
          mode: 'payment',
          success_url: `${siteUrl}/portal?session_id={CHECKOUT_SESSION_ID}&invoiceId=${invoiceId}&amount=${amount}`,
          cancel_url: `${siteUrl}/portal?payment=cancelled`,
          automatic_tax: { enabled: false }
        });
      }

      return new Response(JSON.stringify({ url: session.url }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } else {
      // Mock Sandbox Checkout Simulation
      // Generates a mock session and redirects back to the portal success redirect
      console.log(`[Stripe Sandbox Simulation] Creating mock checkout session for Invoice ${invoiceId} ($${amount})`);
      const mockSessionId = `mock_sess_${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
      const mockCheckoutUrl = `${siteUrl}/portal?session_id=${mockSessionId}&invoiceId=${invoiceId}&amount=${amount}&sandbox=true`;
      
      // Delay slightly to simulate network latency
      await new Promise(resolve => setTimeout(resolve, 800));

      return new Response(JSON.stringify({ url: mockCheckoutUrl }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  } catch (error: any) {
    console.error("Error creating Stripe Checkout session:", error);
    return new Response(JSON.stringify({ error: error.message || 'Server error.' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
