/**
 * Contact Form Validation, Rate Limiting & Concurrent Dual-Engine Email Dispatch
 * (Brevo primary + Resend failover for both owner notification and visitor auto-reply).
 */

import {
  DEFAULT_ROLE,
  MESSAGE_MAX_CHARS,
  MESSAGE_MAX_WORDS,
  countWords,
  validateEmail,
  validateMessage,
  validateName,
} from "./validation";
import {
  buildOwnerNotificationEmail,
  buildVisitorAutoReplyEmail,
  type BuiltEmail,
  type ContactEmailData,
} from "./email-templates";
import { getD1Database } from "@/lib/db/d1";

export type ContactPayload = ContactEmailData;

export interface ContactDispatchResult {
  delivered: boolean;
  ownerEmailSent: boolean;
  autoReplySent: boolean;
  provider: "brevo" | "resend" | "mixed" | "standby";
  ownerMessageId?: string;
  autoReplyMessageId?: string;
}

interface SingleSendResult {
  ok: boolean;
  provider?: "brevo" | "resend";
  messageId?: string;
}

interface SingleSendOptions {
  toEmail: string;
  toName: string;
  replyToEmail: string;
  replyToName: string;
  email: BuiltEmail;
  tags: string[];
  headers?: Record<string, string>;
}

interface RateLimitEntry {
  count: number;
  lastTimestamp: number;
  resetTime: number;
}

const IP_COOLDOWN_MS = 30 * 1000;
const HOURLY_WINDOW_MS = 60 * 60 * 1000;
const MAX_IP_HOURLY = 5;
const MAX_EMAIL_HOURLY = 3;
const MAX_GLOBAL_PER_MINUTE = 10;

const ipCooldownMap = new Map<string, number>();
const ipHourlyMap = new Map<string, RateLimitEntry>();
const emailHourlyMap = new Map<string, RateLimitEntry>();
let globalMinuteCount = 0;
let globalMinuteReset = Date.now() + 60000;

function pruneRateLimitEntries(now: number) {
  if (ipCooldownMap.size > 150) {
    for (const [ip, ts] of ipCooldownMap.entries()) {
      if (now - ts > IP_COOLDOWN_MS) ipCooldownMap.delete(ip);
    }
  }
  if (ipHourlyMap.size > 150) {
    for (const [ip, entry] of ipHourlyMap.entries()) {
      if (now > entry.resetTime) ipHourlyMap.delete(ip);
    }
  }
  if (emailHourlyMap.size > 150) {
    for (const [email, entry] of emailHourlyMap.entries()) {
      if (now > entry.resetTime) emailHourlyMap.delete(email);
    }
  }
}

export function validateContactPayload(input: Partial<ContactPayload>): {
  ok: boolean;
  data?: ContactPayload;
  error?: string;
} {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const rawTopic = typeof input.topic === "string" ? input.topic.trim() : "";
  const topic = rawTopic || DEFAULT_ROLE;
  const brief = typeof input.brief === "string" ? input.brief.trim() : "";

  const nameResult = validateName(name);
  if (!nameResult.isValid) {
    return { ok: false, error: nameResult.error || "Name must be between 2 and 60 characters." };
  }
  const emailResult = validateEmail(email);
  if (!emailResult.isValid || email.length > 120) {
    return { ok: false, error: emailResult.error || "Please enter a valid email address." };
  }
  if (topic.length > 100) {
    return { ok: false, error: "Selected role or topic is too long." };
  }
  const msgResult = validateMessage(brief);
  if (!msgResult.isValid || brief.length > MESSAGE_MAX_CHARS || countWords(brief) > MESSAGE_MAX_WORDS) {
    return {
      ok: false,
      error: msgResult.error || `Message must be between 1 and ${MESSAGE_MAX_WORDS} words.`,
    };
  }

  return { ok: true, data: { name, email, topic, brief } };
}

