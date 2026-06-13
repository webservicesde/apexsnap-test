import type { APIRoute } from 'astro';
import Stripe from 'stripe';
import { db, isConfigValid } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  try {
    const requestUrl = new URL(request.url);
    const invoiceId = requestUrl.searchParams.get('invoiceId');
    const queryAmount = requestUrl.searchParams.get('amount');
    const queryEmail = requestUrl.searchParams.get('email') || requestUrl.searchParams.get('customerEmail');

    if (!invoiceId) {
      return new Response('Missing invoiceId parameter.', { status: 400 });
    }

    const stripeSecretKey = import.meta.env.STRIPE_SECRET_KEY;
    const siteUrl = `${requestUrl.protocol}//${requestUrl.host}`;

    let amount = queryAmount ? Number(queryAmount) : 0;
    let customerEmail = queryEmail || '';
    let foundInvoice = false;

    // 1. Fetch live data from Firestore if database is configured
    if (isConfigValid && db) {
      try {
        const invoiceRef = doc(db, 'invoices', invoiceId);
        const invoiceSnap = await getDoc(invoiceRef);
        if (invoiceSnap.exists()) {
          const invData = invoiceSnap.data();
          amount = invData.amountDue - invData.amountPaid;
          foundInvoice = true;

          // Fetch associated booking for customer email
          if (invData.bookingId) {
            const bookingRef = doc(db, 'bookings', invData.bookingId);
            const bookingSnap = await getDoc(bookingRef);
            if (bookingSnap.exists()) {
              customerEmail = bookingSnap.data().customerEmail || customerEmail;
            }
          }
        }
      } catch (dbError) {
        console.error("Error fetching invoice/booking from Firestore in /pay route:", dbError);
      }
    }

    // 2. Validate amount
    if (amount <= 0 && foundInvoice) {
      // Balance is already paid! Redirect to portal with success or message
      return Response.redirect(`${siteUrl}/portal?payment=paid-already`, 303);
    }
    if (amount <= 0) {
      amount = 100; // fallback default
    }

    // 3. Initiate Stripe or Mock Sandbox redirect
    if (stripeSecretKey && stripeSecretKey !== 'your_stripe_secret_key_here') {
      const stripe = new Stripe(stripeSecretKey);

      // Create a Stripe Checkout Session charging the exact balance due
      const session = await stripe.checkout.sessions.create({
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
              unit_amount: Math.round(amount * 100), // amount in cents
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${siteUrl}/portal?session_id={CHECKOUT_SESSION_ID}&invoiceId=${invoiceId}&amount=${amount}`,
        cancel_url: `${siteUrl}/portal?payment=cancelled`,
        automatic_tax: { enabled: false }
      });

      return Response.redirect(session.url!, 303);
    } else {
      // Mock Sandbox Checkout Simulation
      console.log(`[Stripe Sandbox Simulation GET /pay] Creating mock checkout redirect for Invoice ${invoiceId} ($${amount})`);
      const mockSessionId = `mock_sess_${Math.random().toString(36).substring(2, 12).toUpperCase()}`;
      const mockCheckoutUrl = `${siteUrl}/portal?session_id=${mockSessionId}&invoiceId=${invoiceId}&amount=${amount}&sandbox=true`;
      
      return Response.redirect(mockCheckoutUrl, 303);
    }
  } catch (error: any) {
    console.error("Error in GET /pay route:", error);
    return new Response(`Server Error: ${error.message || 'An error occurred.'}`, { status: 500 });
  }
};
