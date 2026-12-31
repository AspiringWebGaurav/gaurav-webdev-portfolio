import { NextResponse } from "next/server";
import {
  buildDeliverabilityHeaders,
  buildNewsletterHtml,
  buildNewsletterText,
  type NewsletterDraft,
} from "@/lib/gn/email-template";
import { listSubscribers } from "@/lib/gn/firebase-rest";
import { appendHistoryEvent } from "@/lib/gn/history-store";
import { getOwnerSessionFromRequest } from "@/lib/gn/owner-auth";
import { emailBreaker, fetchWithTimeout } from "@/lib/gn/resilience";
import { signUnsubscribeToken } from "@/lib/gn/unsubscribe-token";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-z]{2,24}$/i;

function getAppOrigin(): string {
  const raw =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://gauravpatil.site";
  return raw.trim().replace(/\/+$/, "");
}

async function sendSingleEmail({
  to,
  subject,
  html,
  text,
  headers,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers: Record<string, string>;
}): Promise<{ ok: boolean; provider?: "RESEND" | "BREVO"; error?: string }> {
  const senderEmail = (process.env.BREVO_SENDER_EMAIL || "hello@gauravpatil.site").trim();
  const senderName = (process.env.BREVO_SENDER_NAME || "Gaurav Patil").trim();
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  const brevoKey = (process.env.BREVO_API_KEY || "").trim();
  const isBrevoRestKey = brevoKey.startsWith("xkeysib-");

  try {
    return await emailBreaker.run(async () => {
      if (resendKey && !isBrevoRestKey) {
        const res = await fetchWithTimeout(
          "https://api.resend.com/emails",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: `${senderName} <${senderEmail}>`,
              to: [to],
              subject,
              html,
              text,
              headers,
            }),
          },
          8000,
        );
        if (res.status >= 500 || res.status === 429) {
          throw new Error(`Resend temporarily unavailable (HTTP ${res.status})`);
        }
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          return {
            ok: false,
            provider: "RESEND" as const,
            error: `Resend failed (HTTP ${res.status})${body ? `: ${body.slice(0, 140)}` : ""}`,
          };
        }
        return { ok: true, provider: "RESEND" as const };
      }

      if (isBrevoRestKey) {
        const res = await fetchWithTimeout(
          "https://api.brevo.com/v3/smtp/email",
          {
            method: "POST",
            headers: {
              "api-key": brevoKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              sender: { name: senderName, email: senderEmail },
              to: [{ email: to }],
              subject,
              htmlContent: html,
              textContent: text,
              headers,
            }),
          },
          8000,
        );
        if (res.status >= 500 || res.status === 429) {
          throw new Error(`Brevo temporarily unavailable (HTTP ${res.status})`);
        }
        if (!res.ok) {
          return {
            ok: false,
            provider: "BREVO" as const,
            error: `Brevo failed (HTTP ${res.status})`,
          };
        }
        return { ok: true, provider: "BREVO" as const };
      }

      return {
        ok: false,
        error: "No REST email provider configured (set RESEND_API_KEY or Brevo REST key).",
      };
    });
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Email provider temporarily unavailable.",
    };
  }
}

