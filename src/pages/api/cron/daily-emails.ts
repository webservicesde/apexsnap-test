import type { APIRoute } from 'astro';
import { dbAPI } from '../../../lib/db';
import { sendNotificationEmail } from '../../../lib/email';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  try {
    // 1. Authorization Check (if CRON_SECRET is configured)
    // Vercel cron jobs automatically send the CRON_SECRET in the Authorization header as a Bearer token.
    const cronSecret = import.meta.env.CRON_SECRET;
    if (cronSecret) {
      const authHeader = request.headers.get('Authorization');
      if (authHeader !== `Bearer ${cronSecret}`) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // 2. Determine the current date in US Eastern Time (Herndon VA 20171 timezone)
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const todayStr = formatter.format(new Date()); // Outputs YYYY-MM-DD

    console.log(`[Cron: Day-Of-Event] Running daily reminders check for date: ${todayStr}`);

    // 3. Fetch all bookings
    const bookings = await dbAPI.getBookings();

    // 4. Filter for bookings happening today that are confirmed
    const todayBookings = bookings.filter(b => b.eventDate === todayStr && b.status === 'confirmed');

    console.log(`[Cron: Day-Of-Event] Found ${todayBookings.length} confirmed bookings scheduled for today.`);

    let sentCount = 0;
    const errors: Array<{ id: string; error: string }> = [];

    // 5. Send emails
    for (const booking of todayBookings) {
      try {
        const success = await sendNotificationEmail('day_of_event', booking);
        if (success) {
          sentCount++;
        } else {
          errors.push({ id: booking.id, error: 'Failed to send email' });
        }
      } catch (err: any) {
        console.error(`[Cron: Day-Of-Event] Error sending to booking ${booking.id}:`, err);
        errors.push({ id: booking.id, error: err.message || 'Unknown error' });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      date: todayStr,
      totalChecked: bookings.length,
      matchingToday: todayBookings.length,
      emailsSent: sentCount,
      errors
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    console.error("[Cron: Day-Of-Event] Daily cron job failed:", error);
    return new Response(JSON.stringify({ error: error.message || 'Server error.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const POST = GET;

