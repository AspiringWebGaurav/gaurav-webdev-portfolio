import crypto from "crypto";
import { getAdminDb } from "@/lib/admin/firebase-admin";

export type NewsletterSource =
  | "resume"
  | "inquiry"
  | "recruiter"
  | "live_chat"
  | "talk"
  | "portfolio";

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/i;

function emailToKey(email: string): string {
  return crypto
    .createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex")
    .slice(0, 32);
}

/**
 * Permanently binds any verified portfolio service user into the shared
 * GN newsletter list (`/newsletter/subscribers/{sha256Key}`).
 *
 * - Never overwrites or re-subscribes an already `unsubscribed` email.
 * - Never writes duplicate records for already `active` subscribers.
 * - Fire-and-forget safe: never throws or blocks the caller flow.
 */
export async function bindPortfolioUserToNewsletter(
  rawEmail: string,
  source: NewsletterSource,
): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return;

  const senderEmail = (process.env.BREVO_SENDER_EMAIL || "").trim().toLowerCase();
  if (senderEmail && email === senderEmail) return;

  try {
    const db = getAdminDb();
    if (!db) return;

    const ref = db.ref(`newsletter/subscribers/${emailToKey(email)}`);
    const snap = await ref.get();

    if (snap.exists()) {
      // Preserve existing active or unsubscribed state strictly.
      return;
    }

    await ref.set({
      email,
      status: "active",
      source,
      subscribedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("Newsletter auto-bind warning:", err);
  }
}
