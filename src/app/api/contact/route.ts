import { NextRequest, NextResponse } from "next/server";
import {
  checkContactRateLimitAsync,
  dispatchContactInquiry,
  recordContactSubmissionAsync,
  validateContactPayload,
} from "@/lib/contact/dispatch";
import { saveContactInquiryToD1 } from "@/lib/db/portfolio-repo";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

export const dynamic = "force-dynamic";

function getClientIp(request: NextRequest): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: NextRequest) {
  const requestId = `req_${crypto.randomUUID().slice(0, 8)}`;

  const contentLength = request.headers.get("content-length");
  if (contentLength && Number.parseInt(contentLength, 10) > 1048576) {
    return NextResponse.json(
      { success: false, error: "Request payload exceeds 1MB limit.", requestId },
      { status: 413 }
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, error: "Invalid JSON payload.", requestId },
      { status: 400 }
    );
  }

  const validation = validateContactPayload({
    name: typeof body.name === "string" ? body.name : "",
    email: typeof body.email === "string" ? body.email : "",
    topic:
      typeof body.topic === "string"
        ? body.topic
        : typeof body.subject === "string"
          ? body.subject
          : "",
    brief:
      typeof body.brief === "string"
        ? body.brief
        : typeof body.message === "string"
          ? body.message
          : "",
  });

  if (!validation.ok || !validation.data) {
    return NextResponse.json(
      { success: false, error: validation.error || "Invalid inquiry fields.", requestId },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  const rate = await checkContactRateLimitAsync(clientIp, validation.data.email);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: rate.reason || "Submission rate limit reached. Please try again later.",
        requestId,
      },
      {
        status: 429,
        headers: rate.retryAfterSeconds
          ? { "Retry-After": String(rate.retryAfterSeconds) }
          : undefined,
      }
    );
  }

  const rawToken =
    typeof body.turnstileToken === "string"
      ? body.turnstileToken
      : typeof body["cf-turnstile-response"] === "string"
        ? body["cf-turnstile-response"]
        : undefined;

  const hostname = request.nextUrl.hostname;
  const turnstile = await verifyTurnstileToken(rawToken, clientIp, hostname);
  if (!turnstile.success) {
    return NextResponse.json(
      {
        success: false,
        error: turnstile.error || "Cloudflare Turnstile verification failed.",
        requestId,
      },
      { status: 403 }
    );
  }

  const dispatch = await dispatchContactInquiry(validation.data, requestId);
  const storedInDb = await saveContactInquiryToD1({
    id: requestId,
    name: validation.data.name,
    email: validation.data.email,
    topic: validation.data.topic,
    brief: validation.data.brief,
    clientIp,
    delivered: dispatch.delivered,
    ownerEmailSent: dispatch.ownerEmailSent,
    autoReplySent: dispatch.autoReplySent,
    provider: dispatch.provider,
    ownerMessageId: dispatch.ownerMessageId,
    autoReplyMessageId: dispatch.autoReplyMessageId,
  });

  await recordContactSubmissionAsync(clientIp, validation.data.email);

  if (!dispatch.delivered && !storedInDb) {
    return NextResponse.json(
      {
        success: false,
        delivered: false,
        storedInDb: false,
        ownerEmailSent: dispatch.ownerEmailSent,
        autoReplySent: dispatch.autoReplySent,
        provider: dispatch.provider,
        error:
          "Email delivery is currently unavailable. Please reach out directly at hello@gauravpatil.site.",
        requestId,
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      delivered: dispatch.delivered,
      storedInDb,
      ownerEmailSent: dispatch.ownerEmailSent,
      autoReplySent: dispatch.autoReplySent,
      provider: dispatch.provider,
      messageId: dispatch.ownerMessageId ?? null,
      autoReplyMessageId: dispatch.autoReplyMessageId ?? null,
      requestId,
    },
    { status: dispatch.delivered ? 200 : 202 }
  );
}
