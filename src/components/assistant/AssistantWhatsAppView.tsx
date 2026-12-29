"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { FaWhatsapp } from "react-icons/fa";
import {
  IoChevronBack,
  IoChatbubblesOutline,
  IoTimeOutline,
  IoBriefcaseOutline,
  IoShieldCheckmarkOutline,
  IoOpenOutline,
} from "react-icons/io5";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { SITE_META } from "@/data/portfolio";
import type { AssistantViewProps } from "./types";

export const AssistantWhatsAppView: React.FC<AssistantViewProps> = ({
  onBack,
  onNavigate,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="flex-1 flex flex-col justify-between p-4 sm:p-6 select-none w-full max-w-[440px] mx-auto text-left min-w-0">
      <div className="min-w-0">
        {/* 1. Header with Back Button */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 sm:w-8 sm:h-8 -ml-1.5 rounded-full flex items-center justify-center text-[#a7a194] hover:text-[#ece6d8] hover:bg-[#1a1917] transition-colors cursor-pointer touch-manipulation shrink-0"
              aria-label="Back to main menu"
            >
              <IoChevronBack className="w-5 h-5" />
            </button>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#a7a194] truncate">
              WhatsApp Channel
            </span>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-300">
            <IoTimeOutline className="w-3 h-3" aria-hidden="true" />
            Coming Soon
          </span>
        </div>

        {/* 2. Channel Branding Card */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#1a1917]/90 border border-[#2c2a27] mb-4"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
            <FaWhatsapp className="w-6 h-6" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <h4 className="font-sans text-[15px] sm:text-[16px] font-semibold text-[#ece6d8] tracking-normal leading-snug">
              WhatsApp Intake Soon
            </h4>
            <p className="text-[12px] text-[#b5afa2] leading-snug tracking-normal">
              The verified recruiter WhatsApp channel is currently being configured.
            </p>
          </div>
        </motion.div>

        {/* 3. What to Expect */}
        <div className="space-y-2 mb-4">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#1a1917]/75 border border-[#2c2a27]">
            <IoBriefcaseOutline className="w-4 h-4 text-[#ff4d1f] mt-0.5 shrink-0" />
            <div className="text-xs text-[#a7a194] leading-snug">
              <strong className="font-semibold text-[#ece6d8]">Roles &amp; Projects:</strong>{" "}
              Once live, recruiters and founders will be able to share briefs directly.
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#1a1917]/75 border border-[#2c2a27]">
            <IoShieldCheckmarkOutline className="w-4 h-4 text-emerald-400/80 mt-0.5 shrink-0" />
            <div className="text-xs text-[#a7a194] leading-snug">
              <strong className="font-semibold text-[#ece6d8]">Private &amp; Direct:</strong>{" "}
              Zero third-party spam — messages go directly to Gaurav.
            </div>
          </div>
        </div>
      </div>

      {/* 4. Working Alternative CTAs (No dead wa.me link) */}
      <div className="pt-2 space-y-2.5">
        <button
          type="button"
          onClick={() => onNavigate("chat")}
          className="w-full min-h-[46px] py-3 px-4 rounded-full bg-[#ff4d1f] hover:bg-[#ff5e33] text-[#141414] font-semibold text-xs uppercase tracking-[0.06em] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(255,77,31,0.28)] active:scale-[0.99] transition-all cursor-pointer touch-manipulation"
        >
          <IoChatbubblesOutline className="w-4 h-4" />
          <span>Start Live Chat Instead</span>
        </button>

        <NewTabLink
          href={SITE_META.contactPortalUrl}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-full bg-[#1a1917] hover:bg-[#24221f] border border-[#2c2a27] hover:border-[#ff4d1f]/50 text-[#ece6d8] font-medium text-xs flex items-center justify-center gap-1.5 transition-all touch-manipulation"
        >
          <span>Open Contact Portal</span>
          <IoOpenOutline className="w-3.5 h-3.5 text-[#a7a194]" />
        </NewTabLink>
      </div>
    </div>
  );
};
