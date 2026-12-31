import type { Metadata } from "next";
import {
  UnsubscribeClient,
  type UnsubscribeViewState,
} from "@/components/gn/unsubscribe-client";
import { getSubscriberStatus } from "@/lib/gn/firebase-rest";
import { verifyUnsubscribeToken } from "@/lib/gn/unsubscribe-token";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Unsubscribe — Gaurav Newsletter",
  description: "Manage your Gaurav Newsletter subscription.",
  robots: { index: false, follow: false },
};

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"•".repeat(Math.max(2, Math.min(6, local.length - visible.length)))}@${domain}`;
}

export default async function GnUnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token.trim() : "";

  let initialState: UnsubscribeViewState = "invalid";
  let maskedEmail: string | null = null;

  if (token) {
    const payload = await verifyUnsubscribeToken(token);
    if (payload) {
      maskedEmail = maskEmail(payload.email);
      const status = await getSubscriberStatus(payload.email);
      if (status === "unsubscribed") {
        initialState = "already_unsubscribed";
      } else if (status === "error") {
        initialState = "error";
      } else {
        initialState = "confirm";
      }
    }
  }

  return (
    <UnsubscribeClient
      initialState={initialState}
      maskedEmail={maskedEmail}
      token={token}
    />
  );
}
