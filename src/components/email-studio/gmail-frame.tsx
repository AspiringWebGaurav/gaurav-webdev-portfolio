"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Archive,
  ArrowLeft,
  CornerUpLeft,
  CornerUpRight,
  Mail,
  MoreVertical,
  Star,
  Trash2,
} from "lucide-react";

export interface GmailFrameProps {
  mode: "desktop" | "mobile";
  subject: string;
  fromName: string;
  fromEmail: string;
  toLabel: string;
  timestamp: string;
  html: string;
  avatarBg?: string;
}

const MAX_DESKTOP_NO_SCROLL = 600;
const MAX_MOBILE_NO_SCROLL = 640;

export function GmailFrame({
  mode,
  subject,
  fromName,
  fromEmail,
  toLabel,
  timestamp,
  html,
  avatarBg = "#FF4D1F",
}: GmailFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [heightPx, setHeightPx] = useState(mode === "desktop" ? 240 : 280);
  const [overflowX, setOverflowX] = useState(false);

  const measureFrame = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      const bodyHeight = doc.body?.scrollHeight || 0;
      const docHeight = doc.documentElement?.scrollHeight || 0;
      const measured = Math.max(160, Math.ceil(Math.max(bodyHeight, docHeight)));
      const scrollW = doc.documentElement?.scrollWidth || 0;
      const clientW = doc.documentElement?.clientWidth || 0;
      setHeightPx(measured);
      setOverflowX(clientW > 0 && scrollW > clientW + 1);
    } catch {
      // ignore cross-origin guards
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(measureFrame, 80);
    return () => window.clearTimeout(timer);
  }, [html, mode, measureFrame]);

  const initial = (fromName.trim()[0] || "G").toUpperCase();
  const limit = mode === "desktop" ? MAX_DESKTOP_NO_SCROLL : MAX_MOBILE_NO_SCROLL;
  const fitsOneView = heightPx <= limit && !overflowX;

  if (mode === "mobile") {
    return (
      <div className="flex w-[390px] max-w-full flex-col overflow-hidden rounded-[28px] border border-[#2C2A27] bg-white text-[#202124] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
        {/* Status bar */}
        <div className="flex items-center justify-between bg-white px-5 pt-2.5 pb-1 text-[11px] font-semibold text-[#202124]">
          <span>10:30</span>
          <span className="h-3.5 w-16 rounded-full bg-[#111111]/10" aria-hidden="true" />
          <span className="text-[10px] tracking-tight">5G · 95%</span>
        </div>

        {/* Gmail mobile toolbar */}
        <div className="flex items-center justify-between border-b border-[#F1F3F4] px-3 py-2 text-[#5F6368]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <div className="flex items-center gap-4">
            <Archive className="h-4 w-4" aria-hidden="true" />
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <Mail className="h-4 w-4" aria-hidden="true" />
            <MoreVertical className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>

        {/* Subject + Inbox pill */}
        <div className="flex items-start justify-between gap-2 px-4 pt-3 pb-2">
          <h2 className="text-[17px] leading-[1.28] font-normal text-[#202124]">
            {subject}
            <span className="ml-2 inline-block rounded bg-[#F1F3F4] px-1.5 py-0.5 align-middle text-[10px] font-medium text-[#5F6368]">
              Inbox
            </span>
          </h2>
          <Star className="mt-0.5 h-4 w-4 shrink-0 text-[#5F6368]" aria-hidden="true" />
        </div>

        {/* Sender row */}
        <div className="flex items-center justify-between gap-2 px-4 pb-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: avatarBg }}
            >
              {initial}
            </span>
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5 truncate">
                <span className="truncate text-[13px] font-semibold text-[#202124]">
                  {fromName}
                </span>
                <span className="shrink-0 text-[11px] text-[#5F6368]">10:30 AM</span>
              </div>
              <p className="truncate text-[11px] text-[#5F6368]">to {toLabel}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-[#5F6368]">
            <CornerUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        </div>

        {/* Real HTML email iframe */}
        <div className="border-t border-[#F1F3F4] bg-white">
          <iframe
            ref={iframeRef}
            title={`Gmail mobile preview: ${subject}`}
            sandbox="allow-same-origin"
            srcDoc={html}
            onLoad={measureFrame}
            style={{ height: `${heightPx}px` }}
            className="block w-full border-0 bg-white"
          />
        </div>

        {/* Bottom mobile actions + zero-scroll badge */}
        <div className="flex items-center justify-between gap-2 border-t border-[#F1F3F4] bg-[#FAFAFA] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-[11px] font-medium text-[#3C4043]">
              <CornerUpLeft className="h-3 w-3" aria-hidden="true" />
              Reply
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#DADCE0] bg-white px-3 py-1 text-[11px] font-medium text-[#3C4043]">
              <CornerUpRight className="h-3 w-3" aria-hidden="true" />
              Forward
            </span>
          </div>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
              fitsOneView
                ? "bg-[#E6F4EA] text-[#137333]"
                : "bg-[#FCE8E6] text-[#C5221F]"
            }`}
          >
            {heightPx}px {fitsOneView ? "OK" : "Scroll"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-[680px] flex-col overflow-hidden rounded-xl border border-[#2C2A27] bg-white text-[#202124] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
      {/* Gmail desktop top chrome */}
      <div className="flex items-center justify-between border-b border-[#F1F3F4] bg-[#F6F8FC] px-4 py-2 text-[#5F6368]">
        <div className="flex items-center gap-4">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <Archive className="h-4 w-4" aria-hidden="true" />
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <Mail className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold ${
              fitsOneView
                ? "bg-[#E6F4EA] text-[#137333]"
                : "bg-[#FCE8E6] text-[#C5221F]"
            }`}
          >
            Desktop · {heightPx}px {fitsOneView ? "· No scroll" : "· Vertical scroll"}
          </span>
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      {/* Subject header */}
      <div className="flex items-center justify-between gap-3 px-6 pt-4 pb-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className="text-[20px] leading-[1.3] font-normal text-[#202124]">
            {subject}
          </h2>
          <span className="rounded bg-[#E8EAED] px-1.5 py-0.5 text-[11px] font-medium text-[#3C4043]">
            Inbox
          </span>
        </div>
      </div>

      {/* Sender metadata */}
      <div className="flex items-start justify-between gap-3 px-6 pb-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
            style={{ backgroundColor: avatarBg }}
          >
            {initial}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-[13px] font-semibold text-[#202124]">
                {fromName}
              </span>
              <span className="truncate font-mono text-[11px] text-[#5F6368]">
                &lt;{fromEmail}&gt;
              </span>
            </div>
            <p className="text-[11.5px] text-[#5F6368]">to {toLabel} ▾</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-[11.5px] text-[#5F6368]">
          <span>{timestamp}</span>
          <Star className="h-4 w-4" aria-hidden="true" />
          <CornerUpLeft className="h-4 w-4" aria-hidden="true" />
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      {/* Real HTML email iframe */}
      <div className="border-t border-[#F1F3F4] bg-white px-4 py-1">
        <iframe
          ref={iframeRef}
          title={`Gmail desktop preview: ${subject}`}
          sandbox="allow-same-origin"
          srcDoc={html}
          onLoad={measureFrame}
          style={{ height: `${heightPx}px` }}
          className="block w-full border-0 bg-white"
        />
      </div>

      {/* Reply / Forward pills */}
      <div className="flex items-center gap-2 border-t border-[#F1F3F4] bg-white px-6 py-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#747775]/45 px-4 py-1.5 text-[12px] font-medium text-[#444746]">
          <CornerUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Reply
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#747775]/45 px-4 py-1.5 text-[12px] font-medium text-[#444746]">
          <CornerUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          Forward
        </span>
      </div>
    </div>
  );
}
