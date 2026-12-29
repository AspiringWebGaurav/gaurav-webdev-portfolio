"use client";

import React, { useState, useEffect, useRef, useCallback, type PointerEvent } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  useMotionValue,
  useMotionTemplate,
} from "motion/react";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { AssistantHeader } from "./AssistantHeader";
import { AssistantHomeView } from "./AssistantHomeView";
import { AssistantQuestionsView } from "./AssistantQuestionsView";
import { AssistantChatView } from "./AssistantChatView";
import { AssistantWhatsAppView } from "./AssistantWhatsAppView";
import type {
  AssistantWindowProps,
  AssistantView,
  LiveChatAuthState,
} from "./types";

export const AssistantWindow: React.FC<AssistantWindowProps> = ({
  isOpen,
  onClose,
  assistantName = "Gaurav Assistant",
  avatarUrl,
  onExitComplete,
  initialView = "home",
}) => {
  const windowRef = useRef<HTMLDivElement | null>(null);
  const panelRectRef = useRef<DOMRect | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [currentView, setCurrentView] = useState<AssistantView>(initialView);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  // Sync currentView cleanly when dialog opens/closes without effect cascades
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    setCurrentView(initialView || "home");
  }

  // GPU-only pointer-tracking radial spotlight (matches proto SpotlightCard)
  const mouseX = useMotionValue(-260);
  const mouseY = useMotionValue(-260);
  const spotlight = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(255, 77, 31, 0.09), transparent 72%)`;

  const cacheRect = (e: PointerEvent<HTMLDivElement>) => {
    panelRectRef.current = e.currentTarget.getBoundingClientRect();
  };

  const updatePointer = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = panelRectRef.current ?? e.currentTarget.getBoundingClientRect();
    panelRectRef.current = rect;
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const resetPointer = () => {
    panelRectRef.current = null;
    mouseX.set(-260);
    mouseY.set(-260);
  };

  const [chatAuthState, setChatAuthState] = useState<LiveChatAuthState>("CHECKING");
  const [chatSignOutFn, setChatSignOutFn] = useState<(() => void) | undefined>(undefined);

  const handleRegisterSignOut = useCallback((fn: () => void) => {
    setChatSignOutFn(() => fn);
  }, []);

  const handleNavigate = (view: AssistantView) => {
    setSlideDirection(1);
    setCurrentView(view);
  };

  const handleBack = () => {
    setSlideDirection(-1);
    setCurrentView("home");
  };

  // 1. Dispatch assistant-modal-state event on open/close
  useEffect(() => {
    if (typeof window !== "undefined") {
      if (isOpen) {
        document.documentElement.setAttribute("data-assistant-open", "true");
      } else {
        document.documentElement.removeAttribute("data-assistant-open");
      }
      window.dispatchEvent(
        new CustomEvent("assistant-modal-state", { detail: { isOpen } })
      );
    }

    return () => {
      if (typeof window !== "undefined") {
        document.documentElement.removeAttribute("data-assistant-open");
        window.dispatchEvent(
          new CustomEvent("assistant-modal-state", { detail: { isOpen: false } })
        );
      }
    };
  }, [isOpen]);

  // 2. Auto-close if ContactModal opens
  useEffect(() => {
    if (typeof window === "undefined" || !isOpen) return;

    const handleContactModalState = (e: Event) => {
      const customEvent = e as CustomEvent<{ isOpen?: boolean }>;
      if (customEvent.detail?.isOpen) {
        onClose();
      }
    };

    window.addEventListener("contact-modal-state", handleContactModalState);
    return () => window.removeEventListener("contact-modal-state", handleContactModalState);
  }, [isOpen, onClose]);

  // 3. Reversible iOS Safari & Desktop Scroll Lock
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;

    const prevStyles = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
      touchAction: document.body.style.touchAction,
    };
    const scrollY = window.scrollY;

    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";
    document.body.style.touchAction = "none";

    return () => {
      document.body.style.overflow = prevStyles.overflow;
      document.body.style.position = prevStyles.position;
      document.body.style.top = prevStyles.top;
      document.body.style.width = prevStyles.width;
      document.body.style.touchAction = prevStyles.touchAction;
      window.scrollTo({ top: scrollY, behavior: "instant" });
    };
  }, [isOpen]);

  // 4. Focus Entry on Dialog Mount
  useEffect(() => {
    if (!isOpen) return;

    if (windowRef.current) {
      const closeBtn = windowRef.current.querySelector<HTMLElement>(
        'button[aria-label="Close assistant"]'
      );
      const focusable =
        closeBtn || windowRef.current.querySelector<HTMLElement>('button, [tabindex="0"]');
      if (focusable) {
        focusable.focus({ preventScroll: true });
      } else {
        windowRef.current.focus({ preventScroll: true });
      }
    }
  }, [isOpen]);

  // 5. Keyboard accessibility: Escape to close and Ref-Scoped Tab focus trap
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && isOpen && windowRef.current) {
        const focusableElements = windowRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length > 0) {
          const first = focusableElements[0];
          const last = focusableElements[focusableElements.length - 1];

          if (e.shiftKey) {
            if (document.activeElement === first) {
              last.focus();
              e.preventDefault();
            }
          } else {
            if (document.activeElement === last) {
              first.focus();
              e.preventDefault();
            }
          }
        }
      }
    },
    [isOpen, onClose]
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  return (
    <AnimatePresence onExitComplete={onExitComplete}>
      {isOpen && (
        <motion.div
          key="assistant-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: prefersReducedMotion
              ? { duration: 0.12 }
              : { duration: 0.22, ease: "easeInOut" },
          }}
          transition={{ duration: 0.22, ease: "easeInOut" }}
          onClick={onClose}
          className="fixed inset-0 z-[5050] bg-black/65 backdrop-blur-sm cursor-pointer"
          aria-hidden="true"
        />
      )}

      {isOpen && (
        <motion.div
          key="assistant-window-modal"
          ref={windowRef}
          role="dialog"
          aria-modal="true"
          aria-label={assistantName}
          data-lenis-prevent
          tabIndex={-1}
          onPointerEnter={cacheRect}
          onPointerMove={updatePointer}
          onPointerLeave={resetPointer}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 18 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.12 } }
              : {
                  opacity: 0,
                  scale: 0.9,
                  y: 18,
                  transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
                }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.15 }
              : {
                  type: "spring",
                  stiffness: 350,
                  damping: 26,
                  mass: 0.75,
                }
          }
          className="fixed z-[5060] group flex flex-col bg-[#141414]/95 backdrop-blur-xl text-[#ece6d8] overflow-hidden inset-0 w-full h-[100dvh] max-h-[100dvh] rounded-none border-0 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[420px] md:w-[450px] sm:max-w-[calc(100vw-3rem)] sm:h-[580px] md:h-[620px] sm:max-h-[calc(100dvh-4.5rem)] sm:rounded-[22px] sm:border sm:border-[#2c2a27] sm:shadow-[0_24px_64px_rgba(0,0,0,0.65),0_0_0_1px_rgba(236,230,216,0.04)] focus:outline-none"
          style={{
            transformOrigin: "bottom right",
            colorScheme: "dark",
            paddingTop: "env(safe-area-inset-top, 0px)",
            paddingBottom: "env(safe-area-inset-bottom, 0px)",
            paddingLeft: "env(safe-area-inset-left, 0px)",
            paddingRight: "env(safe-area-inset-right, 0px)",
          }}
        >
          {/* GPU-only pointer-tracking radial spotlight */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{ background: spotlight }}
            />
          )}

          <div className="relative z-10 flex flex-col flex-1 min-h-0 overflow-hidden">
            {/* 1. Dynamic Header */}
            <AssistantHeader
              onClose={onClose}
              onBack={handleBack}
              currentView={currentView}
              assistantName={assistantName}
              avatarUrl={avatarUrl}
              authState={chatAuthState}
              onSignOut={chatSignOutFn}
            />

            {/* 2. Scrollable Body: Dynamic Animated Page Views */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 flex flex-col items-center justify-center select-none relative [scrollbar-width:thin] [scrollbar-color:#2c2a27_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#2c2a27] hover:[&::-webkit-scrollbar-thumb]:bg-[#3d3a35]">
              <AnimatePresence mode="wait" custom={slideDirection}>
                <motion.div
                  key={currentView}
                  custom={slideDirection}
                  initial={
                    prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: slideDirection * 24 }
                  }
                  animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                  exit={
                    prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -slideDirection * 24 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.1 }
                      : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="w-full h-full flex-1 flex flex-col items-center justify-center min-w-0"
                >
                  {currentView === "home" && (
                    <AssistantHomeView
                      onNavigate={handleNavigate}
                      onBack={handleBack}
                      assistantName={assistantName}
                      avatarUrl={avatarUrl}
                    />
                  )}
                  {currentView === "questions" && (
                    <AssistantQuestionsView
                      onNavigate={handleNavigate}
                      onBack={handleBack}
                      assistantName={assistantName}
                      avatarUrl={avatarUrl}
                    />
                  )}
                  {currentView === "chat" && (
                    <AssistantChatView
                      onNavigate={handleNavigate}
                      onBack={handleBack}
                      assistantName={assistantName}
                      avatarUrl={avatarUrl}
                      onAuthStateChange={setChatAuthState}
                      onRegisterSignOut={handleRegisterSignOut}
                    />
                  )}
                  {currentView === "whatsapp" && (
                    <AssistantWhatsAppView
                      onNavigate={handleNavigate}
                      onBack={handleBack}
                      assistantName={assistantName}
                      avatarUrl={avatarUrl}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* 3. Fixed Footer: Terms, Privacy & Do's and Don'ts */}
            <footer className="py-2.5 px-3 sm:px-4 bg-[#141414]/90 shrink-0 select-none border-t border-[#2c2a27]">
              <div className="text-[11px] leading-relaxed text-[#a7a194] text-center px-1 max-w-[96%] mx-auto flex items-center justify-center flex-wrap gap-x-2.5 gap-y-0.5">
                <NewTabLink
                  href="/?view=terms"
                  className="text-[#a7a194] hover:text-[#ff4d1f] font-medium transition-colors hover:underline hover:underline-offset-2"
                >
                  Terms of Service
                </NewTabLink>
                <span className="text-[#2c2a27]" aria-hidden="true">
                  &bull;
                </span>
                <NewTabLink
                  href="/?view=privacy"
                  className="text-[#a7a194] hover:text-[#ff4d1f] font-medium transition-colors hover:underline hover:underline-offset-2"
                >
                  Privacy Policy
                </NewTabLink>
                <span className="text-[#2c2a27]" aria-hidden="true">
                  &bull;
                </span>
                <NewTabLink
                  href="/?view=aup"
                  className="text-[#ece6d8] hover:text-[#ff4d1f] font-semibold transition-colors hover:underline hover:underline-offset-2"
                >
                  Do&apos;s &amp; Don&apos;ts
                </NewTabLink>
              </div>
            </footer>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
