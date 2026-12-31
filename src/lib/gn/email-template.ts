export interface NewsletterDraft {
  subject: string;
  previewText: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  audience: "all" | "test";
  testEmail: string;
}

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatParagraphsToHtml(body: string): string {
  const blocks = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      if (block.startsWith("## ")) {
        return `<h2 style="margin:18px 0 8px;font-size:16px;line-height:1.35;color:#18181b;font-weight:600;">${escapeHtml(block.slice(3))}</h2>`;
      }
      if (block.startsWith("- ")) {
        const items = block
          .split("\n")
          .map((line) => line.replace(/^-\s+/, "").trim())
          .filter(Boolean)
          .map((item) => `<li style="margin:0 0 4px;">${escapeHtml(item)}</li>`)
          .join("");
        return `<ul style="margin:0 0 12px;padding-left:18px;color:#3f3f46;font-size:14px;line-height:1.55;">${items}</ul>`;
      }
      const htmlLines = escapeHtml(block).replaceAll("\n", "<br />");
      return `<p style="margin:0 0 12px;color:#3f3f46;font-size:14px;line-height:1.55;">${htmlLines}</p>`;
    })
    .join("\n");
}

export function buildNewsletterHtml(
  draft: NewsletterDraft,
  unsubscribeUrl = "{{UNSUBSCRIBE_URL}}",
): string {
  const safeSubject = escapeHtml(draft.subject.trim() || "Untitled issue");
  const safePreview = escapeHtml(draft.previewText.trim());
  const safeCtaLabel = escapeHtml(draft.ctaLabel.trim());
  const safeCtaUrl = escapeHtml(draft.ctaUrl.trim());
  const bodyHtml = formatParagraphsToHtml(draft.body);

  const ctaBlock =
    safeCtaLabel && safeCtaUrl
      ? `<div style="margin:16px 0 4px;">
          <a href="${safeCtaUrl}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;font-size:13px;font-weight:500;padding:9px 16px;border-radius:8px;">
            ${safeCtaLabel}
          </a>
        </div>`
      : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${safeSubject}</title>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap" />
  </head>
  <body style="margin:0;padding:18px 20px;background:#ffffff;color:#09090b;font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,'Liberation Mono',monospace;font-variant-numeric:tabular-nums;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreview}</div>
    <div style="max-width:580px;">
      <div style="padding-bottom:12px;border-bottom:1px solid #e4e4e7;">
        <div style="font-size:10px;letter-spacing:0.08em;text-transform:uppercase;color:#71717a;font-weight:600;">Gaurav Newsletter</div>
        <h1 style="margin:5px 0 0;font-size:18px;line-height:1.3;color:#09090b;font-weight:600;">${safeSubject}</h1>
      </div>
      <div style="padding:14px 0 10px;">
        ${bodyHtml}
        ${ctaBlock}
      </div>
      <div style="padding-top:10px;border-top:1px solid #e4e4e7;font-size:10px;line-height:1.5;color:#a1a1aa;">
        You used a Gaurav Patil portfolio service and were auto-subscribed per policy. You can unsubscribe anytime.<br />
        <a href="https://gauravpatil.site/terms" style="color:#a1a1aa;text-decoration:underline;">Terms</a>
        &nbsp;&middot;&nbsp;
        <a href="https://gauravpatil.site/privacy" style="color:#a1a1aa;text-decoration:underline;">Privacy</a>
        &nbsp;&middot;&nbsp;
        <a href="${escapeHtml(unsubscribeUrl)}" style="color:#a1a1aa;text-decoration:underline;">Unsubscribe</a>
      </div>
    </div>
  </body>
</html>`;
}

/**
 * Plain-text companion body for multipart/alternative emails (improves Gmail inbox placement).
 */
export function buildNewsletterText(
  draft: NewsletterDraft,
  unsubscribeUrl = "{{UNSUBSCRIBE_URL}}",
): string {
  const lines: string[] = [];
  if (draft.subject.trim()) {
    lines.push(draft.subject.trim(), "");
  }
  if (draft.body.trim()) {
    lines.push(draft.body.trim(), "");
  }
  if (draft.ctaLabel.trim() && draft.ctaUrl.trim()) {
    lines.push(`${draft.ctaLabel.trim()}: ${draft.ctaUrl.trim()}`, "");
  }
  lines.push(
    "---",
    "You used a Gaurav Patil portfolio service and were auto-subscribed per policy. You can unsubscribe anytime.",
    "Terms: https://gauravpatil.site/terms",
    "Privacy: https://gauravpatil.site/privacy",
    `Unsubscribe: ${unsubscribeUrl}`,
  );
  return lines.join("\n");
}

/**
 * RFC 8058 + Gmail 2024+ sender compliance headers.
 */
export function buildDeliverabilityHeaders(
  unsubscribeUrl: string,
  senderEmail = "hello@gauravpatil.site",
): Record<string, string> {
  return {
    "Reply-To": senderEmail,
    "List-Unsubscribe": `<${unsubscribeUrl}>, <mailto:${senderEmail}?subject=unsubscribe>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}