export function checkContactRateLimit(
  clientIp: string,
  email: string
): {
  allowed: boolean;
  reason?: string;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const normalizedIp = clientIp.trim() || "unknown";
  const normalizedEmail = email.trim().toLowerCase();

  pruneRateLimitEntries(now);

  // 1. Global velocity surge guard (10/min site-wide)
  if (now > globalMinuteReset) {
    globalMinuteCount = 0;
    globalMinuteReset = now + 60000;
  }
  if (globalMinuteCount >= MAX_GLOBAL_PER_MINUTE) {
    const retryAfter = Math.max(1, Math.ceil((globalMinuteReset - now) / 1000));
    return {
      allowed: false,
      reason: `High traffic right now. Please retry in ${retryAfter}s.`,
      retryAfterSeconds: retryAfter,
    };
  }

  // 2. IP burst cooldown (30s between consecutive submissions)
  const lastIpTime = ipCooldownMap.get(normalizedIp);
  if (lastIpTime && now - lastIpTime < IP_COOLDOWN_MS) {
    const retryAfter = Math.max(1, Math.ceil((IP_COOLDOWN_MS - (now - lastIpTime)) / 1000));
    return {
      allowed: false,
      reason: `Please wait ${retryAfter}s before sending another message.`,
      retryAfterSeconds: retryAfter,
    };
  }

  // 3. IP hourly budget (max 5/hour)
  let ipEntry = ipHourlyMap.get(normalizedIp);
  if (ipEntry && now > ipEntry.resetTime) {
    ipHourlyMap.delete(normalizedIp);
    ipEntry = undefined;
  }
  if (ipEntry && ipEntry.count >= MAX_IP_HOURLY) {
    const retryAfter = Math.max(1, Math.ceil((ipEntry.resetTime - now) / 1000));
    const retryMinutes = Math.ceil(retryAfter / 60);
    return {
      allowed: false,
      reason: `Hourly submission limit reached for this device. Try again in ${retryMinutes} min.`,
      retryAfterSeconds: retryAfter,
    };
  }

  // 4. Email hourly budget (max 3/hour)
  let emailEntry = emailHourlyMap.get(normalizedEmail);
  if (emailEntry && now > emailEntry.resetTime) {
    emailHourlyMap.delete(normalizedEmail);
    emailEntry = undefined;
  }
  if (emailEntry && emailEntry.count >= MAX_EMAIL_HOURLY) {
    const retryAfter = Math.max(1, Math.ceil((emailEntry.resetTime - now) / 1000));
    const retryMinutes = Math.ceil(retryAfter / 60);
    return {
      allowed: false,
      reason: `Too many inquiries from "${normalizedEmail}". Please wait ${retryMinutes} min.`,
      retryAfterSeconds: retryAfter,
    };
  }

  return { allowed: true };
}

export function recordContactSubmission(clientIp: string, email: string): void {
  const now = Date.now();
  const normalizedIp = clientIp.trim() || "unknown";
  const normalizedEmail = email.trim().toLowerCase();

  pruneRateLimitEntries(now);
  globalMinuteCount += 1;
  ipCooldownMap.set(normalizedIp, now);

  const ipEntry = ipHourlyMap.get(normalizedIp);
  if (!ipEntry || now > ipEntry.resetTime) {
    ipHourlyMap.set(normalizedIp, {
      count: 1,
      lastTimestamp: now,
      resetTime: now + HOURLY_WINDOW_MS,
    });
  } else {
    ipEntry.count += 1;
    ipEntry.lastTimestamp = now;
  }

  const emailEntry = emailHourlyMap.get(normalizedEmail);
  if (!emailEntry || now > emailEntry.resetTime) {
    emailHourlyMap.set(normalizedEmail, {
      count: 1,
      lastTimestamp: now,
      resetTime: now + HOURLY_WINDOW_MS,
    });
  } else {
    emailEntry.count += 1;
    emailEntry.lastTimestamp = now;
  }
}

export async function checkContactRateLimitAsync(
  clientIp: string,
  email: string
): Promise<{
  allowed: boolean;
  reason?: string;
  retryAfterSeconds?: number;
}> {
  const db = await getD1Database();
  if (!db) {
    return checkContactRateLimit(clientIp, email);
  }

  const now = Date.now();
  const normalizedIp = clientIp.trim() || "unknown";
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const keys = ["global:min", `ip:cd:${normalizedIp}`, `ip:hr:${normalizedIp}`, `email:hr:${normalizedEmail}`];
    const placeholders = keys.map(() => "?").join(", ");
    const rows = await db
      .prepare(
        `SELECT bucket_key, count, last_at, reset_at
         FROM contact_rate_limits
         WHERE bucket_key IN (${placeholders})`
      )
      .bind(...keys)
      .all<{ bucket_key: string; count: number; last_at: number; reset_at: number }>();

    const byKey = new Map<string, { count: number; last_at: number; reset_at: number }>();
    for (const row of rows.results ?? []) {
      byKey.set(row.bucket_key, row);
    }

    const globalRow = byKey.get("global:min");
    if (globalRow && now <= globalRow.reset_at && globalRow.count >= MAX_GLOBAL_PER_MINUTE) {
      const retryAfter = Math.max(1, Math.ceil((globalRow.reset_at - now) / 1000));
      return {
        allowed: false,
        reason: `High traffic right now. Please retry in ${retryAfter}s.`,
        retryAfterSeconds: retryAfter,
      };
    }

    const cdRow = byKey.get(`ip:cd:${normalizedIp}`);
    if (cdRow && now - cdRow.last_at < IP_COOLDOWN_MS) {
      const retryAfter = Math.max(1, Math.ceil((IP_COOLDOWN_MS - (now - cdRow.last_at)) / 1000));
      return {
        allowed: false,
        reason: `Please wait ${retryAfter}s before sending another message.`,
        retryAfterSeconds: retryAfter,
      };
    }

    const ipRow = byKey.get(`ip:hr:${normalizedIp}`);
    if (ipRow && now <= ipRow.reset_at && ipRow.count >= MAX_IP_HOURLY) {
      const retryAfter = Math.max(1, Math.ceil((ipRow.reset_at - now) / 1000));
      const retryMinutes = Math.ceil(retryAfter / 60);
      return {
        allowed: false,
        reason: `Hourly submission limit reached for this device. Try again in ${retryMinutes} min.`,
        retryAfterSeconds: retryAfter,
      };
    }

    const emailRow = byKey.get(`email:hr:${normalizedEmail}`);
    if (emailRow && now <= emailRow.reset_at && emailRow.count >= MAX_EMAIL_HOURLY) {
      const retryAfter = Math.max(1, Math.ceil((emailRow.reset_at - now) / 1000));
      const retryMinutes = Math.ceil(retryAfter / 60);
      return {
        allowed: false,
        reason: `Too many inquiries from "${normalizedEmail}". Please wait ${retryMinutes} min.`,
        retryAfterSeconds: retryAfter,
      };
    }

    return { allowed: true };
  } catch {
    return checkContactRateLimit(clientIp, email);
  }
}