export async function POST(request: Request) {
  const session = await getOwnerSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  let draft: NewsletterDraft;
  let selectedEmails: string[] = [];

  try {
    const body = (await request.json()) as {
      draft?: Partial<NewsletterDraft>;
      selectedEmails?: string[];
    };
    const raw = body.draft ?? {};
    draft = {
      subject: typeof raw.subject === "string" ? raw.subject.trim() : "",
      previewText: typeof raw.previewText === "string" ? raw.previewText.trim() : "",
      body: typeof raw.body === "string" ? raw.body.trim() : "",
      ctaLabel: typeof raw.ctaLabel === "string" ? raw.ctaLabel.trim() : "",
      ctaUrl: typeof raw.ctaUrl === "string" ? raw.ctaUrl.trim() : "",
      audience: raw.audience === "test" ? "test" : "all",
      testEmail: typeof raw.testEmail === "string" ? raw.testEmail.trim().toLowerCase() : "",
    };
    if (Array.isArray(body.selectedEmails)) {
      selectedEmails = body.selectedEmails
        .map((e) => (typeof e === "string" ? e.trim().toLowerCase() : ""))
        .filter((e) => EMAIL_REGEX.test(e));
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!draft.subject || !draft.body) {
    return NextResponse.json(
      { ok: false, error: "Subject and email body are required." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const origin = getAppOrigin();
  const isTest = draft.audience === "test";

  let recipients: string[] = [];
  if (isTest) {
    if (!EMAIL_REGEX.test(draft.testEmail)) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid test recipient email." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    recipients = [draft.testEmail];
  } else {
    try {
      const listResult = await listSubscribers();
      if (!listResult.ok) {
        throw new Error(listResult.error || "Could not load subscribers");
      }
      const activeSet = new Set(
        listResult.subscribers
          .filter((s) => s.status === "active")
          .map((s) => s.email.trim().toLowerCase()),
      );
      if (selectedEmails.length > 0) {
        recipients = selectedEmails.filter((e) => activeSet.has(e));
      } else {
        recipients = Array.from(activeSet);
      }
    } catch (error) {
      await appendHistoryEvent({
        category: "email",
        action: "issue_broadcast",
        status: "error",
        summary: `Failed to load active subscribers for "${draft.subject}"`,
        detail: error instanceof Error ? error.message : "Database error",
      });
      return NextResponse.json(
        { ok: false, error: "Could not load active subscriber list." },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    if (recipients.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No active recipients to send to." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
  }

  // Respect Cloudflare Workers subrequest budget per invocation.
  const capped = recipients.slice(0, 40);
  let sentCount = 0;
  let failedCount = 0;
  let lastError = "";
  let usedProvider: "RESEND" | "BREVO" | undefined;

  for (const recipient of capped) {
    let unsubscribeUrl = `${origin}/gn/unsubscribe`;
    try {
      const token = await signUnsubscribeToken(recipient);
      unsubscribeUrl = `${origin}/gn/unsubscribe?token=${encodeURIComponent(token)}`;
    } catch {
      // Fallback link if signing secret is absent in dev
    }

    const html = buildNewsletterHtml(draft, unsubscribeUrl);
    const text = buildNewsletterText(draft, unsubscribeUrl);
    const headers = buildDeliverabilityHeaders(unsubscribeUrl);

    const result = await sendSingleEmail({
      to: recipient,
      subject: draft.subject,
      html,
      text,
      headers,
    });

    if (result.provider) usedProvider = result.provider;
    if (result.ok) {
      sentCount += 1;
    } else {
      failedCount += 1;
      lastError = result.error || "Unknown email error";
    }
  }

  await appendHistoryEvent({
    category: "email",
    action: isTest ? "issue_test" : "issue_broadcast",
    status: failedCount === 0 ? "ok" : sentCount > 0 ? "warn" : "error",
    summary: isTest
      ? `${failedCount === 0 ? "Sent test email" : "Test email failed"} → ${capped[0]}`
      : `Broadcast "${draft.subject}" — ${sentCount}/${capped.length} delivered`,
    detail: lastError || `Subject: ${draft.subject}`,
    meta: {
      subject: draft.subject,
      audience: isTest ? "test" : "all",
      sent: sentCount,
      failed: failedCount,
      ...(usedProvider ? { provider: usedProvider } : {}),
    },
  });

  if (sentCount === 0) {
    return NextResponse.json(
      {
        ok: false,
        provider: usedProvider,
        sent: 0,
        failed: failedCount,
        error: lastError || "Could not deliver email.",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      provider: usedProvider,
      sent: sentCount,
      failed: failedCount,
      recipients: isTest ? capped : undefined,
      skipped: Math.max(0, recipients.length - capped.length),
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
