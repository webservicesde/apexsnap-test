import nodemailer from 'nodemailer';
import type { Booking, Lead } from './db';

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
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #08080c; margin: 0; padding: 0; color: #f4f4f5; -webkit-font-smoothing: antialiased;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #08080c; width: 100%; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <tr>
          <td align="center" style="padding: 40px 10px;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: #0f0f15; border-radius: 24px; border: 1px solid #27272a; overflow: hidden; border-collapse: separate;">
              <!-- Header Gradient Banner -->
              <tr>
                <td align="center" style="background: linear-gradient(135deg, #ff007f 0%, #7c3aed 100%); padding: 40px 20px;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 26px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase;">APEX SNAPS</h1>
                </td>
              </tr>
              <!-- Content Body -->
              <tr>
                <td style="padding: 40px 30px; line-height: 1.6; color: #a1a1aa; font-size: 14px;">
                  ${bodyContent}
                </td>
              </tr>
              <!-- Footer Contact Info -->
              <tr>
                <td align="center" style="background-color: #09090b; padding: 30px 20px; border-top: 1px solid #18181b;">
                  <p style="margin: 5px 0; font-size: 11px; font-weight: 700; color: #f4f4f5; text-transform: uppercase; letter-spacing: 0.5px;">Apex Snaps Inc.</p>
                  <p style="margin: 5px 0; font-size: 11px; color: #52525b;">2496 Sycamore Lakes CV, Herndon VA 20171</p>
                  <p style="margin: 5px 0; font-size: 11px; color: #52525b;">Phone: 571-430-5887 | Email: <a href="mailto:info@apexsnaps.com" style="color: #7c3aed; text-decoration: none;">info@apexsnaps.com</a></p>
                  <p style="margin: 15px 0 5px 0; font-size: 10px; color: #3f3f46;">&copy; ${new Date().getFullYear()} Apex Snaps Inc. All rights reserved.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

