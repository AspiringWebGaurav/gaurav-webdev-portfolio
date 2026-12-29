"use client";

import React from "react";
import {
  IoClose,
  IoShieldCheckmarkOutline,
  IoMailOutline,
  IoChatbubblesOutline,
  IoLockClosedOutline,
} from "react-icons/io5";
import { BsLightningChargeFill } from "react-icons/bs";

interface LiveChatLearnMoreModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LiveChatLearnMoreModal: React.FC<LiveChatLearnMoreModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-50 bg-[#141414]/98 backdrop-blur-xl flex flex-col p-4 sm:p-5 overflow-y-auto animate-in fade-in zoom-in-95 duration-200 select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#2c2a27] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#ff4d1f]/12 border border-[#ff4d1f]/30 flex items-center justify-center text-[#ff4d1f] shrink-0">
            <BsLightningChargeFill className="w-4 h-4 text-[#ff4d1f]" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <h3 className="font-sans text-[15px] sm:text-[16px] font-semibold text-[#ece6d8] tracking-normal leading-snug">
              How Live Chat Works
            </h3>
            <p className="text-[12px] text-[#b5afa2] leading-snug tracking-normal truncate">
              Direct personal connection with Gaurav
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[#a7a194] hover:text-[#ece6d8] hover:bg-[#1a1917] transition-colors cursor-pointer touch-manipulation shrink-0"
          aria-label="Close modal"
        >
          <IoClose className="w-4 h-4" />
        </button>
      </div>

      {/* 5-Step Explanatory Cards */}
      <div className="flex-1 py-3.5 space-y-2.5 overflow-y-auto">
        <div className="p-3 rounded-2xl bg-[#1a1917] border border-[#2c2a27] flex items-start gap-3">
          <div className="w-7 h-7 rounded-xl bg-[#ff4d1f]/12 text-[#ff4d1f] flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
            1
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ece6d8]">
              <BsLightningChargeFill className="w-3 h-3 text-[#ff4d1f] shrink-0" />
              <span>Instant High-Priority Delivery</span>
            </div>
            <p className="text-[11.5px] text-[#a7a194] leading-relaxed mt-0.5">
              When you send a message, our system alerts Gaurav directly on his private notification feed with top priority.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[#1a1917] border border-[#2c2a27] flex items-start gap-3">
          <div className="w-7 h-7 rounded-xl bg-[#ff4d1f]/12 text-[#ff4d1f] flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
            2
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ece6d8]">
              <IoShieldCheckmarkOutline className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Secure One-Click Access</span>
            </div>
            <p className="text-[11.5px] text-[#a7a194] leading-relaxed mt-0.5">
              Gaurav receives an authenticated, one-click access link on his personal device to open a private conversation room.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[#1a1917] border border-[#2c2a27] flex items-start gap-3">
          <div className="w-7 h-7 rounded-xl bg-[#ff4d1f]/12 text-[#ff4d1f] flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
            3
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ece6d8]">
              <IoChatbubblesOutline className="w-3.5 h-3.5 text-[#ff4d1f] shrink-0" />
              <span>Real-Time In-Bubble Conversation</span>
            </div>
            <p className="text-[11.5px] text-[#a7a194] leading-relaxed mt-0.5">
              Gaurav&apos;s replies stream directly into this chat bubble with zero delay while you stay on the page.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[#1a1917] border border-[#2c2a27] flex items-start gap-3">
          <div className="w-7 h-7 rounded-xl bg-[#ff4d1f]/12 text-[#ff4d1f] flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
            4
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ece6d8]">
              <IoMailOutline className="w-3.5 h-3.5 text-[#ece6d8] shrink-0" />
              <span>Automatic Email Backup Alerts</span>
            </div>
            <p className="text-[11.5px] text-[#a7a194] leading-relaxed mt-0.5">
              If you close the tab or step away, you&apos;ll receive an email notification with a 1-click button to resume chatting anytime.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[#1a1917] border border-[#2c2a27] flex items-start gap-3">
          <div className="w-7 h-7 rounded-xl bg-[#ff4d1f]/12 text-[#ff4d1f] flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5">
            5
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ece6d8]">
              <IoLockClosedOutline className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>100% Private &amp; Spam-Free</span>
            </div>
            <p className="text-[11.5px] text-[#a7a194] leading-relaxed mt-0.5">
              Your email is strictly used for identity verification and reply notifications. Zero marketing, zero spam, 100% private.
            </p>
          </div>
        </div>
      </div>

      {/* Footer Action */}
      <div className="pt-2 border-t border-[#2c2a27] shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#ff4d1f] hover:bg-[#ff5e33] text-[#141414] text-xs font-bold shadow-[0_8px_24px_rgba(255,77,31,0.2)] transition-all cursor-pointer touch-manipulation text-center"
        >
          Got it &rarr;
        </button>
      </div>
    </div>
  );
};
