"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { IoHelpCircleOutline, IoChatbubblesOutline, IoChevronForward } from "react-icons/io5";
import { FaWhatsapp } from "react-icons/fa";
import type { AssistantViewProps } from "./types";

export const AssistantHomeView: React.FC<AssistantViewProps> = ({
  onNavigate,
  assistantName = "Gaurav Personal Assistant",
}) => {
  const prefersReducedMotion = useReducedMotion();

  const beatProps = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12, scale: 0.94 },
          animate: { opacity: 1, y: 0, scale: 1 },
          transition: { duration: 0.3, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-6 py-5 sm:py-8 select-none w-full max-w-[440px] mx-auto min-w-0">
      {/* 1. Header Greeting */}
      <motion.div {...beatProps(0.02)} className="space-y-1.5 mb-6 sm:mb-7 min-w-0 max-w-full">
        <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#ff4d1f]">
          Get help from
        </p>
        <h3 className="font-sans text-[21px] sm:text-[24px] font-semibold text-[#ece6d8] tracking-normal leading-snug break-words">
          {assistantName}
        </h3>
        <p className="text-xs sm:text-[13px] text-[#a7a194] font-normal pt-0.5">
          How can I help you today?
        </p>
      </motion.div>

      {/* 2. Three Primary Navigation Choices */}
      <div className="w-full space-y-2.5 sm:space-y-3 min-w-0">
        {/* Option 1: Live Chat with Gaurav */}
        <motion.button
          {...beatProps(0.08)}
          type="button"
          onClick={() => onNavigate("chat")}
          className="w-full min-h-[68px] group p-3.5 sm:p-4 rounded-2xl bg-[#1a1917]/90 hover:bg-[#1f1d1a] border border-[#2c2a27] hover:border-[#ff4d1f]/60 transition-all duration-200 flex items-center justify-between text-left shadow-[0_6px_24px_rgba(0,0,0,0.3)] hover:shadow-[0_10px_30px_rgba(255,77,31,0.12)] active:scale-[0.99] cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d1f]"
          aria-label="Open Live Chat with Gaurav"
        >
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#ff4d1f]/12 border border-[#ff4d1f]/30 flex items-center justify-center text-[#ff4d1f] group-hover:scale-105 transition-transform shrink-0">
              <IoChatbubblesOutline className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="block text-sm sm:text-[15px] font-semibold text-[#ece6d8] leading-tight truncate">
                  Live Chat with Gaurav
                </span>
                {/* Centered Radar Live Indicator */}
                <span
                  className="relative flex items-center justify-center w-3 h-3 shrink-0 ml-0.5"
                  title="Gaurav is live"
                >
                  <span className="animate-ping absolute inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 ring-1 ring-[#1a1917]" />
                </span>
              </div>
              <span className="block text-[11.5px] sm:text-xs text-[#a7a194] mt-1 font-normal group-hover:text-[#ece6d8]/80 transition-colors leading-snug">
                Direct conversation &mdash; notifies Gaurav live
              </span>
            </div>
          </div>
          <IoChevronForward className="w-5 h-5 text-[#a7a194] group-hover:text-[#ff4d1f] group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
        </motion.button>

        {/* Option 2: Predefined Questions */}
        <motion.button
          {...beatProps(0.14)}
          type="button"
          onClick={() => onNavigate("questions")}
          className="w-full min-h-[68px] group p-3.5 sm:p-4 rounded-2xl bg-[#1a1917]/90 hover:bg-[#1f1d1a] border border-[#2c2a27] hover:border-[#ff4d1f]/50 transition-all duration-200 flex items-center justify-between text-left shadow-[0_6px_24px_rgba(0,0,0,0.3)] active:scale-[0.99] cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d1f]"
          aria-label="Open Predefined Questions"
        >
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#141414] border border-[#2c2a27] flex items-center justify-center text-[#ece6d8] group-hover:scale-105 group-hover:text-[#ff4d1f] group-hover:border-[#ff4d1f]/40 transition-all shrink-0">
              <IoHelpCircleOutline className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm sm:text-[15px] font-semibold text-[#ece6d8] leading-tight truncate">
                Predefined Questions
              </span>
              <span className="block text-[11.5px] sm:text-xs text-[#a7a194] mt-1 font-normal group-hover:text-[#ece6d8]/80 transition-colors leading-snug">
                Common questions answered directly by Gaurav
              </span>
            </div>
          </div>
          <IoChevronForward className="w-5 h-5 text-[#a7a194] group-hover:text-[#ff4d1f] group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
        </motion.button>

        {/* Option 3: Continue on WhatsApp (Coming Soon) */}
        <motion.button
          {...beatProps(0.2)}
          type="button"
          onClick={() => onNavigate("whatsapp")}
          className="w-full min-h-[68px] group p-3.5 sm:p-4 rounded-2xl bg-[#1a1917]/75 hover:bg-[#1f1d1a] border border-[#2c2a27] hover:border-amber-500/40 transition-all duration-200 flex items-center justify-between text-left shadow-[0_6px_24px_rgba(0,0,0,0.3)] active:scale-[0.99] cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          aria-label="WhatsApp channel coming soon"
        >
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400/80 group-hover:scale-105 transition-all shrink-0">
              <FaWhatsapp className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="block text-sm sm:text-[15px] font-semibold text-[#ece6d8] leading-tight truncate">
                  Continue on WhatsApp
                </span>
                <span className="inline-flex shrink-0 items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-amber-300">
                  Soon
                </span>
              </div>
              <span className="block text-[11.5px] sm:text-xs text-[#a7a194] mt-1 font-normal group-hover:text-[#ece6d8]/80 transition-colors leading-snug">
                Official recruiter channel &mdash; launching soon
              </span>
            </div>
          </div>
          <IoChevronForward className="w-5 h-5 text-[#a7a194] group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
        </motion.button>
      </div>
    </div>
  );
};
