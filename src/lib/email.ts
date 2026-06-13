import nodemailer from 'nodemailer';
import type { Booking } from './db';

// Retrieve SMTP config dynamically at runtime, falling back to process.env for Node SSR
function getSmtpConfig() {
  const host = process.env.SMTP_HOST || import.meta.env.SMTP_HOST || 'smtp.hostinger.com';
  const port = Number(process.env.SMTP_PORT || import.meta.env.SMTP_PORT || '465');
  const user = process.env.SMTP_USER || import.meta.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || import.meta.env.SMTP_PASS || '';
  const from = process.env.SMTP_FROM || import.meta.env.SMTP_FROM || 'Apex Snaps <info@apexsnaps.com>';
  const admin = process.env.ADMIN_EMAIL || import.meta.env.ADMIN_EMAIL || user || 'info@apexsnaps.com';

  return { host, port, user, pass, from, admin };
}

// Initialize transporter dynamically
function getTransporter() {
  const { host, port, user, pass } = getSmtpConfig();
  console.log(`[SMTP Connection Debug] Initializing transporter: Host=${host}, Port=${port}, User=${user}, PassLength=${pass ? pass.length : 0}`);
  if (!user || !pass) {
    console.warn("SMTP credentials missing. Emails will be logged to console instead.");
    return null;
  }
  return nodemailer.createTransport({
    host: host,
    port: port,
    secure: port === 465, // True for 465, false for 587
    auth: {
      user: user,
      pass: pass
    }
  });
}

// Format Currency
function formatCurrency(val: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
}

