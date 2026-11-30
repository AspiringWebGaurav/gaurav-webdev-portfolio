import React from "react";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  SEND2ME_ADMIN_COOKIE_NAME,
} from "@/lib/admin/constants";
import { verifyAdminSession } from "@/lib/admin/auth";
import { rtdbDataSource } from "@/lib/admin/datasource/rtdb";
import { MarqueeNotice, normalizeNotices } from "@/lib/downex/notices";
import { type DownexMachine } from "@/lib/downex/machines";
import { normalizeAppMachinesMap } from "@/lib/ecosystem/app-admin";
import { SEND2ME_ADMIN_UI_CONFIG } from "@/lib/ecosystem/admin-ui-config";
import DownexAdminClient from "@/app/downex/admin/DownexAdminClient";

export const dynamic = "force-dynamic";

export default async function Send2MeAdminPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const initialTab: "HOME" | "CLIENTS" | "NOTICES" =
    sp?.tab === "notices"
      ? "NOTICES"
      : sp?.tab === "clients"
      ? "CLIENTS"
      : "HOME";

  const cookieStore = await cookies();
  const sessionCookie =
    cookieStore.get(SEND2ME_ADMIN_COOKIE_NAME)?.value ||
    cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const verifiedSession = sessionCookie
    ? await verifyAdminSession(sessionCookie)
    : null;

  let initialMachines: DownexMachine[] = [];
  let initialNotices: MarqueeNotice[] = [];

  if (verifiedSession) {
    const [machinesMap, noticesMap] = await Promise.all([
      rtdbDataSource.getValue<Record<string, Record<string, unknown>>>(
        "ecosystem/apps/send2me/machines"
      ),
      rtdbDataSource.getValue<Record<string, unknown>>(
        "ecosystem/apps/send2me/notices"
      ),
    ]);

    initialMachines = normalizeAppMachinesMap("send2me", machinesMap);
    initialNotices = normalizeNotices(noticesMap);
  }

  return (
    <DownexAdminClient
      initialSession={verifiedSession}
      initialMachines={initialMachines}
      initialNotices={initialNotices}
      initialTab={initialTab}
      config={SEND2ME_ADMIN_UI_CONFIG}
    />
  );
}
