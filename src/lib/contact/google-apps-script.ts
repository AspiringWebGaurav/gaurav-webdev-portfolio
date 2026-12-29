/**
 * Drop-in Hardened Google Apps Script (Code.gs) Generator
 *
 * Matches the live production engine contract:
 * - Entry hook: autoReplySpecialEmails()
 * - Label: AutoReply
 * - Monitored aliases: hello@, gaurav@, gaurav.patil@gauravpatil.site
 * - Transport: Brevo API v3 (key loaded securely from PropertiesService)
 * - Hardening: LockService, per-thread try/catch, RFC loop/bot guards
 */

export interface AppsScriptEmailInput {
  subject: string;
  html: string;
  text: string;
}

function escapeJsTemplate(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

export function buildHardenedAppsScriptCode(email: AppsScriptEmailInput): string {
  const safeHtml = escapeJsTemplate(email.html);
  const safeText = escapeJsTemplate(email.text);

  return `/**
 * Gaurav Portfolio — Automated Email Delivery Receipt Engine (Hardened Production)
 * Label: AutoReply • Borderless Fluid Responsive • Zero Hardcoded Secrets
 *
 * Setup:
 * 1. Project Settings -> Script Properties -> Add: BREVO_API_KEY = <your rotated key>
 * 2. Paste this entire file into Code.gs and Save
 * 3. Keep your existing time-driven trigger pointing to autoReplySpecialEmails
 */

const CONFIG = {
  MONITORED_ALIASES: [
    "hello@gauravpatil.site",
    "gaurav@gauravpatil.site",
    "gaurav.patil@gauravpatil.site"
  ],
  PROCESSED_LABEL: "AutoReply",
  ADMIN_EMAIL: "gauravpatil5737@gmail.com"
};

/**
 * Compatibility Hook: Matches your existing Google Trigger
 */
function autoReplySpecialEmails() {
  processIncomingReceipts();
}

function processIncomingReceipts() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    // Another trigger tick is still running — exit silently.
    return;
  }

  try {
    const apiKey = PropertiesService.getScriptProperties().getProperty("BREVO_API_KEY");
    if (!apiKey) {
      Logger.log("Missing Script Property: BREVO_API_KEY");
      return;
    }

    const label = getOrCreateLabel(CONFIG.PROCESSED_LABEL);
    const query = \`to:(\${CONFIG.MONITORED_ALIASES.join(" OR ")}) -label:\${CONFIG.PROCESSED_LABEL} -from:me -from:no-reply -from:mailer-daemon newer_than:2d\`;
    const threads = GmailApp.search(query, 0, 20);

    if (!threads || threads.length === 0) {
      return;
    }

    for (const thread of threads) {
      try {
        const messages = thread.getMessages();
        if (!messages || messages.length === 0) continue;

        const latestMsg = messages[messages.length - 1];
        if (latestMsg.isDraft()) continue;

        const rawFrom = latestMsg.getFrom();
        const senderEmail = extractCleanEmail(rawFrom);
        const firstName = extractFirstName(extractSenderName(rawFrom));

        if (!senderEmail || isIgnoredSender(senderEmail) || isAutomatedMessage(latestMsg)) {
          safeAddLabel(thread, label);
          continue;
        }

        const targetAlias = detectTargetAlias(latestMsg);
        const emailPayload = buildReceiptEmail(targetAlias, firstName);
        const dynamicSubject = firstName
          ? \`Hey \${firstName}, got your email — Gaurav Patil\`
          : "Hey there, got your email — Gaurav Patil";

        const success = sendBrevoEmail(apiKey, {
          fromEmail: targetAlias,
          fromName: "Gaurav Patil",
          toEmail: senderEmail,
          toName: firstName || senderEmail,
          subject: dynamicSubject,
          htmlContent: emailPayload.html,
          textContent: emailPayload.text
        });

        if (success) {
          Logger.log(\`Sent auto-reply to \${senderEmail} from \${targetAlias}\`);
          safeAddLabel(thread, label);
        }
      } catch (threadErr) {
        // Isolate per-thread errors so one bad message never triggers failure emails
        Logger.log(\`Skipped thread due to error: \${threadErr.message}\`);
      }
    }
  } catch (err) {
    Logger.log(\`Error in processIncomingReceipts: \${err.message}\`);
  } finally {
    lock.releaseLock();
  }
}

function detectTargetAlias(msg) {
  const to = (msg.getTo() || "").toLowerCase();
  const cc = (msg.getCc() || "").toLowerCase();
  const raw = (msg.getRawContent() || "").toLowerCase();

  if (to.includes("hello@gauravpatil.site") || cc.includes("hello@gauravpatil.site") || raw.includes("delivered-to: hello@gauravpatil.site")) {
    return "hello@gauravpatil.site";
  }
  if (to.includes("gaurav.patil@gauravpatil.site") || cc.includes("gaurav.patil@gauravpatil.site") || raw.includes("delivered-to: gaurav.patil@gauravpatil.site")) {
    return "gaurav.patil@gauravpatil.site";
  }
  return "gaurav@gauravpatil.site";
}

function sendBrevoEmail(apiKey, payload) {
  const options = {
    method: "post",
    contentType: "application/json",
    headers: {
      "api-key": apiKey,
      "accept": "application/json"
    },
    payload: JSON.stringify({
      sender: { name: payload.fromName, email: payload.fromEmail },
      to: [{ email: payload.toEmail, name: payload.toName || payload.toEmail }],
      replyTo: { name: payload.fromName, email: payload.fromEmail },
      subject: payload.subject,
      htmlContent: payload.htmlContent,
      textContent: payload.textContent,
      headers: {
        "Auto-Submitted": "auto-replied",
        "X-Auto-Response-Suppress": "OOF, AutoReply"
      }
    }),
    muteHttpExceptions: true
  };

  try {
    const res = UrlFetchApp.fetch("https://api.brevo.com/v3/smtp/email", options);
    const code = res.getResponseCode();
    if (code >= 200 && code < 300) return true;
    Logger.log(\`Brevo Error [\${code}]: \${res.getContentText()}\`);
    return false;
  } catch (err) {
    Logger.log(\`Brevo Exception: \${err.message}\`);
    return false;
  }
}

function buildReceiptEmail(alias, firstName) {
  const greeting = firstName ? \`Hi \${firstName},\` : "Hi there,";
  const baseHtml = \`${safeHtml}\`;
  const baseText = \`${safeText}\`;

  return {
    html: baseHtml
      .replace(/Hi there,/g, escapeHtml_(greeting))
      .replace(/hello@gauravpatil\\.site/g, alias),
    text: baseText
      .replace(/Hi there,/g, greeting)
      .replace(/hello@gauravpatil\\.site/g, alias)
  };
}

function isAutomatedMessage(msg) {
  const autoSubmitted = String(msg.getHeader("Auto-Submitted") || "").toLowerCase();
  if (autoSubmitted && autoSubmitted !== "no") return true;

  const precedence = String(msg.getHeader("Precedence") || "").toLowerCase();
  if (precedence === "bulk" || precedence === "list" || precedence === "junk") return true;

  if (msg.getHeader("List-Id")) return true;
  return false;
}

function extractCleanEmail(raw) {
  if (!raw) return "";
  const match = raw.match(/<([^>]+)>/);
  return (match ? match[1] : raw).trim().toLowerCase();
}

function extractSenderName(raw) {
  if (!raw) return "";
  const match = raw.match(/^"?([^"<]+)"?\\s*</);
  if (match) {
    const name = match[1].trim();
    if (name && !name.includes("@")) return name;
  }
  return "";
}

function extractFirstName(rawName) {
  if (!rawName) return "";
  const first = rawName.trim().split(/\\s+/)[0];
  return first && !first.includes("@") && !first.includes("<") ? first : "";
}

function isIgnoredSender(email) {
  if (email.includes(CONFIG.ADMIN_EMAIL)) return true;
  if (email.endsWith("@gauravpatil.site")) return true;
  return /(no[-_.]?reply|donotreply|mailer-daemon|bounce|notifications?@|alert)/i.test(email);
}

function getOrCreateLabel(name) {
  return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name);
}

function safeAddLabel(thread, label) {
  try {
    thread.addLabel(label);
  } catch (e) {
    Logger.log(\`Label warning: \${e.message}\`);
  }
}

function escapeHtml_(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
`;
}
