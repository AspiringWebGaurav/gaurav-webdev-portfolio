import { cookies } from "next/headers";
import { IssueEmailConsole } from "@/components/gn/issue-email-console";
import { OwnerLoginGate } from "@/components/gn/owner-login-gate";
import { SESSION_COOKIE_NAME, verifyOwnerSession } from "@/lib/gn/owner-auth";

export const dynamic = "force-dynamic";

type NavTab = "issue" | "templates" | "list" | "history";

function resolveInitialLock(rawCookie: string | undefined): {
  initialLockedUntil: number;
  initialNowMs: number;
} {
  const rawLock = Number(rawCookie ?? 0);
  const serverNow = Date.now();
  const initialLockedUntil =
    Number.isFinite(rawLock) && rawLock > serverNow ? rawLock : 0;
  return { initialLockedUntil, initialNowMs: serverNow };
}

export default async function GnPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifyOwnerSession(sessionToken);

  const rawTheme = cookieStore.get("gn_console_theme")?.value;
  const initialTheme =
    rawTheme === "light" || rawTheme === "dark" ? rawTheme : "paper";

  if (!session) {
    const { initialLockedUntil, initialNowMs } = resolveInitialLock(
      cookieStore.get("gn_gate_lock_until")?.value,
    );

    return (
      <OwnerLoginGate
        initialLockedUntil={initialLockedUntil}
        initialNowMs={initialNowMs}
      />
    );
  }

  const rawTab = cookieStore.get("gn_active_tab")?.value;
  const initialTab: NavTab =
    rawTab === "templates" || rawTab === "list" || rawTab === "history"
      ? rawTab
      : "issue";

  return (
    <IssueEmailConsole initialTab={initialTab} initialTheme={initialTheme} />
  );
}
