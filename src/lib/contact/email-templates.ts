/**
 * Compact One-View Email Layout & Templates
 *
 * Built from the live production Gmail delivery receipt frame:
 * - Authentic left-aligned / fluid responsive table (safe down to 320px)
 * - Calm #18181B accent, editorial serif greeting, zero external font fetches
 * - Minified inline-only HTML (compactEmailHtml) for Primary Inbox deliverability
 * - Exact production URLs & disclaimer copy on Direct Email and Auto-Reply
 */

export type EmailFooterType = "STANDARD" | "LEAD_ALERT" | "NONE";

export interface EmailFooterContext {
  replyToEmail?: string;
}

export interface CompactEmailLayoutOptions {
  title: string;
  bodyContentHtml: string;
  footerType?: EmailFooterType;
  footerContext?: EmailFooterContext;
}

export interface ContactEmailData {
  name: string;
  email: string;
  topic: string;
  brief: string;
}

export interface BuiltEmail {
  subject: string;
  html: string;
  text: string;
}

export const MONITORED_EMAIL_ALIASES = [
  "hello@gauravpatil.site",
  "gaurav@gauravpatil.site",
  "gaurav.patil@gauravpatil.site",
] as const;

export type MonitoredEmailAlias = (typeof MONITORED_EMAIL_ALIASES)[number];

export const EMAIL_FONT_FAMILY =
  "'Poppins','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const EMAIL_DISPLAY_FONT_FAMILY =
  "'DM Serif Display',Georgia,'Iowan Old Style','Times New Roman',serif";

export const EMAIL_MONO_FONT_FAMILY =
  "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,Courier,monospace";

export const EMAIL_TYPOGRAPHY = {
  sizeBody: "13px",
  sizeSmall: "12.5px",
  sizeFooter: "10.5px",
  lineHeightBody: "1.48",
  colorHeading: "#18181B",
  colorBody: "#3F3F46",
  colorMuted: "#71717A",
  colorSubtle: "#8E8E93",
  colorAccent: "#E5481F",
  colorDivider: "#ECEEF1",
} as const;

export function escapeHtml(value?: string): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function formatInquiryTimestampIst(date: Date = new Date()): string {
  try {
    return `${new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(date)} IST`;
  } catch {
    return date.toISOString();
  }
}

function compactEmailHtml(html: string): string {
  return html
    .replace(/^\s+/gm, "")
    .replace(/\n{2,}/g, "\n")
    .replace(/>\s+</g, "><")
    .trim();
}

function renderProductionLinksHtml(): string {
  return `<a href="https://gauravpatil.site" style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:500;text-decoration:none;white-space:nowrap;">Portfolio</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/projects" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Projects</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/resume" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Resume</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/?chat=open" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Live Chat</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/#contact" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Contact</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/terms" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Terms</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/privacy" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Privacy</a>`;
}

/**
 * Exact production footer with disclosure lines (for Direct Email & Auto-Reply).
 */
function renderProductionDisclaimerFooter(alias: string = "hello@gauravpatil.site"): string {
  const safeAlias = escapeHtml(alias.trim() || "hello@gauravpatil.site");
  return `
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:10px 0 7px 0;" />
<div style="font-size:10.5px;color:${EMAIL_TYPOGRAPHY.colorMuted};line-height:1.4;margin:0;text-align:left;">
${renderProductionLinksHtml()}
</div>
<hr style="border:none;border-top:1px solid #F1F3F5;margin:6px 0;" />
<div style="font-size:10px;color:${EMAIL_TYPOGRAPHY.colorSubtle};line-height:1.38;text-align:left;">
Automated receipt dispatched by The Automated System acknowledging delivery.<br />
Replies to this email land directly in Gaurav&rsquo;s personal inbox (<a href="mailto:${safeAlias}" style="color:${EMAIL_TYPOGRAPHY.colorHeading};text-decoration:none;">${safeAlias}</a>).
</div>`;
}

/**
 * Clean internal footer for Owner Alert notifications.
 */
