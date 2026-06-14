import type { APIRoute } from 'astro';
import { sendNotificationEmail, sendLeadNotificationEmail } from '../../lib/email';
import type { Booking, Lead } from '../../lib/db';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { type, booking, lead } = body as {
      type: 'registered' | 'confirmed' | 'cancelled' | 'day_of_event' | 'admin_alert' | 'lead_alert' | 'price_revised';
      booking?: Booking;
      lead?: Lead;
    };

    if (!type || (!booking && !lead)) {
      return new Response(JSON.stringify({ error: 'Missing type, booking, or lead payload.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    console.log(`API Notification Request: Type=${type}, ID=${booking?.id || lead?.id}`);
    
    let success = false;
    if (type === 'lead_alert' && lead) {
      success = await sendLeadNotificationEmail(lead);
    } else if (booking) {
      success = await sendNotificationEmail(type as any, booking);
    }

    return new Response(JSON.stringify({ success }), {
      status: success ? 200 : 500,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    console.error("Error in notify api endpoint:", error);
    return new Response(JSON.stringify({ error: error.message || 'Server error processing notification.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
