import fs from 'node:fs';
import path from 'node:path';
import nodemailer, { type SendMailOptions, type Transporter } from 'nodemailer';
import type { LearnResource } from '@/constants/learnResources';

const OFFICIAL_CONTACT_EMAIL = 'consult@drivvize.com';
const OFFICIAL_PHONE = '+91 91500 19689';
const OFFICIAL_WEBSITE = 'https://www.drivvize.com';
const LOGO_CID = 'drivvize-logo';

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (!smtpUser || !smtpPass) {
    return null;
  }

  if (!cachedTransporter) {
    const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
    const smtpPort = Number(process.env.SMTP_PORT || '465');
    const smtpSecure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : smtpPort === 465;

    cachedTransporter = nodemailer.createTransport({
      pool: true,
      maxConnections: 3,
      maxMessages: 100,
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  }

  return cachedTransporter;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInlineLogoAttachment(): NonNullable<SendMailOptions['attachments']> {
  const logoPath = path.join(process.cwd(), 'public', 'drivvize-logo.png');
  if (!fs.existsSync(logoPath)) return [];
  return [
    {
      filename: 'drivvize-logo.png',
      path: logoPath,
      cid: LOGO_CID,
      contentDisposition: 'inline',
      contentType: 'image/png',
    },
  ];
}

function buildBrandedEmailHtml({
  eyebrow,
  heading,
  bodyHtml,
  includeLogo,
}: {
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  includeLogo: boolean;
}): string {
  const year = new Date().getFullYear();
  const logoMarkup = includeLogo
    ? `<div style="display:inline-block;background:#FFFFFF;padding:8px 14px;border-radius:10px;margin-bottom:18px;">
         <img src="cid:${LOGO_CID}" alt="Drivvize — Drive. Vision. Realize." width="136" style="display:block;height:auto;max-width:136px;border:0;" />
       </div>`
    : `<div style="font-size:18px;font-weight:800;letter-spacing:0.06em;color:#FFFFFF;margin-bottom:14px;">DRIVVIZE</div>`;

  return `
  <!DOCTYPE html>
  <html lang="en">
    <body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0A1018;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F1F5F9;padding:28px 14px;">
        <tr>
          <td align="center">
            <table role="presentation" width="620" cellspacing="0" cellpadding="0" style="max-width:620px;width:100%;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
              <tr>
                <td style="background:#0A1018;padding:28px 32px 26px;">
                  ${logoMarkup}
                  <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#FFCC00;margin-bottom:6px;">
                    ${escapeHtml(eyebrow)}
                  </div>
                  <h1 style="margin:0;font-size:22px;font-weight:700;line-height:1.3;color:#FFFFFF;">
                    ${escapeHtml(heading)}
                  </h1>
                </td>
              </tr>
              <tr>
                <td style="height:4px;background:linear-gradient(90deg,#4F81BD 0%,#9DBFE8 50%,#FFCC00 100%);font-size:0;line-height:0;">&nbsp;</td>
              </tr>
              <tr>
                <td style="padding:30px 32px;font-size:15px;line-height:1.7;color:#1E293B;">
                  ${bodyHtml}
                </td>
              </tr>
              <tr>
                <td style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:22px 32px;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                    <tr>
                      <td style="font-size:13px;line-height:1.6;color:#475569;">
                        <strong style="color:#0A1018;">Drivvize</strong> &middot; Drive. Vision. Realize.<br />
                        Functional Safety (ISO 26262, SOTIF, PAS 8800) &amp; Automotive Cybersecurity (ISO/SAE 21434, EU CRA)<br />
                        Email: <a href="mailto:${OFFICIAL_CONTACT_EMAIL}" style="color:#1D3F6E;font-weight:600;text-decoration:none;">${OFFICIAL_CONTACT_EMAIL}</a>
                        &nbsp;&middot;&nbsp;
                        Phone: <a href="tel:+919150019689" style="color:#1D3F6E;font-weight:600;text-decoration:none;">${OFFICIAL_PHONE}</a>
                        &nbsp;&middot;&nbsp;
                        <a href="${OFFICIAL_WEBSITE}" style="color:#1D3F6E;font-weight:600;text-decoration:none;">www.drivvize.com</a>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding-top:12px;font-size:11.5px;color:#94A3B8;">
                        &copy; ${year} Drivvize. All rights reserved.
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;
}

export async function sendResourcePdfEmail({
  toEmail,
  resource,
  filePath,
}: {
  toEmail: string;
  resource: LearnResource;
  filePath: string;
}): Promise<{ success: boolean; error?: string }> {
  const transporter = getTransporter();
  const smtpUser = process.env.SMTP_USER?.trim();

  if (!transporter || !smtpUser) {
    console.warn('SMTP credentials not configured. Skipping email delivery.');
    return { success: false, error: 'SMTP credentials not configured.' };
  }

  const logoAttachments = getInlineLogoAttachment();
  const subject = `${resource.title} — Drivvize Publication`;

  const textBody = [
    'Dear Reader,',
    '',
    `Thank you for requesting "${resource.title}" from the Drivvize Technical Knowledge Center.`,
    '',
    `Practice Area: ${resource.field}`,
    `Publication:   ${resource.title}`,
    `Attached File: ${resource.fileName} (${resource.fileSize})`,
    '',
    'Key Topics Covered:',
    ...resource.topics.map((t) => `• ${t}`),
    '',
    'Your official PDF copy is attached directly to this email for convenient offline reading.',
    '',
    `If you would like to discuss ISO 26262 functional safety, V2X architecture, or automotive cybersecurity for your program, please contact us at ${OFFICIAL_CONTACT_EMAIL} or visit ${OFFICIAL_WEBSITE}.`,
    '',
    'Warm regards,',
    'Drivvize Engineering Team',
    OFFICIAL_CONTACT_EMAIL,
    OFFICIAL_WEBSITE,
  ].join('\n');

  const bodyHtml = `
    <p style="margin:0 0 14px;">Dear Reader,</p>
    <p style="margin:0 0 20px;color:#334155;">
      Thank you for requesting our technical publication from the Drivvize Knowledge Center. Your official PDF copy is attached to this email for offline reading and internal engineering reference.
    </p>

    <div style="margin:22px 0;padding:22px;background:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #1D3F6E;border-radius:10px;">
      <div style="display:inline-block;padding:4px 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;border-radius:999px;background:#E0ECFA;color:#1D3F6E;margin-bottom:10px;">
        ${escapeHtml(resource.field)}
      </div>
      <h2 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0A1018;line-height:1.35;">
        ${escapeHtml(resource.title)}
      </h2>
      <p style="margin:0 0 14px;font-size:13.5px;line-height:1.6;color:#475569;">
        ${escapeHtml(resource.subtitle)}
      </p>
      <div style="font-size:12.5px;color:#475569;border-top:1px solid #E2E8F0;padding-top:12px;">
        <strong style="color:#0A1018;">Attached Document:</strong> ${escapeHtml(resource.fileName)} &middot; ${escapeHtml(resource.fileSize)}
      </div>
    </div>

    <p style="margin:20px 0 8px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#1D3F6E;">
      Key Topics Covered
    </p>
    <ul style="margin:0 0 24px;padding-left:20px;font-size:14px;color:#334155;line-height:1.75;">
      ${resource.topics.map((t) => `<li style="margin-bottom:4px;">${escapeHtml(t)}</li>`).join('')}
    </ul>

    <div style="margin:24px 0 6px;padding:18px 20px;background:#0A1018;border-radius:10px;color:#FFFFFF;">
      <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:#FFCC00;">
        Need Program-Specific Guidance?
      </p>
      <p style="margin:0;font-size:13.5px;line-height:1.6;color:#E2E8F0;">
        Speak with our functional safety and cybersecurity consultants directly at
        <a href="mailto:${OFFICIAL_CONTACT_EMAIL}" style="color:#FFCC00;font-weight:700;text-decoration:underline;">${OFFICIAL_CONTACT_EMAIL}</a>.
      </p>
    </div>
  `;

  const htmlBody = buildBrandedEmailHtml({
    eyebrow: 'Technical Knowledge Center',
    heading: 'Your Requested Drivvize Publication',
    bodyHtml,
    includeLogo: logoAttachments.length > 0,
  });

  try {
    await transporter.sendMail({
      from: `"Drivvize Publications" <${smtpUser}>`,
      to: toEmail,
      replyTo: OFFICIAL_CONTACT_EMAIL,
      subject,
      text: textBody,
      html: htmlBody,
      attachments: [
        ...logoAttachments,
        {
          filename: resource.fileName,
          path: filePath,
          contentType: 'application/pdf',
          contentDisposition: 'attachment',
        },
      ],
    });

    return { success: true };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Failed to send email';
    console.error('Error sending PDF email:', errorMsg);
    return { success: false, error: errorMsg };
  }
}

export async function sendCareerResumeNotificationEmail({
  name,
  phone,
  email,
  area,
  yearsExperience,
  fileName,
  mimeType,
  fileBuffer,
}: {
  name: string;
  phone: string;
  email: string;
  area: string;
  yearsExperience: string | null;
  fileName: string;
  mimeType: string;
  fileBuffer: Buffer;
}): Promise<{ success: boolean; error?: string }> {
  const transporter = getTransporter();
  const smtpUser = process.env.SMTP_USER?.trim();
  const receiverEmail =
    process.env.CAREERS_RECEIVER_EMAIL?.trim() ||
    process.env.CONTACT_RECEIVER_EMAIL?.trim() ||
    smtpUser;

  if (!transporter || !smtpUser || !receiverEmail) {
    return { success: false, error: 'SMTP credentials not configured.' };
  }

  const logoAttachments = getInlineLogoAttachment();
  const subject = `New Career Resume: ${name} (${area}) — Drivvize`;
  const textBody = [
    'New Career Resume Submission',
    '----------------------------',
    `Name:       ${name}`,
    `Phone:      ${phone}`,
    `Email:      ${email}`,
    `Area:       ${area}`,
    `Experience: ${yearsExperience ? `${yearsExperience} years` : 'Not specified'}`,
    `Resume:     ${fileName}`,
  ].join('\n');

  const bodyHtml = `
    <p style="margin:0 0 16px;color:#334155;">A new candidate resume has been submitted via the Drivvize Careers page and archived in the Admin Portal.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px 20px;font-size:14px;">
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;width:145px;">Candidate</td><td style="padding:6px 0;color:#0A1018;font-weight:700;">${escapeHtml(name)}</td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Phone</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(phone)}</td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Email</td><td style="padding:6px 0;"><a href="mailto:${escapeHtml(email)}" style="color:#1D3F6E;">${escapeHtml(email)}</a></td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Area of Interest</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(area)}</td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Experience</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(yearsExperience ? `${yearsExperience} years` : 'Not specified')}</td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Resume File</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(fileName)}</td></tr>
    </table>
  `;

  const htmlBody = buildBrandedEmailHtml({
    eyebrow: 'Drivvize Careers',
    heading: 'New Candidate Resume Submitted',
    bodyHtml,
    includeLogo: logoAttachments.length > 0,
  });

  try {
    await transporter.sendMail({
      from: `"Drivvize Careers" <${smtpUser}>`,
      to: receiverEmail,
      replyTo: email,
      subject,
      text: textBody,
      html: htmlBody,
      attachments: [
        ...logoAttachments,
        {
          filename: fileName,
          content: fileBuffer,
          contentType: mimeType,
          contentDisposition: 'attachment',
        },
      ],
    });
    return { success: true };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Failed to send HR email';
    console.error('Error sending career resume notification:', errorMsg);
    return { success: false, error: errorMsg };
  }
}

export async function sendContactConfirmationEmail({
  firstName,
  lastName,
  email,
  phone,
  companyName,
  message,
}: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string;
  message: string;
}): Promise<{ success: boolean; error?: string }> {
  const transporter = getTransporter();
  const smtpUser = process.env.SMTP_USER?.trim();

  if (!transporter || !smtpUser) {
    return { success: false, error: 'SMTP credentials not configured.' };
  }

  const logoAttachments = getInlineLogoAttachment();
  const fullName = `${firstName} ${lastName}`.trim();
  const subject = 'Thank You for Contacting Drivvize — Inquiry Received';

  const textBody = [
    `Dear ${fullName},`,
    '',
    'Thank you for reaching out to Drivvize.',
    'We have received your message and a member of our automotive safety and cybersecurity consulting team will review your requirements and respond shortly.',
    '',
    'Your Submitted Details:',
    `• Name:    ${fullName}`,
    `• Email:   ${email}`,
    `• Phone:   ${phone}`,
    ...(companyName ? [`• Company: ${companyName}`] : []),
    '',
    'Message:',
    message,
    '',
    `If you have any additional details to share, simply reply to this email or write to ${OFFICIAL_CONTACT_EMAIL}.`,
    '',
    'Warm regards,',
    'Drivvize Team',
    OFFICIAL_CONTACT_EMAIL,
    OFFICIAL_WEBSITE,
  ].join('\n');

  const bodyHtml = `
    <p style="margin:0 0 14px;">Dear <strong>${escapeHtml(fullName)}</strong>,</p>
    <p style="margin:0 0 18px;color:#334155;">
      Thank you for contacting <strong>Drivvize</strong>. We have received your inquiry, and our engineering consulting team will review your requirements and get back to you shortly.
    </p>

    <div style="margin:22px 0;padding:20px 22px;background:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #1D3F6E;border-radius:10px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#1D3F6E;margin-bottom:12px;">
        Summary of Your Inquiry
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13.5px;">
        <tr>
          <td style="padding:5px 0;color:#64748B;font-weight:600;width:120px;">Name</td>
          <td style="padding:5px 0;color:#0A1018;font-weight:600;">${escapeHtml(fullName)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#64748B;font-weight:600;">Email</td>
          <td style="padding:5px 0;color:#0A1018;">${escapeHtml(email)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#64748B;font-weight:600;">Phone</td>
          <td style="padding:5px 0;color:#0A1018;">${escapeHtml(phone)}</td>
        </tr>
        ${
          companyName
            ? `<tr>
                 <td style="padding:5px 0;color:#64748B;font-weight:600;">Company</td>
                 <td style="padding:5px 0;color:#0A1018;">${escapeHtml(companyName)}</td>
               </tr>`
            : ''
        }
      </table>
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid #E2E8F0;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748B;margin-bottom:6px;">
          Your Message
        </div>
        <div style="font-size:14px;line-height:1.65;color:#1E293B;white-space:pre-wrap;">${escapeHtml(message)}</div>
      </div>
    </div>

    <p style="margin:18px 0 0;font-size:14px;color:#334155;">
      For urgent engineering inquiries or additional project documents, please contact us directly at
      <a href="mailto:${OFFICIAL_CONTACT_EMAIL}" style="color:#1D3F6E;font-weight:700;text-decoration:none;">${OFFICIAL_CONTACT_EMAIL}</a>.
    </p>
  `;

  const htmlBody = buildBrandedEmailHtml({
    eyebrow: 'Inquiry Confirmation',
    heading: 'We Received Your Message',
    bodyHtml,
    includeLogo: logoAttachments.length > 0,
  });

  try {
    await transporter.sendMail({
      from: `"Drivvize" <${smtpUser}>`,
      to: email,
      replyTo: OFFICIAL_CONTACT_EMAIL,
      subject,
      text: textBody,
      html: htmlBody,
      attachments: logoAttachments,
    });
    return { success: true };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Failed to send confirmation email';
    console.warn('Optional contact confirmation email failed:', errorMsg);
    return { success: false, error: errorMsg };
  }
}

export async function sendContactNotificationEmail({
  firstName,
  lastName,
  email,
  phone,
  companyName,
  message,
}: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string;
  message: string;
}): Promise<{ success: boolean; receiverEmail?: string; error?: string }> {
  const transporter = getTransporter();
  const smtpUser = process.env.SMTP_USER?.trim();
  const receiverEmail =
    process.env.CONTACT_RECEIVER_EMAIL?.trim() || smtpUser;

  if (!transporter || !smtpUser || !receiverEmail) {
    return { success: false, error: 'SMTP credentials or receiver email not configured.' };
  }

  const logoAttachments = getInlineLogoAttachment();
  const fullName = `${firstName} ${lastName}`.trim();
  const subject = `New Contact Inquiry from ${fullName} — Drivvize`;

  const textBody = [
    'New Contact Us Submission (Drivvize Website)',
    '-------------------------------------------',
    `First Name:   ${firstName}`,
    `Last Name:    ${lastName}`,
    `Email ID:     ${email}`,
    `Phone No.:    ${phone}`,
    `Company Name: ${companyName || 'Not provided'}`,
    '',
    'Message:',
    message,
  ].join('\n');

  const bodyHtml = `
    <p style="margin:0 0 16px;color:#334155;">A new inquiry was submitted on <strong>www.drivvize.com/contact</strong>.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px 20px;font-size:14px;">
      <tr>
        <td style="padding:7px 0;color:#475569;font-weight:600;width:140px;">First Name</td>
        <td style="padding:7px 0;color:#0A1018;font-weight:600;">${escapeHtml(firstName)}</td>
      </tr>
      <tr>
        <td style="padding:7px 0;color:#475569;font-weight:600;">Last Name</td>
        <td style="padding:7px 0;color:#0A1018;font-weight:600;">${escapeHtml(lastName)}</td>
      </tr>
      <tr>
        <td style="padding:7px 0;color:#475569;font-weight:600;">Email ID</td>
        <td style="padding:7px 0;"><a href="mailto:${escapeHtml(email)}" style="color:#1D3F6E;font-weight:600;">${escapeHtml(email)}</a></td>
      </tr>
      <tr>
        <td style="padding:7px 0;color:#475569;font-weight:600;">Phone No.</td>
        <td style="padding:7px 0;color:#0A1018;">${escapeHtml(phone)}</td>
      </tr>
      <tr>
        <td style="padding:7px 0;color:#475569;font-weight:600;">Company Name</td>
        <td style="padding:7px 0;color:#0A1018;">${companyName ? escapeHtml(companyName) : '<span style="color:#94A3B8;">Not provided</span>'}</td>
      </tr>
    </table>
    <div style="margin-top:20px;padding:18px 20px;background:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #FFCC00;border-radius:10px;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#1D3F6E;font-weight:700;margin-bottom:8px;">Message</div>
      <div style="font-size:14px;line-height:1.65;color:#1E293B;white-space:pre-wrap;">${escapeHtml(message)}</div>
    </div>
  `;

  const htmlBody = buildBrandedEmailHtml({
    eyebrow: 'Website Contact Form',
    heading: `New Inquiry from ${fullName}`,
    bodyHtml,
    includeLogo: logoAttachments.length > 0,
  });

  try {
    await transporter.sendMail({
      from: `"Drivvize Contact Form" <${smtpUser}>`,
      to: receiverEmail,
      replyTo: email,
      subject,
      text: textBody,
      html: htmlBody,
      attachments: logoAttachments,
    });
    return { success: true, receiverEmail };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Failed to send contact email';
    console.warn('Optional SMTP contact notification failed:', errorMsg);
    return { success: false, receiverEmail, error: errorMsg };
  }
}

export async function sendContactReplyEmail({
  toEmail,
  toName,
  subject,
  message,
}: {
  toEmail: string;
  toName?: string;
  subject: string;
  message: string;
}): Promise<{ success: boolean; senderEmail?: string; error?: string }> {
  const transporter = getTransporter();
  const smtpUser = process.env.SMTP_USER?.trim();

  if (!transporter || !smtpUser) {
    return {
      success: false,
      error: 'SMTP credentials (SMTP_USER / SMTP_PASS) are not configured in .env.local.',
    };
  }

  const logoAttachments = getInlineLogoAttachment();
  const greeting = toName ? `Dear ${toName},` : 'Hello,';
  const textBody = [
    greeting,
    '',
    message,
    '',
    'Warm regards,',
    'Drivvize Consulting Team',
    OFFICIAL_CONTACT_EMAIL,
    OFFICIAL_WEBSITE,
  ].join('\n');

  const bodyHtml = `
    <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
    <div style="white-space:pre-wrap;margin:16px 0 24px;color:#1E293B;font-size:15px;line-height:1.75;">${escapeHtml(message)}</div>
    <div style="margin-top:24px;padding:16px 18px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;font-size:13.5px;color:#475569;">
      You can reply directly to this email or reach us at
      <a href="mailto:${OFFICIAL_CONTACT_EMAIL}" style="color:#1D3F6E;font-weight:700;text-decoration:none;">${OFFICIAL_CONTACT_EMAIL}</a>.
    </div>
  `;

  const htmlBody = buildBrandedEmailHtml({
    eyebrow: 'Drivvize Consulting Team',
    heading: subject,
    bodyHtml,
    includeLogo: logoAttachments.length > 0,
  });

  try {
    await transporter.sendMail({
      from: `"Drivvize" <${smtpUser}>`,
      to: toEmail,
      replyTo: OFFICIAL_CONTACT_EMAIL,
      subject,
      text: textBody,
      html: htmlBody,
      attachments: logoAttachments,
    });
    return { success: true, senderEmail: OFFICIAL_CONTACT_EMAIL };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Failed to deliver reply email';
    console.error('Error sending contact reply email:', errorMsg);
    return { success: false, senderEmail: OFFICIAL_CONTACT_EMAIL, error: errorMsg };
  }
}

export async function sendEventRegistrationEmails({
  eventTitle,
  dateLabel,
  timeLabel,
  location,
  format,
  name,
  email,
  phone,
  company,
  notes,
}: {
  eventTitle: string;
  dateLabel: string;
  timeLabel?: string | null;
  location: string;
  format?: string | null;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  notes?: string;
}): Promise<void> {
  const transporter = getTransporter();
  const smtpUser = process.env.SMTP_USER?.trim();
  if (!transporter || !smtpUser) return;

  const receiverEmail = process.env.CONTACT_RECEIVER_EMAIL?.trim() || smtpUser;
  const logoAttachments = getInlineLogoAttachment();
  const eventsPageUrl = `${OFFICIAL_WEBSITE}/events`;

  const adminBodyHtml = `
    <p style="margin:0 0 16px;color:#334155;">A visitor registered for <strong>${escapeHtml(eventTitle)}</strong> on Drivvize.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px 20px;font-size:14px;">
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;width:130px;">Event</td><td style="padding:6px 0;color:#0A1018;font-weight:700;">${escapeHtml(eventTitle)}</td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Name</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(name)}</td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Email</td><td style="padding:6px 0;"><a href="mailto:${escapeHtml(email)}" style="color:#1D3F6E;font-weight:600;">${escapeHtml(email)}</a></td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Phone</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(phone || 'Not provided')}</td></tr>
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Company</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(company || 'Not provided')}</td></tr>
    </table>
    ${
      notes
        ? `<div style="margin-top:16px;padding:14px 16px;background:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #FFCC00;border-radius:8px;font-size:13.5px;color:#1E293B;"><strong>Notes:</strong> ${escapeHtml(notes)}</div>`
        : ''
    }
  `;

  const attendeeBodyHtml = `
    <p style="margin:0 0 14px;">Hello <strong>${escapeHtml(name)}</strong>,</p>
    <p style="margin:0 0 18px;color:#334155;">Thank you for registering for <strong>${escapeHtml(eventTitle)}</strong>. Our team has recorded your seat and will share joining details ahead of the session.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px 20px;font-size:14px;">
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;width:110px;">Date</td><td style="padding:6px 0;color:#0A1018;font-weight:600;">${escapeHtml(dateLabel)}</td></tr>
      ${timeLabel ? `<tr><td style="padding:6px 0;color:#475569;font-weight:600;">Time</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(timeLabel)}</td></tr>` : ''}
      ${format ? `<tr><td style="padding:6px 0;color:#475569;font-weight:600;">Format</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(format)}</td></tr>` : ''}
      <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Location</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(location)}</td></tr>
    </table>
    <p style="margin:22px 0 0;"><a href="${eventsPageUrl}" style="display:inline-block;background:#FFCC00;color:#0A1018;font-weight:700;font-size:13px;padding:11px 22px;border-radius:999px;text-decoration:none;">View All Events &rarr;</a></p>
  `;

  await Promise.allSettled([
    transporter.sendMail({
      from: `"Drivvize Events" <${smtpUser}>`,
      to: receiverEmail,
      replyTo: email,
      subject: `New Event Registration: ${eventTitle} — ${name}`,
      html: buildBrandedEmailHtml({
        eyebrow: 'Event Registration Alert',
        heading: eventTitle,
        bodyHtml: adminBodyHtml,
        includeLogo: logoAttachments.length > 0,
      }),
      attachments: logoAttachments,
    }),
    transporter.sendMail({
      from: `"Drivvize Events" <${smtpUser}>`,
      to: email,
      replyTo: OFFICIAL_CONTACT_EMAIL,
      subject: `Confirmed: ${eventTitle} — Drivvize`,
      html: buildBrandedEmailHtml({
        eyebrow: 'Registration Confirmed',
        heading: eventTitle,
        bodyHtml: attendeeBodyHtml,
        includeLogo: logoAttachments.length > 0,
      }),
      attachments: logoAttachments,
    }),
  ]);
}

export async function sendEventSubscriptionEmails({
  email,
  name,
  topic,
}: {
  email: string;
  name?: string | null;
  topic: string;
}): Promise<void> {
  const transporter = getTransporter();
  const smtpUser = process.env.SMTP_USER?.trim();
  if (!transporter || !smtpUser) return;

  const receiverEmail = process.env.CONTACT_RECEIVER_EMAIL?.trim() || smtpUser;
  const logoAttachments = getInlineLogoAttachment();
  const greeting = name ? `Hello ${escapeHtml(name)},` : 'Hello,';

  await Promise.allSettled([
    transporter.sendMail({
      from: `"Drivvize Events" <${smtpUser}>`,
      to: email,
      replyTo: OFFICIAL_CONTACT_EMAIL,
      subject: 'Subscribed to Drivvize Event Notifications',
      html: buildBrandedEmailHtml({
        eyebrow: 'Event Alerts Active',
        heading: 'You are on the Drivvize Event Notification List',
        bodyHtml: `
          <p style="margin:0 0 14px;">${greeting}</p>
          <p style="margin:0 0 14px;color:#334155;">You will receive email notifications whenever Drivvize announces new workshops, trainings, webinars, or conference sessions matching <strong>${escapeHtml(topic)}</strong>.</p>
          <p style="margin:20px 0 0;"><a href="${OFFICIAL_WEBSITE}/events" style="display:inline-block;background:#FFCC00;color:#0A1018;font-weight:700;font-size:13px;padding:11px 22px;border-radius:999px;text-decoration:none;">Explore Events &rarr;</a></p>
        `,
        includeLogo: logoAttachments.length > 0,
      }),
      attachments: logoAttachments,
    }),
    transporter.sendMail({
      from: `"Drivvize Events" <${smtpUser}>`,
      to: receiverEmail,
      subject: `New Event Alert Subscriber: ${email}`,
      html: buildBrandedEmailHtml({
        eyebrow: 'Event Notifications',
        heading: 'New Event Alert Subscriber',
        bodyHtml: `
          <p style="margin:0 0 12px;color:#334155;">A visitor subscribed to Drivvize event notifications.</p>
          <p style="margin:0;color:#0A1018;"><strong>Email:</strong> ${escapeHtml(email)}<br />${name ? `<strong>Name:</strong> ${escapeHtml(name)}<br />` : ''}<strong>Preference:</strong> ${escapeHtml(topic)}</p>
        `,
        includeLogo: logoAttachments.length > 0,
      }),
      attachments: logoAttachments,
    }),
  ]);
}

export async function sendEventAnnouncementBlastEmail({
  recipients,
  event,
}: {
  recipients: { email: string; name?: string | null }[];
  event: {
    slug: string;
    title: string;
    kind: string;
    format: string;
    dateLabel: string;
    timeLabel?: string | null;
    location: string;
    about: string;
    registrationUrl?: string | null;
  };
}): Promise<{ sentCount: number; failedCount: number; skippedReason?: string }> {
  if (recipients.length === 0) {
    return { sentCount: 0, failedCount: 0, skippedReason: 'No subscribers found.' };
  }

  const transporter = getTransporter();
  const smtpUser = process.env.SMTP_USER?.trim();
  if (!transporter || !smtpUser) {
    return {
      sentCount: 0,
      failedCount: recipients.length,
      skippedReason: 'SMTP credentials (SMTP_USER / SMTP_PASS) are not configured.',
    };
  }

  const logoAttachments = getInlineLogoAttachment();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || OFFICIAL_WEBSITE;
  const eventUrl = event.registrationUrl || `${baseUrl}/events#${event.slug}`;
  const kindLabel = event.kind === 'external' ? 'Conference / External Event' : 'Drivvize Training / Event';

  let sentCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    const greeting = recipient.name ? `Hello ${escapeHtml(recipient.name)},` : 'Hello,';
    const bodyHtml = `
      <p style="margin:0 0 14px;">${greeting}</p>
      <p style="margin:0 0 18px;color:#334155;">Drivvize has announced an upcoming <strong>${escapeHtml(kindLabel)}</strong>:</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#1E293B;">${escapeHtml(event.about)}</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px 20px;font-size:14px;">
        <tr><td style="padding:6px 0;color:#475569;font-weight:600;width:110px;">Date</td><td style="padding:6px 0;color:#0A1018;font-weight:600;">${escapeHtml(event.dateLabel)}</td></tr>
        ${event.timeLabel ? `<tr><td style="padding:6px 0;color:#475569;font-weight:600;">Time</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(event.timeLabel)}</td></tr>` : ''}
        <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Format</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(event.format)}</td></tr>
        <tr><td style="padding:6px 0;color:#475569;font-weight:600;">Where</td><td style="padding:6px 0;color:#0A1018;">${escapeHtml(event.location)}</td></tr>
      </table>
      <p style="margin:22px 0 0;"><a href="${escapeHtml(eventUrl)}" style="display:inline-block;background:#FFCC00;color:#0A1018;font-weight:700;font-size:13px;padding:12px 24px;border-radius:999px;text-decoration:none;">Register / View Details &rarr;</a></p>
    `;

    try {
      await transporter.sendMail({
        from: `"Drivvize Events" <${smtpUser}>`,
        to: recipient.email,
        replyTo: OFFICIAL_CONTACT_EMAIL,
        subject: `Upcoming Event: ${event.title} — Drivvize`,
        html: buildBrandedEmailHtml({
          eyebrow: 'Upcoming Event Notification',
          heading: event.title,
          bodyHtml,
          includeLogo: logoAttachments.length > 0,
        }),
        attachments: logoAttachments,
      });
      sentCount += 1;
    } catch (err) {
      console.warn(`Failed sending event blast email to ${recipient.email}:`, err);
      failedCount += 1;
    }
  }

  return { sentCount, failedCount };
}