function renderInternalOwnerFooter(): string {
  return `
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:10px 0 7px 0;" />
<div style="font-size:10.5px;color:${EMAIL_TYPOGRAPHY.colorMuted};line-height:1.4;margin:0 0 2px 0;text-align:left;">
${renderProductionLinksHtml()}
</div>
<div style="font-size:10px;color:${EMAIL_TYPOGRAPHY.colorSubtle};line-height:1.35;text-align:left;">
&copy; 2026 Gaurav Patil. All rights reserved.
</div>`;
}

export function renderCompactEmailLayout(options: CompactEmailLayoutOptions): string {
  const safeTitle = escapeHtml(options.title);

  return compactEmailHtml(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${safeTitle}</title>
</head>
<body style="margin:0;padding:10px 10px;background-color:#FFFFFF;font-family:${EMAIL_FONT_FAMILY};font-size:${EMAIL_TYPOGRAPHY.sizeBody};color:${EMAIL_TYPOGRAPHY.colorHeading};line-height:${EMAIL_TYPOGRAPHY.lineHeightBody};-webkit-font-smoothing:antialiased;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;margin:0 auto 0 0;text-align:left;table-layout:fixed;width:100%;border-collapse:collapse;">
<tr>
<td style="padding:0;text-align:left;">
${options.bodyContentHtml}
</td>
</tr>
</table>
</body>
</html>`);
}

/**
 * 1. Direct-email delivery receipt (exact production frame, calm #18181B polish).
 */
export function buildDirectEmailAutoReplyEmail(
  senderName?: string,
  alias: string = "hello@gauravpatil.site"
): BuiltEmail {
  const cleanName = (senderName || "").trim();
  const firstName = cleanName ? cleanName.split(/\s+/)[0] : "";
  const greeting = firstName ? `Hi ${escapeHtml(firstName)},` : "Hi there,";
  const greetingText = firstName ? `Hi ${firstName},` : "Hi there,";
  const subjectName = firstName || "there";
  const cleanAlias = alias.trim() || "hello@gauravpatil.site";

  const bodyContentHtml = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;table-layout:fixed;border-collapse:collapse;">
<tr>
<td align="left" style="vertical-align:middle;">
<a href="https://gauravpatil.site" style="text-decoration:none;font-size:15px;font-weight:600;color:${EMAIL_TYPOGRAPHY.colorHeading};letter-spacing:-0.02em;">Gaurav Patil</a><span style="margin-left:5px;font-size:11px;color:${EMAIL_TYPOGRAPHY.colorMuted};">&middot;&nbsp;Portfolio</span>
</td>
<td align="right" style="vertical-align:middle;">
<span style="font-size:10.5px;color:${EMAIL_TYPOGRAPHY.colorSubtle};font-weight:500;white-space:nowrap;">Receipt of Delivery</span>
</td>
</tr>
</table>
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:0 0 9px 0;" />
<p style="margin:0 0 5px 0;font-family:${EMAIL_DISPLAY_FONT_FAMILY};font-size:19px;font-weight:400;line-height:1.25;letter-spacing:-0.01em;color:${EMAIL_TYPOGRAPHY.colorHeading};">${greeting}</p>
<p style="margin:0 0 10px 0;font-size:${EMAIL_TYPOGRAPHY.sizeBody};line-height:${EMAIL_TYPOGRAPHY.lineHeightBody};color:${EMAIL_TYPOGRAPHY.colorBody};word-break:break-word;">Thanks for reaching out! Your email has arrived in my personal inbox. I review all incoming messages personally and will reply shortly (typically within <strong style="font-weight:600;color:${EMAIL_TYPOGRAPHY.colorHeading};">10 minutes to 1 hour</strong>).</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:390px;margin:0 0 10px 0;table-layout:fixed;border-collapse:collapse;">
<tr>
<td width="34%" style="padding-right:4px;">
<a href="https://gauravpatil.site" style="display:block;padding:6px 2px;font-size:11px;font-weight:500;color:#FFFFFF;background-color:#18181B;text-decoration:none;border-radius:5px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">View Portfolio</a>
</td>
<td width="32%" style="padding-right:4px;">
<a href="https://gauravpatil.site/?chat=open" style="display:block;padding:6px 2px;font-size:11px;font-weight:500;color:#18181B;background-color:#F4F4F5;border:1px solid #E4E4E7;text-decoration:none;border-radius:5px;text-align:center;white-space:nowrap;">Live Chat</a>
</td>
<td width="34%">
<a href="https://gauravpatil.site/#contact" style="display:block;padding:6px 2px;font-size:11px;font-weight:500;color:#18181B;background-color:#F4F4F5;border:1px solid #E4E4E7;text-decoration:none;border-radius:5px;text-align:center;white-space:nowrap;">Contact Form</a>
</td>
</tr>
</table>
<div style="margin:0;font-size:${EMAIL_TYPOGRAPHY.sizeSmall};line-height:1.45;color:${EMAIL_TYPOGRAPHY.colorBody};">
Best regards,<br />
<strong style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:600;">Gaurav Patil</strong><br />
<span style="color:${EMAIL_TYPOGRAPHY.colorMuted};font-size:11.5px;">Full-Stack Developer &amp; UI Engineer</span><br />
<a href="https://gauravpatil.site" style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-size:11.5px;text-decoration:none;font-weight:500;">gauravpatil.site</a>
</div>
${renderProductionDisclaimerFooter(cleanAlias)}`;

  const subject = `Hey ${subjectName}, got your email — Gaurav Patil`;
  const text = `${greetingText}

Thanks for reaching out! Your email has arrived in my personal inbox. I review all incoming messages personally and will reply shortly (typically within 10 minutes to 1 hour).

Quick Links:
• View Portfolio: https://gauravpatil.site
• Live Chat: https://gauravpatil.site/?chat=open
• Contact Form: https://gauravpatil.site/#contact

Best regards,
Gaurav Patil
Full-Stack Developer & UI Engineer
https://gauravpatil.site

--------------------------------------------------
Portfolio: https://gauravpatil.site • Projects: https://gauravpatil.site/projects • Resume: https://gauravpatil.site/resume
Live Chat: https://gauravpatil.site/?chat=open • Contact: https://gauravpatil.site/#contact • Terms: https://gauravpatil.site/terms • Privacy: https://gauravpatil.site/privacy

Automated receipt dispatched by The Automated System acknowledging delivery.
Replies to this email land directly in Gaurav's personal inbox (${cleanAlias}).`;

  return {
    subject,
    html: renderCompactEmailLayout({
      title: "Receipt of Delivery",
      bodyContentHtml,
    }),
    text,
  };
}

/**
 * 2. Visitor auto-reply confirmation email (Portfolio Contact Form).
 */
export function buildVisitorAutoReplyEmail(
  data: ContactEmailData,
  requestId: string
): BuiltEmail {
  const trimmedName = data.name.trim();
  const firstName = trimmedName.split(/\s+/)[0] || trimmedName;
  const safeFirstName = escapeHtml(firstName);
  const safeTopic = escapeHtml(data.topic.trim());
  const safeReq = escapeHtml(requestId);

  const bodyContentHtml = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;table-layout:fixed;border-collapse:collapse;">
<tr>
<td align="left" style="vertical-align:middle;">
<a href="https://gauravpatil.site" style="text-decoration:none;font-size:15px;font-weight:600;color:${EMAIL_TYPOGRAPHY.colorHeading};letter-spacing:-0.02em;">Gaurav Patil</a><span style="margin-left:5px;font-size:11px;color:${EMAIL_TYPOGRAPHY.colorMuted};">&middot;&nbsp;Portfolio</span>
</td>
<td align="right" style="vertical-align:middle;">
<span style="font-family:${EMAIL_MONO_FONT_FAMILY};font-size:10px;color:${EMAIL_TYPOGRAPHY.colorSubtle};white-space:nowrap;">${safeReq}</span>
</td>
</tr>
</table>
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:0 0 14px 0;" />
<p style="margin:0 0 9px 0;font-family:${EMAIL_DISPLAY_FONT_FAMILY};font-size:20px;font-weight:400;line-height:1.25;letter-spacing:-0.01em;color:${EMAIL_TYPOGRAPHY.colorHeading};">Hi ${safeFirstName},</p>
<p style="margin:0 0 14px 0;font-size:${EMAIL_TYPOGRAPHY.sizeBody};line-height:1.58;color:${EMAIL_TYPOGRAPHY.colorBody};">Thanks for reaching out about <span style="display:inline-block;background-color:#F4F4F5;color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:500;padding:1px 6px;border-radius:4px;">${safeTopic}</span>. I&rsquo;ve received your inquiry and will reply within <strong style="font-weight:600;color:${EMAIL_TYPOGRAPHY.colorHeading};">1&ndash;2 business days</strong>.</p>
<div style="margin:0 0 6px 0;font-size:${EMAIL_TYPOGRAPHY.sizeSmall};line-height:1.55;color:${EMAIL_TYPOGRAPHY.colorBody};">
Best regards,<br />
<strong style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:600;">Gaurav Patil</strong><br />
<span style="color:${EMAIL_TYPOGRAPHY.colorMuted};font-size:11.5px;">Full-Stack Developer &amp; UI Engineer</span><br />
<a href="https://gauravpatil.site" style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-size:11.5px;text-decoration:none;font-weight:500;">gauravpatil.site</a>
</div>
${renderProductionDisclaimerFooter("hello@gauravpatil.site")}`;

  const subject = "Thanks for contacting Gaurav Patil";
  const text = `Hi ${firstName},

Thanks for reaching out about ${data.topic.trim()} (Ref: ${requestId}).
I've received your inquiry and will reply within 1–2 business days.

Best regards,
Gaurav Patil
Full-Stack Developer & UI Engineer
https://gauravpatil.site

--------------------------------------------------
Portfolio: https://gauravpatil.site • Projects: https://gauravpatil.site/projects • Resume: https://gauravpatil.site/resume
Live Chat: https://gauravpatil.site/?chat=open • Contact: https://gauravpatil.site/#contact • Terms: https://gauravpatil.site/terms • Privacy: https://gauravpatil.site/privacy

Automated receipt dispatched by The Automated System acknowledging delivery.
Replies to this email land directly in Gaurav's personal inbox (hello@gauravpatil.site).`;

  return {
    subject,
    html: renderCompactEmailLayout({
      title: "Thanks for reaching out",
      bodyContentHtml,
    }),
    text,
  };
}

/**
 * 3. Internal owner notification email (Portfolio Inquiry).
 */
export function buildOwnerNotificationEmail(
  data: ContactEmailData,
  requestId: string,
  formattedTimeIst: string = formatInquiryTimestampIst()
): BuiltEmail {
  const safeName = escapeHtml(data.name.trim());
  const safeEmail = escapeHtml(data.email.trim());
  const safeTopic = escapeHtml(data.topic.trim());
  const safeReq = escapeHtml(requestId);
  const safeTime = escapeHtml(formattedTimeIst);
  const safeBrief = escapeHtml(data.brief.trim()).replace(/\n/g, "<br />");

  const bodyContentHtml = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;table-layout:fixed;border-collapse:collapse;">
<tr>
<td align="left" style="vertical-align:middle;">
<strong style="font-size:14px;color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:600;">Portfolio Inquiry</strong><span style="margin-left:5px;font-family:${EMAIL_MONO_FONT_FAMILY};font-size:10.5px;color:${EMAIL_TYPOGRAPHY.colorMuted};">${safeReq}</span>
</td>
<td align="right" style="vertical-align:middle;">
<span style="display:inline-block;background-color:#FFF1EE;border:1px solid #FFD8CF;color:${EMAIL_TYPOGRAPHY.colorAccent};font-size:10px;font-weight:600;padding:1px 7px;border-radius:999px;white-space:nowrap;">New Lead</span>
</td>
</tr>
</table>
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:0 0 9px 0;" />
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 8px 0;font-size:${EMAIL_TYPOGRAPHY.sizeSmall};">
<tr>
<td style="width:60px;padding:1px 0;color:${EMAIL_TYPOGRAPHY.colorMuted};vertical-align:top;">From</td>
<td style="padding:1px 0;color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:500;">${safeName}</td>
</tr>
<tr>
<td style="width:60px;padding:1px 0;color:${EMAIL_TYPOGRAPHY.colorMuted};vertical-align:top;">Email</td>
<td style="padding:1px 0;"><a href="mailto:${safeEmail}" style="color:${EMAIL_TYPOGRAPHY.colorAccent};text-decoration:none;word-break:break-all;">${safeEmail}</a></td>
</tr>
<tr>
<td style="width:60px;padding:1px 0;color:${EMAIL_TYPOGRAPHY.colorMuted};vertical-align:top;">Topic</td>
<td style="padding:1px 0;color:${EMAIL_TYPOGRAPHY.colorHeading};">${safeTopic}</td>
</tr>
<tr>
<td style="width:60px;padding:1px 0;color:${EMAIL_TYPOGRAPHY.colorMuted};vertical-align:top;">Time</td>
<td style="padding:1px 0;color:${EMAIL_TYPOGRAPHY.colorMuted};">${safeTime}</td>
</tr>
</table>
<div style="margin:0 0 6px 0;padding:8px 12px;border-left:2px solid ${EMAIL_TYPOGRAPHY.colorAccent};background-color:#F8F9FA;border-radius:0 6px 6px 0;font-size:${EMAIL_TYPOGRAPHY.sizeBody};color:${EMAIL_TYPOGRAPHY.colorHeading};line-height:1.45;word-break:break-word;">
${safeBrief}
</div>
<p style="margin:0;font-size:11px;color:${EMAIL_TYPOGRAPHY.colorSubtle};">Hit &ldquo;Reply&rdquo; to respond directly to ${safeEmail}.</p>
${renderInternalOwnerFooter()}`;

  const subject = `New Contact Inquiry (${requestId}): ${data.name.trim()} [${data.topic.trim()}]`;
  const text = `Hi Gaurav,

From: ${data.name.trim()}
Email: ${data.email.trim()}
Topic: ${data.topic.trim()}
Received: ${formattedTimeIst} · ${requestId}

Brief:
${data.brief.trim()}

---
Reply directly to message ${data.email.trim()}.`;

  return {
    subject,
    html: renderCompactEmailLayout({
      title: `New Inquiry ${requestId}`,
      bodyContentHtml,
    }),
    text,
  };
}

/**
 * 4. Studio preview for gaurav-webdev-portfolio's unified SECURITY footer (OTP emails).
 */
export function buildSecurityOtpPreviewEmail(senderName?: string): BuiltEmail {
  const firstName = (senderName || "there").trim().split(/\s+/)[0] || "there";
  const safeFirstName = escapeHtml(firstName);
  const otp = "482910";

  const bodyContentHtml = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;table-layout:fixed;border-collapse:collapse;">
<tr>
<td align="left" style="vertical-align:middle;">
<a href="https://gauravpatil.site" style="text-decoration:none;font-size:15px;font-weight:600;color:${EMAIL_TYPOGRAPHY.colorHeading};letter-spacing:-0.02em;">Gaurav Patil</a><span style="margin-left:5px;font-size:11px;color:${EMAIL_TYPOGRAPHY.colorMuted};">&middot;&nbsp;Security</span>
</td>
<td align="right" style="vertical-align:middle;">
<span style="font-size:10.5px;color:${EMAIL_TYPOGRAPHY.colorSubtle};font-weight:500;white-space:nowrap;">Verification Code</span>
</td>
</tr>
</table>
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:0 0 12px 0;" />
<p style="margin:0 0 8px 0;font-family:${EMAIL_DISPLAY_FONT_FAMILY};font-size:20px;font-weight:400;line-height:1.25;letter-spacing:-0.01em;color:${EMAIL_TYPOGRAPHY.colorHeading};">Hi ${safeFirstName},</p>
<p style="margin:0 0 10px 0;font-size:${EMAIL_TYPOGRAPHY.sizeBody};line-height:1.52;color:${EMAIL_TYPOGRAPHY.colorBody};">Use this one-time verification code to continue. It expires in <strong style="font-weight:600;color:${EMAIL_TYPOGRAPHY.colorHeading};">10 minutes</strong>.</p>
<div style="display:inline-block;margin:0 0 10px 0;padding:10px 20px;background-color:#F8F9FA;border:1px solid #ECEEF1;border-radius:7px;font-family:${EMAIL_MONO_FONT_FAMILY};font-size:24px;font-weight:600;letter-spacing:0.22em;text-indent:0.22em;color:${EMAIL_TYPOGRAPHY.colorHeading};text-align:center;">
${otp}
</div>
<p style="margin:0 0 6px 0;font-size:11.5px;color:${EMAIL_TYPOGRAPHY.colorMuted};">If you did not request this code, you can safely ignore this email.</p>
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:10px 0 7px 0;" />
<div style="font-size:10.5px;color:${EMAIL_TYPOGRAPHY.colorMuted};line-height:1.4;text-align:left;">
<strong style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:500;">Gaurav Patil</strong>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/terms" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Terms</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/privacy" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Privacy</a>
</div>
<hr style="border:none;border-top:1px solid #F1F3F5;margin:6px 0;" />
<div style="font-size:10px;color:${EMAIL_TYPOGRAPHY.colorSubtle};line-height:1.38;text-align:left;">
Automated security notice &bull; This mailbox is unmonitored and cannot receive incoming replies.
</div>`;

  const subject = "Your verification code — Gaurav Patil";
  const text = `Hi ${firstName},\n\nUse this one-time verification code to continue: ${otp}\nIt expires in 10 minutes.\n\nIf you did not request this code, ignore this email.\n\nAutomated security notice • Unmonitored mailbox.`;

  return {
    subject,
    html: renderCompactEmailLayout({ title: subject, bodyContentHtml }),
    text,
  };
}

/**
 * 5. Studio preview for gaurav-webdev-portfolio's unified LIVE_CHAT footer.
 */
export function buildLiveChatReplyPreviewEmail(senderName?: string): BuiltEmail {
  const firstName = (senderName || "there").trim().split(/\s+/)[0] || "there";
  const safeFirstName = escapeHtml(firstName);

  const bodyContentHtml = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;table-layout:fixed;border-collapse:collapse;">
<tr>
<td align="left" style="vertical-align:middle;">
<a href="https://gauravpatil.site" style="text-decoration:none;font-size:15px;font-weight:600;color:${EMAIL_TYPOGRAPHY.colorHeading};letter-spacing:-0.02em;">Gaurav Patil</a><span style="margin-left:5px;font-size:11px;color:${EMAIL_TYPOGRAPHY.colorMuted};">&middot;&nbsp;Live Chat</span>
</td>
<td align="right" style="vertical-align:middle;">
<span style="font-size:10.5px;color:${EMAIL_TYPOGRAPHY.colorSubtle};font-weight:500;white-space:nowrap;">New Reply</span>
</td>
</tr>
</table>
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:0 0 12px 0;" />
<p style="margin:0 0 8px 0;font-family:${EMAIL_DISPLAY_FONT_FAMILY};font-size:20px;font-weight:400;line-height:1.25;letter-spacing:-0.01em;color:${EMAIL_TYPOGRAPHY.colorHeading};">Hi ${safeFirstName},</p>
<p style="margin:0 0 10px 0;font-size:${EMAIL_TYPOGRAPHY.sizeBody};line-height:1.52;color:${EMAIL_TYPOGRAPHY.colorBody};">Gaurav replied to your live chat message. Open your conversation to continue chatting in real time.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 10px 0;">
<tr>
<td style="padding:0;">
<a href="https://gauravpatil.site/?chat=open" style="display:inline-block;padding:6px 14px;font-size:11.5px;font-weight:500;color:#FFFFFF;background-color:#18181B;text-decoration:none;border-radius:5px;white-space:nowrap;">Open Live Chat</a>
</td>
</tr>
</table>
<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};margin:10px 0 7px 0;" />
<div style="font-size:10.5px;color:${EMAIL_TYPOGRAPHY.colorMuted};line-height:1.4;text-align:left;">
<strong style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:500;">Gaurav Patil</strong>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/terms" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Terms for Live Chat</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/privacy" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Privacy for Live Chat</a>
</div>
<hr style="border:none;border-top:1px solid #F1F3F5;margin:6px 0;" />
<div style="font-size:10px;color:${EMAIL_TYPOGRAPHY.colorSubtle};line-height:1.35;text-align:left;">
&copy; 2026 Gaurav Patil. All rights reserved.
</div>`;

  const subject = "New reply in Live Chat — Gaurav Patil";
  const text = `Hi ${firstName},\n\nGaurav replied to your live chat message.\nOpen Live Chat: https://gauravpatil.site/?chat=open\n\n© 2026 Gaurav Patil. All rights reserved.`;

  return {
    subject,
    html: renderCompactEmailLayout({ title: subject, bodyContentHtml }),
    text,
  };
}