export async function recordContactSubmissionAsync(
  clientIp: string,
  email: string
): Promise<void> {
  // Always update in-memory fallback too for same-isolate velocity protection.
  recordContactSubmission(clientIp, email);

  const db = await getD1Database();
  if (!db) return;

  const now = Date.now();
  const normalizedIp = clientIp.trim() || "unknown";
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const upsertSql = `
      INSERT INTO contact_rate_limits (bucket_key, count, last_at, reset_at)
      VALUES (?, 1, ?, ?)
      ON CONFLICT(bucket_key) DO UPDATE SET
        count = CASE WHEN ? > reset_at THEN 1 ELSE count + 1 END,
        last_at = ?,
        reset_at = CASE WHEN ? > reset_at THEN ? ELSE reset_at END
    `;
    const minReset = now + 60000;
    const hrReset = now + HOURLY_WINDOW_MS;

    await db.batch([
      db.prepare(upsertSql).bind("global:min", now, minReset, now, now, now, minReset),
      db
        .prepare(upsertSql)
        .bind(`ip:cd:${normalizedIp}`, now, now + IP_COOLDOWN_MS, now, now, now, now + IP_COOLDOWN_MS),
      db
        .prepare(upsertSql)
        .bind(`ip:hr:${normalizedIp}`, now, hrReset, now, now, now, hrReset),
      db
        .prepare(upsertSql)
        .bind(`email:hr:${normalizedEmail}`, now, hrReset, now, now, now, hrReset),
      db.prepare(`DELETE FROM contact_rate_limits WHERE reset_at < ?`).bind(now - HOURLY_WINDOW_MS),
    ]);
  } catch {
    // Graceful fallback: in-memory state already recorded.
  }
}

const EMAIL_FETCH_TIMEOUT_MS = 10_000;

async function sendSingleEmailViaBrevo(options: SingleSendOptions): Promise<SingleSendResult> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) return { ok: false };

  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || "hello@gauravpatil.site";
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || "Gaurav Patil";

  const payload: Record<string, unknown> = {
    sender: { email: senderEmail, name: senderName },
    to: [{ email: options.toEmail, name: options.toName }],
    replyTo: { email: options.replyToEmail, name: options.replyToName },
    subject: options.email.subject,
    htmlContent: options.email.html,
    textContent: options.email.text,
    tags: options.tags,
  };
  if (options.headers) {
    payload.headers = options.headers;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), EMAIL_FETCH_TIMEOUT_MS);
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) return { ok: false };
    const json = (await res.json().catch(() => ({}))) as { messageId?: string };
    return { ok: true, provider: "brevo", messageId: json.messageId };
  } finally {
    clearTimeout(timeout);
  }
}

