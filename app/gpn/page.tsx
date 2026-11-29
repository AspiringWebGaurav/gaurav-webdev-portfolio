import type { Metadata } from "next";
import GpnPortalClient from "./GpnPortalClient";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Download GPN Notes | Private Encrypted Local-First Workspace",
  description:
    "Download GPN Notes v0.0.1 for Windows or open the web workspace. Offline-first SQLite notes, zero-knowledge encryption, and real-time Yjs CRDT sync.",
  alternates: {
    canonical: "https://gpn.apps.gauravpatil.site",
  },
};

const baseDesktopDownloadUrl = (
  process.env.NEXT_PUBLIC_GPN_DOWNLOAD_URL ||
  "https://gphost.eu.cc/raw/gpn-desktop"
).split("?")[0];

const baseDesktopShareUrl = (
  process.env.NEXT_PUBLIC_GPN_SHARE_URL ||
  "https://gphost.eu.cc/f/gpn-desktop"
).split("?")[0];

export default function GpnPortalPage() {
  return (
    <GpnPortalClient
      desktopDownloadUrl={baseDesktopDownloadUrl}
      desktopShareUrl={baseDesktopShareUrl}
    />
  );
}
