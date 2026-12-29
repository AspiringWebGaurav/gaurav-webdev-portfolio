/**
 * Shared Compact Email Layout & Presentation Engine
 *
 * Unified across gaurav-webdev-portfolio and the beta portfolio prototype:
 * - Left-aligned, 100% fluid borderless table (max-width: 520px, safe down to 320px)
 * - Calm #18181B palette + editorial serif greeting + zero external font fetches
 * - Built-in HTML whitespace minification (compactEmailHtml) for Primary Inbox delivery
 * - Slim #F1F3F5 hairline divider separating footer links from disclosure copy
 */

export type EmailFooterType = "SECURITY" | "STANDARD" | "LEAD_ALERT" | "LIVE_CHAT" | "NONE";

export interface EmailFooterContext {
  termsUrl?: string;
  privacyUrl?: string;
  termsLabel?: string;
  privacyLabel?: string;
  replyToEmail?: string;
  brandName?: string;
  contextTitle?: string;
}

export interface CompactEmailLayoutOptions {
  title: string;
  bodyContentHtml: string;
  footerType?: EmailFooterType;
  footerContext?: EmailFooterContext;
}

export const EMAIL_SPACING = {
  bodyPadding: "padding:10px;",
  containerMaxWidth: "max-width:520px;margin:0 auto 0 0;",

  // Tier 1: Standard Vertical Blocks
  greetingMargin: "margin:0 0 9px 0;",
  paragraphMargin: "margin:0 0 11px 0;",
  keyValMargin: "margin:0 0 3px 0;",
  helperTextMargin: "margin:0 0 6px 0;",
  footerMargin: "margin:0;",

  // Tier 2: Structural / Embedded Primitives
  codeBlockMargin: "margin:10px 0 10px 0;",
  buttonBlockMargin: "margin:10px 0 10px 0;",
  signoffMargin: "margin:10px 0 0 0;",
  dividerMargin: "margin:10px 0 7px 0;",
} as const;

export const EMAIL_TYPOGRAPHY = {
  fontSans: "'Poppins','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
  fontDisplay: "'DM Serif Display',Georgia,'Iowan Old Style','Times New Roman',serif",
  fontMono: "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,Courier,monospace",

  sizeBody: "13px",
  sizeSmall: "12.5px",
  sizeFooter: "10.5px",
  sizeOtp: "26px",

  lineHeightBody: "1.52",
  lineHeightCode: "1.15",
  lineHeightFooter: "1.4",

  colorHeading: "#18181B",
  colorBody: "#3F3F46",
  colorMuted: "#71717A",
  colorFooter: "#8E8E93",
  colorLink: "#18181B",
  colorAccent: "#E5481F",
  colorDivider: "#ECEEF1",
  colorSubDivider: "#F1F3F5",
} as const;

function escapeAttributeOrText(text?: string): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function compactEmailHtml(html: string): string {
  return html
    .replace(/^\s+/gm, "")
    .replace(/\n{2,}/g, "\n")
    .replace(/>\s+</g, "><")
    .trim();
}

function renderPortfolioLinksRow(): string {
  return `<a href="https://gauravpatil.site" style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:500;text-decoration:none;white-space:nowrap;">Portfolio</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/?chat=open" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Live Chat</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/#contact" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Contact</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/terms" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Terms</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/privacy" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Privacy</a>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;<a href="https://gauravpatil.site/security" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Security</a>`;
}