async function sendSingleEmailViaResend(options: SingleSendOptions): Promise<SingleSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return { ok: false };

  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || "hello@gauravpatil.site";
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || "Gaurav Patil";

  const payload: Record<string, unknown> = {
    from: `${senderName} <${senderEmail}>`,
    to: [options.toEmail],
    reply_to: options.replyToEmail,
    subject: options.email.subject,
    html: options.email.html,
    text: options.email.text,
  };
  if (options.headers) {
    payload.headers = options.headers;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), EMAIL_FETCH_TIMEOUT_MS);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) return { ok: false };
    const json = (await res.json().catch(() => ({}))) as { id?: string };
    return { ok: true, provider: "resend", messageId: json.id };
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendAdminOtpEmail(
  toEmail: string,
  code: string
): Promise<{ ok: boolean; provider?: "brevo" | "resend" }> {
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || "hello@gauravpatil.site";
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || "Gaurav Patil";

  const email: BuiltEmail = {
    subject: `Portfolio Admin OTP: ${code}`,
    text: `Your one-time admin sign-in code is ${code}. It expires in 10 minutes. If you did not request this code, ignore this email.`,
    html: `<div style="font-family:system-ui,-apple-system,sans-serif;background:#141414;color:#ece6d8;padding:32px;border-radius:16px;max-width:480px;margin:0 auto;">
      <p style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#ff4d1f;margin:0 0 12px;">Portfolio Admin</p>
      <h1 style="font-size:22px;margin:0 0 16px;color:#ece6d8;">One-Time Sign-In Code</h1>
      <p style="font-size:14px;line-height:1.6;color:#a7a194;margin:0 0 24px;">Use this verification code to access the portfolio admin dashboard. It expires in 10 minutes and can only be used once.</p>
      <div style="font-family:monospace;font-size:32px;font-weight:700;letter-spacing:0.25em;color:#ece6d8;background:#1e1d1a;border:1px solid #2c2a27;padding:18px 24px;border-radius:12px;text-align:center;">${code}</div>
      <p style="font-size:12px;color:#7c776e;margin:24px 0 0;">If you did not request this login, you can safely ignore this message.</p>
    </div>`,
  };

  const result = await sendWithFailover({
    toEmail,
    toName: "Portfolio Admin",
    replyToEmail: senderEmail,
    replyToName: senderName,
    email,
    tags: ["admin_otp", "security"],
    headers: {
      "X-Auto-Response-Suppress": "OOF, AutoReply",
    },
  });

  return { ok: result.ok, provider: result.provider };
}

async function sendWithFailover(options: SingleSendOptions): Promise<SingleSendResult> {
  const brevo = await sendSingleEmailViaBrevo(options).catch(() => ({ ok: false as const }));
  if (brevo.ok) return brevo;

  const resend = await sendSingleEmailViaResend(options).catch(() => ({ ok: false as const }));
  if (resend.ok) return resend;

  return { ok: false };
}

export async function dispatchContactInquiry(
  data: ContactPayload,
  requestId: string
): Promise<ContactDispatchResult> {
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || "hello@gauravpatil.site";
  const senderName = process.env.BREVO_SENDER_NAME?.trim() || "Gaurav Patil";
  const recipient =
    process.env.BREVO_NOTIFICATION_RECIPIENT?.trim() || "gauravpatil5737@gmail.com";

  const ownerEmail = buildOwnerNotificationEmail(data, requestId);
  const autoReplyEmail = buildVisitorAutoReplyEmail(data, requestId);

  const [ownerOutcome, autoReplyOutcome] = await Promise.allSettled([
    sendWithFailover({
      toEmail: recipient,
      toName: "Gaurav Patil",
      replyToEmail: data.email,
      replyToName: data.name,
      email: ownerEmail,
      tags: ["portfolio_inquiry", "internal_notification"],
    }),
    sendWithFailover({
      toEmail: data.email,
      toName: data.name,
      replyToEmail: senderEmail,
      replyToName: senderName,
      email: autoReplyEmail,
      headers: {
        "X-Auto-Response-Suppress": "OOF, AutoReply",
        "Auto-Submitted": "auto-replied",
      },
      tags: ["portfolio_auto_reply", "visitor_confirmation"],
    }),
  ]);

  const ownerRes: SingleSendResult =
    ownerOutcome.status === "fulfilled" ? ownerOutcome.value : { ok: false };
  const autoRes: SingleSendResult =
    autoReplyOutcome.status === "fulfilled" ? autoReplyOutcome.value : { ok: false };

  const providers = new Set(
    [ownerRes.provider, autoRes.provider].filter((p): p is "brevo" | "resend" => Boolean(p))
  );

  let provider: ContactDispatchResult["provider"] = "standby";
  if (providers.size === 1) {
    provider = providers.has("brevo") ? "brevo" : "resend";
  } else if (providers.size > 1) {
    provider = "mixed";
  }

  return {
    delivered: ownerRes.ok,
    ownerEmailSent: ownerRes.ok,
    autoReplySent: autoRes.ok,
    provider,
    ownerMessageId: ownerRes.messageId,
    autoReplyMessageId: autoRes.messageId,
  };
}
