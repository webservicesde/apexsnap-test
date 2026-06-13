import type { APIRoute } from 'astro';
import { sendNotificationEmail } from '../../lib/email';
import type { Booking } from '../../lib/db';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { type, booking } = body as {
      type: 'registered' | 'confirmed' | 'cancelled' | 'day_of_event' | 'admin_alert';
      booking: Booking;
    };

    if (!type || !booking) {
      return new Response(JSON.stringify({ error: 'Missing type or booking payload.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    console.log(`API Notification Request: Type=${type}, BookingID=${booking.id}`);
    const success = await sendNotificationEmail(type, booking);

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