// Generate Premium Email HTML Wrapper
function getEmailTemplateWrapper(title: string, bodyContent: string) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #08080c;
          margin: 0;
          padding: 0;
          color: #f4f4f5;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background-color: #0f0f15;
          border-radius: 24px;
          border: 1px solid #27272a;
          overflow: hidden;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
        }
        .header {
          background: linear-gradient(135deg, #ff007f 0%, #7c3aed 100%);
          padding: 40px 20px;
          text-align: center;
        }
        .header h1 {
          margin: 0;
          color: #ffffff;
          font-size: 26px;
          font-weight: 900;
          letter-spacing: 2px;
          text-transform: uppercase;
        }
        .content {
          padding: 40px 30px;
          line-height: 1.6;
        }
        .content h2 {
          color: #ffffff;
          font-size: 20px;
          font-weight: 800;
          margin-top: 0;
          margin-bottom: 20px;
        }
        .content p {
          color: #a1a1aa;
          font-size: 14px;
          margin-bottom: 20px;
        }
        .details-box {
          background-color: #18181b;
          border: 1px solid #27272a;
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 30px;
        }
        .details-row {
          display: flex;
          justify-content: space-between;
          border-bottom: 1px solid #27272a;
          padding: 10px 0;
        }
        .details-row:last-child {
          border-bottom: none;
        }
        .details-label {
          color: #71717a;
          font-size: 12px;
          text-transform: uppercase;
          font-weight: 700;
          letter-spacing: 1px;
        }
        .details-value {
          color: #f4f4f5;
          font-size: 13px;
          font-weight: 600;
          text-align: right;
        }
        .btn {
          display: inline-block;
          background: linear-gradient(135deg, #ff007f 0%, #7c3aed 100%);
          color: #ffffff !important;
          text-decoration: none;
          padding: 14px 28px;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 1px;
          text-align: center;
          margin: 10px auto;
          box-shadow: 0 4px 15px rgba(255, 0, 127, 0.3);
        }
        .footer {
          background-color: #09090b;
          padding: 30px 20px;
          text-align: center;
          border-t: 1px solid #18181b;
        }
        .footer p {
          color: #52525b;
          font-size: 11px;
          margin: 5px 0;
        }
        .footer a {
          color: #7c3aed;
          text-decoration: none;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>APEX SNAPS</h1>
        </div>
        <div class="content">
          ${bodyContent}
        </div>
        <div class="footer">
          <p><strong>Apex Snaps Inc.</strong></p>
          <p>2496 Sycamore Lakes CV, Herndon VA 20171</p>
          <p>Phone: 571-430-5887 | Email: <a href="mailto:info@apexsnaps.com">info@apexsnaps.com</a></p>
          <p>&copy; ${new Date().getFullYear()} Apex Snaps Inc. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

// Generate Email Body Templates
function getEmailBody(type: 'registered' | 'confirmed' | 'cancelled' | 'day_of_event' | 'admin_alert', booking: Booking) {
  const summaryBox = `
    <div class="details-box">
      <div class="details-row">
        <span class="details-label">Booking ID</span>
        <span class="details-value">${booking.id}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Client Name</span>
        <span class="details-value">${booking.customerName}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Activation</span>
        <span class="details-value">${booking.packageName}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Event Date</span>
        <span class="details-value">${booking.eventDate}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Event Time</span>
        <span class="details-value">${booking.eventTime}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Venue</span>
        <span class="details-value">${booking.venueName}</span>
      </div>
      <div class="details-row">
        <span class="details-label">Total Amount</span>
        <span class="details-value">${formatCurrency(booking.totalPrice)}</span>
      </div>
    </div>
  `;

  const portalButton = `
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://apexsnaps.com/portal" class="btn" target="_blank">Access Client Portal</a>
    </div>
  `;

  switch (type) {
    case 'registered':
      return {
        subject: `Reservation Received: ${booking.packageName} | Apex Snaps`,
        html: getEmailTemplateWrapper(
          'Reservation Received',
          `<h2>Thank you for choosing Apex Snaps!</h2>
           <p>We have successfully received your reservation request. Our team will review the details and venue logistics and update your status shortly. Below is a summary of your inquiry:</p>
           ${summaryBox}
           <p>You can view your status, manage your booking, or make payments by logging into your client console.</p>
           ${portalButton}`
        )
      };

    case 'confirmed':
      return {
        subject: `Booking Confirmed! Event Date: ${booking.eventDate} | Apex Snaps`,
        html: getEmailTemplateWrapper(
          'Booking Confirmed',
          `<h2>Your Reservation is Officially Confirmed!</h2>
           <p>Great news! We have confirmed our availability for your event date. Your digital activation setup is locked in. Here are the confirmed details:</p>
           ${summaryBox}
           <p>Our creative attendants will handle the complete drop-off, calibration, and support. Please make sure the venue has designated power access and space as outlined in the agreement.</p>
           ${portalButton}`
        )
      };

    case 'cancelled':
      return {
        subject: `Booking Cancellation Notification: ${booking.id} | Apex Snaps`,
        html: getEmailTemplateWrapper(
          'Booking Cancelled',
          `<h2>Booking Cancelled</h2>
           <p>This email is to notify you that your booking with ID <strong>${booking.id}</strong> has been cancelled. Below is a summary of the cancelled reservation:</p>
           ${summaryBox}
           <p>If this was done in error or you would like to reschedule, please contact our helpline immediately at 571-430-5887 or email us at info@apexsnaps.com.</p>`
        )
      };

    case 'day_of_event':
      return {
        subject: `It's Event Day! Get Ready for Apex Snaps`,
        html: getEmailTemplateWrapper(
          "It's Event Day!",
          `<h2>Get Ready for Your Custom Activation Today!</h2>
           <p>Today is the day! Our team is preparing to deliver and set up your premium digital booth activation. Below is a final confirmation of the event schedule:</p>
           ${summaryBox}
           <p>Our on-site setup team will arrive at the venue coordinate timings to calibrate the booth, overlays, and lighting. We look forward to creating unforgettable digital memories for your guests!</p>
           ${portalButton}`
        )
      };

    case 'admin_alert':
      return {
        subject: `NEW BOOKING ALERTE: ${booking.customerName} | ${booking.packageName}`,
        html: getEmailTemplateWrapper(
          'New Booking Notification',
          `<h2>System Alert: A New Booking has been Registered</h2>
           <p>An event reservation has been submitted on the website. Please log into the System Command Center to review logistics, update pricing, or confirm/deny the booking:</p>
           ${summaryBox}
           <div style="text-align: center; margin: 30px 0;">
             <a href="https://apexsnaps.com/admin" class="btn" style="background: #0052ff; box-shadow: 0 4px 15px rgba(0, 82, 255, 0.3);" target="_blank">Open Admin Console</a>
           </div>`
        )
      };
  }
}

// Core send function
export async function sendNotificationEmail(type: 'registered' | 'confirmed' | 'cancelled' | 'day_of_event' | 'admin_alert', booking: Booking): Promise<boolean> {
  const { from: smtpFrom, admin: adminEmail } = getSmtpConfig();
  const transporter = getTransporter();
  const emailDetails = getEmailBody(type, booking);

  // Determine recipient
  let recipient = booking.customerEmail;
  if (type === 'admin_alert') {
    recipient = adminEmail;
  }

  if (!transporter) {
    console.log(`[Email Simulation]
=========================================
TO: ${recipient}
FROM: ${smtpFrom}
SUBJECT: ${emailDetails.subject}
=========================================
HTML content logged to file/database simulation.
=========================================`);
    return true;
  }

  try {
    const info = await transporter.sendMail({
      from: smtpFrom,
      to: recipient,
      subject: emailDetails.subject,
      html: emailDetails.html
    });
    console.log(`Email sent successfully: ${info.messageId} (Type: ${type}, Booking ID: ${booking.id})`);
    return true;
  } catch (err) {
    console.error(`Error sending email (Type: ${type}, Booking ID: ${booking.id}):`, err);
    return false;
  }
}