// Generate Email Body Templates
function getEmailBody(type: 'registered' | 'confirmed' | 'cancelled' | 'day_of_event' | 'admin_alert', booking: Booking) {
  const isCustomPackage = booking.packageName.toLowerCase().includes('custom') || booking.totalPrice === 0;
  
  const summaryBox = `
    <div style="background-color: #18181b; border: 1px solid #27272a; border-radius: 16px; padding: 24px; margin-bottom: 25px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Booking ID</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${booking.id}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Client Name</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${booking.customerName}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Activation</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${booking.packageName}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Event Date</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${booking.eventDate}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Event Time</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${booking.eventTime}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Venue</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${booking.venueName}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Total Amount</td>
          <td align="right" style="padding: 10px 0; font-size: 14px; font-weight: 800; color: #ff007f;">${isCustomPackage ? 'Custom Quote' : formatCurrency(booking.totalPrice)}</td>
        </tr>
      </table>
    </div>
  `;

  const credentialsBox = booking.password ? `
    <div style="background-color: #18181b; border: 1px solid #27272a; border-radius: 16px; padding: 24px; margin-bottom: 25px;">
      <h3 style="margin-top: 0; margin-bottom: 15px; color: #ffffff; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #27272a; padding-bottom: 10px;">Client Portal Access Credentials</h3>
      <p style="color: #a1a1aa; font-size: 13px; line-height: 1.5; margin: 0 0 15px 0;">An account has been created for you. You can log in using these credentials to manage upgrades, check logistics, download prints, and access your invoice:</p>
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Username / Email</td>
          <td align="right" style="padding: 8px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${booking.customerEmail}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Temporary Password</td>
          <td align="right" style="padding: 10px 0; font-size: 13px; font-weight: 700; color: #7c3aed;"><span style="background-color: #27272a; padding: 5px 10px; border-radius: 6px; font-family: monospace; border: 1px solid #3f3f46; letter-spacing: 0.5px;">${booking.password}</span></td>
        </tr>
      </table>
    </div>
  ` : '';

  const portalButton = `
    <div style="text-align: center; margin: 30px 0;">
      <a href="https://apexsnaps.com/portal" style="display: inline-block; background: linear-gradient(135deg, #ff007f 0%, #7c3aed 100%); color: #ffffff !important; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; text-align: center; box-shadow: 0 4px 15px rgba(255, 0, 127, 0.3);" target="_blank">Access Client Portal</a>
    </div>
  `;

  switch (type) {
    case 'registered':
      return {
        subject: `Reservation Received: ${booking.packageName} | Apex Snaps`,
        html: getEmailTemplateWrapper(
          'Reservation Received',
          `<h2 style="color: #ffffff; font-size: 20px; font-weight: 800; margin-top: 0; margin-bottom: 20px;">Thank you for choosing Apex Snaps!</h2>
           <p style="margin-bottom: 20px;">We have successfully received your reservation request. Our team will review the details and venue logistics and update your status shortly. Below is a summary of your inquiry:</p>
           ${summaryBox}
           ${credentialsBox}
           <p style="margin-bottom: 20px;">You can view your booking status, sign contracts, or complete payments at any time by logging into the client console.</p>
           ${portalButton}`
        )
      };

    case 'confirmed':
      return {
        subject: `Booking Confirmed! Event Date: ${booking.eventDate} | Apex Snaps`,
        html: getEmailTemplateWrapper(
          'Booking Confirmed',
          `<h2 style="color: #ffffff; font-size: 20px; font-weight: 800; margin-top: 0; margin-bottom: 20px;">Your Reservation is Officially Confirmed!</h2>
           <p style="margin-bottom: 20px;">Great news! We have confirmed availability for your event date. Your digital activation setup is locked in. Here are your confirmed details:</p>
           ${summaryBox}
           ${credentialsBox}
           <p style="margin-bottom: 20px;">Our creative attendants will handle the complete drop-off, calibration, and support. Please make sure the venue has designated power access and space as outlined in the agreement.</p>
           ${portalButton}`
        )
      };

    case 'cancelled':
      return {
        subject: `Booking Cancellation Notification: ${booking.id} | Apex Snaps`,
        html: getEmailTemplateWrapper(
          'Booking Cancelled',
          `<h2 style="color: #ffffff; font-size: 20px; font-weight: 800; margin-top: 0; margin-bottom: 20px;">Booking Cancelled</h2>
           <p style="margin-bottom: 20px;">This email is to notify you that your booking with ID <strong>${booking.id}</strong> has been cancelled. Below is a summary of the cancelled reservation:</p>
           ${summaryBox}
           <p style="margin-bottom: 20px;">If this was done in error or you would like to reschedule, please contact our helpline immediately at 571-430-5887 or email us at info@apexsnaps.com.</p>`
        )
      };

    case 'day_of_event':
      return {
        subject: `It's Event Day! Get Ready for Apex Snaps`,
        html: getEmailTemplateWrapper(
          "It's Event Day!",
          `<h2 style="color: #ffffff; font-size: 20px; font-weight: 800; margin-top: 0; margin-bottom: 20px;">Get Ready for Your Custom Activation Today!</h2>
           <p style="margin-bottom: 20px;">Today is the day! Our team is preparing to deliver and set up your premium digital booth activation. Below is a final confirmation of the event schedule:</p>
           ${summaryBox}
           <p style="margin-bottom: 20px;">Our on-site setup team will arrive at the venue coordinate timings to calibrate the booth, overlays, and lighting. We look forward to creating unforgettable digital memories for your guests!</p>
           ${portalButton}`
        )
      };

    case 'admin_alert':
      return {
        subject: `NEW BOOKING ALERTE: ${booking.customerName} | ${booking.packageName}`,
        html: getEmailTemplateWrapper(
          'New Booking Notification',
          `<h2 style="color: #ffffff; font-size: 20px; font-weight: 800; margin-top: 0; margin-bottom: 20px;">System Alert: A New Booking has been Registered</h2>
           <p style="margin-bottom: 20px;">An event reservation has been submitted on the website. Please log into the System Command Center to review logistics, update pricing, or confirm/deny the booking:</p>
           ${summaryBox}
           <div style="text-align: center; margin: 30px 0;">
             <a href="https://apexsnaps.com/admin" style="display: inline-block; background: #0052ff; color: #ffffff !important; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; text-align: center; box-shadow: 0 4px 15px rgba(0, 82, 255, 0.3);" target="_blank">Open Admin Console</a>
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

// Send lead notification alert to admin
export async function sendLeadNotificationEmail(lead: Lead): Promise<boolean> {
  const { from: smtpFrom, admin: adminEmail } = getSmtpConfig();
  const transporter = getTransporter();

  const summaryBox = `
    <div style="background-color: #18181b; border: 1px solid #27272a; border-radius: 16px; padding: 24px; margin-bottom: 25px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Lead ID</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${lead.id}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Name</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${lead.name}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Email</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;"><a href="mailto:${lead.email}" style="color: #7c3aed; text-decoration: none;">${lead.email}</a></td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Phone</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;"><a href="tel:${lead.phone}" style="color: #f4f4f5; text-decoration: none;">${lead.phone}</a></td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Target Date</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${lead.eventDate || 'Not specified'}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Event Type</td>
          <td align="right" style="padding: 10px 0; border-bottom: 1px solid #27272a; font-size: 13px; font-weight: 600; color: #f4f4f5;">${lead.eventType || 'General Enquiry'}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; font-size: 11px; text-transform: uppercase; font-weight: 700; color: #71717a; letter-spacing: 0.5px;">Notes</td>
          <td align="right" style="padding: 10px 0; font-size: 13px; color: #a1a1aa; max-width: 200px; word-wrap: break-word;">${lead.notes || 'None'}</td>
        </tr>
      </table>
    </div>
  `;

  const html = getEmailTemplateWrapper(
    'New Lead Capture Alert',
    `<h2 style="color: #ffffff; font-size: 20px; font-weight: 800; margin-top: 0; margin-bottom: 20px;">System Alert: A New Inquiry has been Captured</h2>
     <p style="margin-bottom: 20px;">A prospective client submitted a contact inquiry on the website. Below are their details:</p>
     ${summaryBox}
     <div style="text-align: center; margin: 30px 0;">
       <a href="https://apexsnaps.com/admin" style="display: inline-block; background: #0052ff; color: #ffffff !important; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; text-align: center; box-shadow: 0 4px 15px rgba(0, 82, 255, 0.3);" target="_blank">Open Admin Console</a>
     </div>`
  );

  if (!transporter) {
    console.log(`[Email Simulation]
=========================================
TO: ${adminEmail}
FROM: ${smtpFrom}
SUBJECT: NEW LEAD CAPTURED: ${lead.name}
=========================================
HTML content logged to file/database simulation.
=========================================`);
    return true;
  }

  try {
    const info = await transporter.sendMail({
      from: smtpFrom,
      to: adminEmail,
      subject: `NEW LEAD CAPTURED: ${lead.name} | ${lead.eventType || 'General Inquiry'}`,
      html: html
    });
    console.log(`Lead email sent successfully: ${info.messageId} (Lead ID: ${lead.id})`);
    return true;
  } catch (err) {
    console.error(`Error sending lead alert email (Lead ID: ${lead.id}):`, err);
    return false;
  }
}

