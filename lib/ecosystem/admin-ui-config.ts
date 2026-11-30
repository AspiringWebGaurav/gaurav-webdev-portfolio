import type { MarqueeNoticeTone } from "@/lib/downex/notices";

export interface AppMarqueeTemplate {
  title: string;
  text: string;
  tone: Exclude<MarqueeNoticeTone, "custom">;
  durationMs: number | null;
  showCountdown: boolean;
}

export interface AppAdminUiConfig {
  appKey: "downex" | "send2me";
  brandName: string;
  brandSlug: string;
  brandSubtitle: string;
  adminBadge: string;
  logoSrc: string;
  cookieName: string;
  storagePrefix: string;
  oauthTarget: "downex" | "send2me";
  apiBase: {
    session: string;
    machines: string;
    stream: string;
    directive: string;
    notices: string;
    otpSend: string;
    otpVerify: string;
  };
  noticeDeliveredMessage: string;
  previewPlaceholderText: string;
  noticeInputPlaceholder: string;
  templates?: AppMarqueeTemplate[];
}

export const SEND2ME_ADMIN_UI_CONFIG: AppAdminUiConfig = {
  appKey: "send2me",
  brandName: "Send2Me",
  brandSlug: "send2me",
  brandSubtitle: "p2p transfer",
  adminBadge: "Send2Me Admin",
  logoSrc: "/brand/send2me-logo.png",
  cookieName: "send2me_admin_session",
  storagePrefix: "send2me",
  oauthTarget: "send2me",
  apiBase: {
    session: "/api/admin/send2me/session",
    machines: "/api/admin/send2me/machines",
    stream: "/api/admin/send2me/stream",
    directive: "/api/admin/send2me/directive",
    notices: "/api/admin/send2me/notices",
    otpSend: "/api/send2me/auth/otp/send",
    otpVerify: "/api/send2me/auth/otp/verify",
  },
  noticeDeliveredMessage: "Live notice sent to all Send2Me apps.",
  previewPlaceholderText:
    "Next update expected in 2 days — faster P2P transfers & UI polish",
  noticeInputPlaceholder:
    "Write notice (e.g. Next update expected in 2 days — faster P2P transfers)",
  templates: [
    {
      title: "Next Update 2d",
      text: "Next update expected in 2 days — faster P2P transfers & UI polish",
      tone: "update",
      durationMs: 2 * 24 * 60 * 60 * 1000,
      showCountdown: true,
    },
    {
      title: "New Version Out",
      text: "New Send2Me update available — click Check updates in the sidebar",
      tone: "update",
      durationMs: 24 * 60 * 60 * 1000,
      showCountdown: false,
    },
    {
      title: "Relay Check",
      text: "Quick relay check in progress — direct LAN transfers stay safe",
      tone: "warning",
      durationMs: 2 * 60 * 60 * 1000,
      showCountdown: true,
    },
    {
      title: "Urgent Restart",
      text: "Please restart Send2Me to apply the latest engine update",
      tone: "alert",
      durationMs: 6 * 60 * 60 * 1000,
      showCountdown: false,
    },
    {
      title: "Direct Transfer Tip",
      text: "Keep devices on the same Wi-Fi for full-speed LAN direct transfers",
      tone: "tip",
      durationMs: 12 * 60 * 60 * 1000,
      showCountdown: false,
    },
    {
      title: "Folder Sync",
      text: "Pair trusted devices in Devices to mirror folders automatically",
      tone: "event",
      durationMs: 24 * 60 * 60 * 1000,
      showCountdown: false,
    },
    {
      title: "Official Link",
      text: "Always verify and download Send2Me only from gauravpatil.site",
      tone: "info",
      durationMs: null,
      showCountdown: false,
    },
    {
      title: "Thank You",
      text: "Thank you for using Send2Me — more improvements arriving soon",
      tone: "info",
      durationMs: 7 * 24 * 60 * 60 * 1000,
      showCountdown: false,
    },
  ],
};
