"use client";

import React from "react";
import { IoClose, IoChatbubbleEllipses, IoChevronBack, IoLogOutOutline } from "react-icons/io5";
import type { AssistantHeaderProps } from "./types";

export const AssistantHeader: React.FC<AssistantHeaderProps> = ({
  onClose,
  onBack,
  currentView = "home",
  assistantName = "Gaurav Assistant",
  authState,
  onSignOut,
}) => {
  const isChildView = currentView !== "home";

  return (
    <header className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-[#2c2a27] bg-[#141414]/90 backdrop-blur-md shrink-0 select-none">
      {/* Left: Identity or Back Navigation */}
      <div className="flex items-center gap-2.5 min-w-0">
        {isChildView && onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] px-3 sm:px-2.5 -ml-1 rounded-full text-xs font-semibold text-[#ece6d8] bg-[#1a1917] hover:bg-[#24221f] border border-[#2c2a27] hover:border-[#ff4d1f]/50 transition-colors cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d1f] shrink-0"
            aria-label="Back to Home"
          >
            <IoChevronBack className="w-4 h-4 text-[#ff4d1f] shrink-0" />
            <span>Back</span>
          </button>
        ) : (
          <div className="relative w-9 h-9 rounded-full bg-[#ff4d1f]/12 border border-[#ff4d1f]/30 flex items-center justify-center text-[#ff4d1f] shrink-0 overflow-hidden shadow-[0_0_20px_rgba(255,77,31,0.12)]">
            <IoChatbubbleEllipses className="w-4 h-4 text-[#ff4d1f]" />
          </div>
        )}

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-sans text-sm sm:text-[15px] font-semibold text-[#ece6d8] leading-snug tracking-normal truncate">
              {currentView === "questions"
                ? "Predefined Questions"
                : currentView === "chat"
                ? "Live Chat with Gaurav"
                : currentView === "whatsapp"
                ? "WhatsApp Channel"
                : assistantName}
            </span>
            {currentView === "chat" && authState === "AUTHENTICATED" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/12 text-emerald-400 border border-emerald-500/30 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Verified
              </span>
            )}
          </div>
          <div className="font-mono text-[10.5px] text-[#a7a194] leading-tight mt-0.5 truncate uppercase tracking-[0.04em]">
            {currentView === "chat" ? (
              <span>Direct Channel &bull; High Priority</span>
            ) : (
              <span>{isChildView ? assistantName : "Portfolio Guide"}</span>
            )}
          </div>
        </div>
      </div>

      {/* Right Controls: Sign Out & Close Modal */}
      <div className="flex items-center gap-1.5 shrink-0">
        {currentView === "chat" && authState === "AUTHENTICATED" && onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[34px] px-2.5 rounded-full text-xs font-medium text-[#a7a194] hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/25 transition-colors cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            title="Sign out of Live Chat session"
            aria-label="Sign out of Live Chat"
          >
            <IoLogOutOutline className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-11 h-11 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#a7a194] hover:text-[#ece6d8] hover:bg-[#1a1917] border border-transparent hover:border-[#2c2a27] transition-colors duration-150 cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d1f] shrink-0"
          aria-label="Close assistant"
        >
          <IoClose className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};