export function renderEmailFooter(
  type: EmailFooterType = "STANDARD",
  context?: EmailFooterContext
): string {
  if (type === "NONE") return "";

  const topDivider = `<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorDivider};${EMAIL_SPACING.dividerMargin}" />`;
  const slimDivider = `<hr style="border:none;border-top:1px solid ${EMAIL_TYPOGRAPHY.colorSubDivider};margin:6px 0;" />`;

  if (type === "SECURITY") {
    const terms = context?.termsUrl
      ? `<a href="${escapeAttributeOrText(context.termsUrl)}" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Terms</a>`
      : `<a href="https://gauravpatil.site/terms" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Terms</a>`;
    const privacy = context?.privacyUrl
      ? `<a href="${escapeAttributeOrText(context.privacyUrl)}" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Privacy</a>`
      : `<a href="https://gauravpatil.site/privacy" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">Privacy</a>`;
    const brand = escapeAttributeOrText(context?.brandName || "Gaurav Patil");

    return `
${topDivider}
<div style="font-size:${EMAIL_TYPOGRAPHY.sizeFooter};color:${EMAIL_TYPOGRAPHY.colorMuted};line-height:${EMAIL_TYPOGRAPHY.lineHeightFooter};text-align:left;">
<strong style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:500;">${brand}</strong>&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;${terms}&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;${privacy}
</div>
${slimDivider}
<div style="font-size:10px;color:${EMAIL_TYPOGRAPHY.colorFooter};line-height:1.38;text-align:left;">
Automated security notice &bull; This mailbox is unmonitored and cannot receive incoming replies.
</div>`;
  }

  if (type === "LEAD_ALERT") {
    const rawReplyEmail = (context?.replyToEmail || "").trim();
    const safeEmail = escapeAttributeOrText(rawReplyEmail);
    return `
${topDivider}
${safeEmail ? `<p style="margin:0 0 6px 0;font-size:11px;color:${EMAIL_TYPOGRAPHY.colorFooter};text-align:left;">Hit &ldquo;Reply&rdquo; to respond directly to <a href="mailto:${safeEmail}" style="color:${EMAIL_TYPOGRAPHY.colorAccent};text-decoration:none;word-break:break-all;">${safeEmail}</a>.</p>` : ""}
<div style="font-size:${EMAIL_TYPOGRAPHY.sizeFooter};color:${EMAIL_TYPOGRAPHY.colorMuted};line-height:${EMAIL_TYPOGRAPHY.lineHeightFooter};text-align:left;">
${renderPortfolioLinksRow()}
</div>
${slimDivider}
<div style="font-size:10px;color:${EMAIL_TYPOGRAPHY.colorFooter};line-height:1.35;text-align:left;">
&copy; 2026 Gaurav Patil. All rights reserved.
</div>`;
  }

  if (type === "LIVE_CHAT") {
    const termsLabel = context?.termsLabel || "Terms";
    const privacyLabel = context?.privacyLabel || "Privacy";
    const terms = context?.termsUrl
      ? `<a href="${escapeAttributeOrText(context.termsUrl)}" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">${escapeAttributeOrText(termsLabel)}</a>`
      : "";
    const privacy = context?.privacyUrl
      ? `<a href="${escapeAttributeOrText(context.privacyUrl)}" style="color:${EMAIL_TYPOGRAPHY.colorMuted};text-decoration:none;white-space:nowrap;">${escapeAttributeOrText(privacyLabel)}</a>`
      : "";
    const links = [terms, privacy]
      .filter(Boolean)
      .join(`&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;`);
    const brand = escapeAttributeOrText(context?.brandName || "Gaurav Patil");

    return `
${topDivider}
<div style="font-size:${EMAIL_TYPOGRAPHY.sizeFooter};color:${EMAIL_TYPOGRAPHY.colorMuted};line-height:${EMAIL_TYPOGRAPHY.lineHeightFooter};text-align:left;">
<strong style="color:${EMAIL_TYPOGRAPHY.colorHeading};font-weight:500;">${brand}</strong>${links ? `&nbsp;<span style="color:#D4D4D8;">&middot;</span>&nbsp;${links}` : ""}
</div>
${slimDivider}
<div style="font-size:10px;color:${EMAIL_TYPOGRAPHY.colorFooter};line-height:1.35;text-align:left;">
&copy; 2026 Gaurav Patil. All rights reserved.
</div>`;
  }

  const replyAddr = escapeAttributeOrText(context?.replyToEmail || "hello@gauravpatil.site");
  return `
${topDivider}
<div style="font-size:${EMAIL_TYPOGRAPHY.sizeFooter};color:${EMAIL_TYPOGRAPHY.colorMuted};line-height:${EMAIL_TYPOGRAPHY.lineHeightFooter};margin:0;text-align:left;">
${renderPortfolioLinksRow()}
</div>
${slimDivider}
<div style="font-size:10px;color:${EMAIL_TYPOGRAPHY.colorFooter};line-height:1.38;text-align:left;">
Automated receipt dispatched by The Automated System acknowledging delivery.<br />
Replies to this email land directly in Gaurav&rsquo;s personal inbox (<a href="mailto:${replyAddr}" style="color:${EMAIL_TYPOGRAPHY.colorHeading};text-decoration:none;">${replyAddr}</a>).
</div>`;
}

export function renderCompactEmailLayout(options: CompactEmailLayoutOptions): string {
  const safeTitle = escapeAttributeOrText(options.title);
  const footerHtml = renderEmailFooter(options.footerType, options.footerContext);

  return compactEmailHtml(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${safeTitle}</title>
</head>
<body style="margin:0;padding:10px 10px;background-color:#FFFFFF;font-family:${EMAIL_TYPOGRAPHY.fontSans};font-size:${EMAIL_TYPOGRAPHY.sizeBody};color:${EMAIL_TYPOGRAPHY.colorHeading};line-height:${EMAIL_TYPOGRAPHY.lineHeightBody};-webkit-font-smoothing:antialiased;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" align="left" style="border-collapse:collapse;margin:0 auto 0 0;max-width:520px;width:100%;table-layout:fixed;">
<tr>
<td align="left" style="padding:0;font-family:${EMAIL_TYPOGRAPHY.fontSans};font-size:${EMAIL_TYPOGRAPHY.sizeBody};color:${EMAIL_TYPOGRAPHY.colorHeading};line-height:${EMAIL_TYPOGRAPHY.lineHeightBody};text-align:left;">
${options.bodyContentHtml}
${footerHtml}
</td>
</tr>
</table>
</body>
</html>`);
}
