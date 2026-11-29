import type { Metadata } from "next";
import Send2MePortalClient from "./Send2MePortalClient";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Download Send2Me | Direct P2P File Transfer & Live Folder Sync",
  description:
    "Download Send2Me v0.0.1 for Windows or open send2me.eu.cc. Direct peer-to-peer file transfers up to 10GB and live folder sync with zero cloud storage.",
  alternates: {
    canonical: "https://send2me.apps.gauravpatil.site",
  },
};

const baseDesktopDownloadUrl = (
  process.env.NEXT_PUBLIC_SEND2ME_DOWNLOAD_URL ||
  "https://gphost.eu.cc/raw/send2me-desktop"
).split("?")[0];

const baseDesktopShareUrl = (
  process.env.NEXT_PUBLIC_SEND2ME_SHARE_URL ||
  "https://gphost.eu.cc/f/send2me-desktop"
).split("?")[0];

export default function Send2MePortalPage() {
  return (
    <Send2MePortalClient
      desktopDownloadUrl={baseDesktopDownloadUrl}
      desktopShareUrl={baseDesktopShareUrl}
    />
  );
}
