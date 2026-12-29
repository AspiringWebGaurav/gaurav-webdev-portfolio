"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { AssistantWindow } from "./AssistantWindow";
import { AssistantTurnstileGate } from "./auth/AssistantTurnstileGate";
import type { AssistantBubbleProps, AssistantPositionMode, AssistantView } from "./types";

const DRAG_THRESHOLD_PX = 10;
const FIXED_TAP_THRESHOLD_PX = 22;
const SCROLL_DELTA_THRESHOLD_PX = 8;
const STORAGE_KEY = "gaurav_assistant_drag_pos";

interface DragCoordinates {
  x: number;
  y: number;
}

interface PointerOrigin {
  pointerId: number;
  clientX: number;
  clientY: number;
  scrollY: number;
  time: number;
}

export const AssistantBubble: React.FC<AssistantBubbleProps> = ({ config }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isWindowMounted, setIsWindowMounted] = useState(false);
  const [isTurnstileGateOpen, setIsTurnstileGateOpen] = useState(false);
  const [initialView, setInitialView] = useState<AssistantView>("home");
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [customPosition, setCustomPosition] = useState<DragCoordinates | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    bubbleX: number;
    bubbleY: number;
  } | null>(null);
  const hasDraggedRef = useRef(false);
  const pointerOriginRef = useRef<PointerOrigin | null>(null);
  const hasMovedPastThresholdRef = useRef(false);
  const wasCanceledRef = useRef(false);
  const lastScrollTimestampRef = useRef(0);
  const isPageScrollingRef = useRef(false);
  const scrollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const isEnabled = config?.isEnabled !== false;
  const effectiveIsOpen = isEnabled && isOpen;
  const assistantName = config?.assistantName || "Gaurav Assistant";
  const avatarUrl =
    config?.avatarUrl && config.avatarUrl.trim() !== "" ? config.avatarUrl.trim() : undefined;
  const positionMode: AssistantPositionMode =
    config?.positionMode === "draggable" ? "draggable" : "fixed";

  // Lazy Turnstile preload on idle or explicit user intent (never blocks initial paint)
  const ensureTurnstileScript = useCallback(() => {
    if (typeof window === "undefined" || window.turnstile) return;
    if (document.getElementById("cf-turnstile-script")) return;
    const script = document.createElement("script");
    script.id = "cf-turnstile-script";
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.dataset.turnstileState = "loading";
    script.onload = () => {
      script.dataset.turnstileState = "loaded";
    };
    script.onerror = () => {
      script.dataset.turnstileState = "error";
    };
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof idleWindow.requestIdleCallback === "function") {
      const id = idleWindow.requestIdleCallback(() => ensureTurnstileScript(), { timeout: 4500 });
      return () => idleWindow.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(() => ensureTurnstileScript(), 4000);
    return () => window.clearTimeout(timer);
  }, [ensureTurnstileScript]);

  // Continuous scroll & wheel listener: tracks active scrolling and maintains 120ms lockout buffer
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onScrollOrWheel = () => {
      lastScrollTimestampRef.current = Date.now();
      isPageScrollingRef.current = true;
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = setTimeout(() => {
        isPageScrollingRef.current = false;
      }, 120);
    };
    window.addEventListener("scroll", onScrollOrWheel, { passive: true });
    window.addEventListener("wheel", onScrollOrWheel, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScrollOrWheel);
      window.removeEventListener("wheel", onScrollOrWheel);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, []);

  const clampPosition = useCallback((x: number, y: number): DragCoordinates => {
    if (typeof window === "undefined") return { x, y };

    const bubbleWidth = triggerButtonRef.current?.offsetWidth || 56;
    const bubbleHeight = triggerButtonRef.current?.offsetHeight || 56;
    const margin = 16;

    const safeLeft = margin;
    const safeRight = Math.max(margin, window.innerWidth - bubbleWidth - margin);
    const safeTop = margin;
    const safeBottom = Math.max(margin, window.innerHeight - bubbleHeight - margin);

    return {
      x: Math.min(Math.max(x, safeLeft), safeRight),
      y: Math.min(Math.max(y, safeTop), safeBottom),
    };
  }, []);

  useEffect(() => {
    if (positionMode !== "draggable" || typeof window === "undefined") return;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = sessionStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as DragCoordinates;
          if (
            typeof parsed.x === "number" &&
            typeof parsed.y === "number" &&
            !isNaN(parsed.x) &&
            !isNaN(parsed.y)
          ) {
            setCustomPosition(clampPosition(parsed.x, parsed.y));
          }
        }
      } catch {
        // Graceful fallback
      }
    });
    return () => {
      cancelled = true;
    };
  }, [positionMode, clampPosition]);

  useEffect(() => {
    if (positionMode !== "draggable" || typeof window === "undefined") return;

    const handleResize = () => {
      setCustomPosition((prev) => {
        if (!prev) return null;
        return clampPosition(prev.x, prev.y);
      });
    };

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("orientationchange", handleResize, { passive: true });

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, [positionMode, clampPosition]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleContactModalState = (e: Event) => {
      const customEvent = e as CustomEvent<{ isOpen?: boolean }>;
      const isContactOpen = !!customEvent.detail?.isOpen;
      setIsContactModalOpen(isContactOpen);
      if (isContactOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener("contact-modal-state", handleContactModalState);
    return () => window.removeEventListener("contact-modal-state", handleContactModalState);
  }, []);

  const isTurnstileSessionValid = useCallback((): boolean => {
    if (typeof window === "undefined") return true;
    try {
      const verifiedAtStr = sessionStorage.getItem("gaurav_assistant_turnstile_verified_at");
      if (!verifiedAtStr) return false;
      const verifiedAt = parseInt(verifiedAtStr, 10);
      if (isNaN(verifiedAt)) return false;
      return Date.now() - verifiedAt < 30 * 60 * 1000;
    } catch {
      return true;
    }
  }, []);

  // Deep-link ?chat=open or #live-chat detection
  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    try {
      sessionStorage.removeItem("gaurav_assistant_window_state");

      const urlParams = new URLSearchParams(window.location.search);
      const chatParam = urlParams.get("chat");
      const isLiveChatHash = window.location.hash === "#live-chat";

      if (chatParam === "open") {
        const cleanUrl = window.location.pathname + window.location.hash;
        window.history.replaceState({}, "", cleanUrl);
        queueMicrotask(() => {
          if (cancelled) return;
          setInitialView("chat");
          setIsWindowMounted(true);
          setIsOpen(true);
        });
      } else if (isLiveChatHash) {
        const cleanUrl = window.location.pathname + window.location.search;
        window.history.replaceState({}, "", cleanUrl);
        queueMicrotask(() => {
          if (cancelled) return;
          ensureTurnstileScript();
          if (isTurnstileSessionValid()) {
            setInitialView("home");
            setIsWindowMounted(true);
            setIsOpen(true);
          } else {
            setIsTurnstileGateOpen(true);
          }
        });
      }
    } catch {
      // Safe fallback
    }
    return () => {
      cancelled = true;
    };
  }, [ensureTurnstileScript, isTurnstileSessionValid]);

  const handleOpen = useCallback(() => {
    ensureTurnstileScript();

    if (isTurnstileGateOpen) {
      setIsTurnstileGateOpen(false);
      return;
    }

    if (isTurnstileSessionValid()) {
      setIsWindowMounted(true);
      setIsOpen(true);
      return;
    }

    setIsTurnstileGateOpen(true);
  }, [ensureTurnstileScript, isTurnstileSessionValid, isTurnstileGateOpen]);

  // Broadcast open/closed state to navbar & menu anchor indicators
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(
      new CustomEvent("gp:assistant-state", {
        detail: { isOpen: effectiveIsOpen || isTurnstileGateOpen },
      })
    );
  }, [effectiveIsOpen, isTurnstileGateOpen]);

  // Listen for explicit menu/footer/hash anchor opens (#live-chat)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const openFromAnchor = (view?: AssistantView) => {
      ensureTurnstileScript();
      if (view) {
        setInitialView(view);
      }
      if (isTurnstileSessionValid()) {
        setIsTurnstileGateOpen(false);
        setIsWindowMounted(true);
        setIsOpen(true);
      } else {
        setIsTurnstileGateOpen(true);
      }
    };

    const onOpenEvent = (event: Event) => {
      const custom = event as CustomEvent<{ view?: AssistantView }>;
      openFromAnchor(custom.detail?.view);
    };

    const onHashChange = () => {
      if (window.location.hash === "#live-chat") {
        const cleanUrl = window.location.pathname + window.location.search;
        window.history.replaceState({}, "", cleanUrl);
        openFromAnchor("home");
      }
    };

    window.addEventListener("gp:open-assistant", onOpenEvent);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      window.removeEventListener("gp:open-assistant", onOpenEvent);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [ensureTurnstileScript, isTurnstileSessionValid]);

  const handleTurnstileVerified = useCallback(() => {
    setIsTurnstileGateOpen((wasGateOpen) => {
      if (wasGateOpen) {
        setIsWindowMounted(true);
        setIsOpen(true);
      }
      return false;
    });
  }, []);

  const handleClose = useCallback(() => {
    setIsDragging(false);
    setIsOpen(false);
  }, []);

  const handleExitComplete = useCallback(() => {
    setIsWindowMounted(false);
    setIsDragging(false);
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      triggerButtonRef.current?.focus({ preventScroll: true });
    }
  }, []);

  // Touch gesture handling
  const handleTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    const touch = e.touches[0];
    if (touch) {
      pointerOriginRef.current = {
        pointerId: 0,
        clientX: touch.clientX,
        clientY: touch.clientY,
        scrollY: typeof window !== "undefined" ? window.scrollY : 0,
        time: Date.now(),
      };
      hasMovedPastThresholdRef.current = false;
      wasCanceledRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLButtonElement>) => {
    if (!pointerOriginRef.current) return;
    const touch = e.touches[0];
    const threshold = positionMode === "draggable" ? DRAG_THRESHOLD_PX : FIXED_TAP_THRESHOLD_PX;
    if (touch) {
      const dx = Math.abs(touch.clientX - pointerOriginRef.current.clientX);
      const dy = Math.abs(touch.clientY - pointerOriginRef.current.clientY);
      if (dx >= threshold || dy >= threshold) {
        hasMovedPastThresholdRef.current = true;
      }
    }
    if (
      typeof window !== "undefined" &&
      Math.abs(window.scrollY - pointerOriginRef.current.scrollY) > SCROLL_DELTA_THRESHOLD_PX
    ) {
      hasMovedPastThresholdRef.current = true;
    }
  };

  const handleTouchEnd = () => {
    if (pointerOriginRef.current && typeof window !== "undefined") {
      if (Math.abs(window.scrollY - pointerOriginRef.current.scrollY) > SCROLL_DELTA_THRESHOLD_PX) {
        hasMovedPastThresholdRef.current = true;
      }
    }
  };

  const handleTouchCancel = () => {
    wasCanceledRef.current = true;
    hasMovedPastThresholdRef.current = true;
    pointerOriginRef.current = null;
  };

  // Pointer Drag & Interaction Controller
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    pointerOriginRef.current = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      scrollY: typeof window !== "undefined" ? window.scrollY : 0,
      time: Date.now(),
    };
    hasMovedPastThresholdRef.current = false;
    wasCanceledRef.current = false;

    if (positionMode !== "draggable") return;

    const btn = triggerButtonRef.current;
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      bubbleX: customPosition ? customPosition.x : rect.left,
      bubbleY: customPosition ? customPosition.y : rect.top,
    };
    hasDraggedRef.current = false;
    setIsDragging(false);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerOriginRef.current) return;

    const dx = e.clientX - pointerOriginRef.current.clientX;
    const dy = e.clientY - pointerOriginRef.current.clientY;
    const distance = Math.hypot(dx, dy);
    const threshold = positionMode === "draggable" ? DRAG_THRESHOLD_PX : FIXED_TAP_THRESHOLD_PX;

    if (distance >= threshold) {
      hasMovedPastThresholdRef.current = true;
    }

    if (
      typeof window !== "undefined" &&
      Math.abs(window.scrollY - pointerOriginRef.current.scrollY) > SCROLL_DELTA_THRESHOLD_PX
    ) {
      hasMovedPastThresholdRef.current = true;
    }

    if (positionMode !== "draggable" || !dragStartRef.current) return;

    if (distance >= DRAG_THRESHOLD_PX) {
      hasDraggedRef.current = true;
      setIsDragging(true);

      const targetX = dragStartRef.current.bubbleX + dx;
      const targetY = dragStartRef.current.bubbleY + dy;
      setCustomPosition(clampPosition(targetX, targetY));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerOriginRef.current && typeof window !== "undefined") {
      const scrollDelta = Math.abs(window.scrollY - pointerOriginRef.current.scrollY);
      if (scrollDelta > SCROLL_DELTA_THRESHOLD_PX) {
        hasMovedPastThresholdRef.current = true;
      }
    }

    if (positionMode !== "draggable") return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    if (hasDraggedRef.current && customPosition) {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(customPosition));
      } catch {}
    }

    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    wasCanceledRef.current = true;
    hasMovedPastThresholdRef.current = true;
    pointerOriginRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    dragStartRef.current = null;
    hasDraggedRef.current = false;
    setIsDragging(false);
  };

  const handleWheel = () => {
    lastScrollTimestampRef.current = Date.now();
    isPageScrollingRef.current = true;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      if (typeof window !== "undefined") {
        window.scrollBy({ top: window.innerHeight * 0.75, behavior: "smooth" });
      }
    }
  };

  // 9-Layer Accidental-Tap / Scroll Defense
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!e.isTrusted) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const timeSinceLastScroll = Date.now() - lastScrollTimestampRef.current;
    if (timeSinceLastScroll < 120) {
      e.preventDefault();
      e.stopPropagation();
      pointerOriginRef.current = null;
      return;
    }

    if (isPageScrollingRef.current) {
      e.preventDefault();
      e.stopPropagation();
      pointerOriginRef.current = null;
      return;
    }

    if (wasCanceledRef.current) {
      e.preventDefault();
      e.stopPropagation();
      wasCanceledRef.current = false;
      pointerOriginRef.current = null;
      return;
    }

    if (hasMovedPastThresholdRef.current || hasDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      hasMovedPastThresholdRef.current = false;
      hasDraggedRef.current = false;
      pointerOriginRef.current = null;
      return;
    }

    if (!pointerOriginRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const { clientX, clientY, scrollY, time } = pointerOriginRef.current;
    pointerOriginRef.current = null;

    const currentScrollY = typeof window !== "undefined" ? window.scrollY : 0;
    if (Math.abs(currentScrollY - scrollY) > SCROLL_DELTA_THRESHOLD_PX) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const distanceMoved = Math.hypot(e.clientX - clientX, e.clientY - clientY);
    const threshold = positionMode === "draggable" ? DRAG_THRESHOLD_PX : FIXED_TAP_THRESHOLD_PX;
    if (distanceMoved >= threshold) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const tapDuration = Date.now() - time;
    if (tapDuration < 5 || tapDuration > 1200) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    handleOpen();
  };

  if (!isEnabled) {
    return null;
  }

  const bubbleStyle: React.CSSProperties =
    positionMode === "draggable" && customPosition
      ? {
          position: "fixed",
          left: `${customPosition.x}px`,
          top: `${customPosition.y}px`,
          bottom: "auto",
          right: "auto",
          touchAction: "none",
        }
      : {
          position: "fixed",
          bottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))",
          right: "calc(1.25rem + env(safe-area-inset-right, 0px))",
          touchAction: "manipulation",
        };

  return (
    <>
      <AnimatePresence mode="wait">
        {!isWindowMounted && !isContactModalOpen && (
          <motion.button
            key="assistant-launcher-btn"
            ref={triggerButtonRef}
            type="button"
            onClick={handleClick}
            onPointerEnter={ensureTurnstileScript}
            onFocus={ensureTurnstileScript}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onWheel={handleWheel}
            onKeyDown={handleKeyDown}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, y: 16 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.1 } }
                : {
                    opacity: 0,
                    scale: 0.75,
                    y: 12,
                    transition: { duration: 0.16, ease: "easeOut" },
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.12 }
                : {
                    type: "spring",
                    stiffness: 360,
                    damping: 24,
                    mass: 0.7,
                  }
            }
            whileHover={prefersReducedMotion ? undefined : { scale: 1.06, y: -2 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
            className={`fixed z-[4900] group flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#ff4d1f] text-[#141414] border before:absolute before:-inset-1 before:rounded-full before:content-[''] sm:before:hidden ${
              isTurnstileGateOpen
                ? "border-[#ece6d8]/80 shadow-[0_12px_36px_rgba(255,77,31,0.5)] ring-2 ring-[#ece6d8]/30"
                : "border-[#ff4d1f] shadow-[0_10px_28px_rgba(255,77,31,0.34)] hover:shadow-[0_14px_38px_rgba(255,77,31,0.5)] hover:bg-[#ff5e33]"
            } transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ece6d8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414] select-none ${
              positionMode === "draggable"
                ? isDragging
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : "cursor-pointer"
            }`}
            style={bubbleStyle}
            aria-label={`Open ${assistantName}`}
            aria-haspopup="dialog"
            aria-expanded={isOpen || isTurnstileGateOpen}
          >
            {/* Drag Grip Indicator (only when draggable) */}
            {positionMode === "draggable" && (
              <span
                className={`absolute -left-3.5 sm:-left-4 top-1/2 -translate-y-1/2 w-4 h-7 sm:w-4.5 sm:h-8 rounded-full bg-[#1a1917] text-[#a7a194] border border-[#2c2a27] shadow-[0_4px_12px_rgba(0,0,0,0.45)] flex items-center justify-center pointer-events-none transition-all duration-200 ${
                  isDragging
                    ? "opacity-100 scale-105 -translate-x-1 border-[#ff4d1f]/60 text-[#ff4d1f]"
                    : "opacity-0 group-hover:opacity-100 group-hover:-translate-x-1"
                }`}
                aria-hidden="true"
              >
                <span className="grid grid-cols-2 gap-0.5 sm:gap-1">
                  <span className="w-0.5 h-0.5 sm:w-1 sm:h-1 rounded-full bg-current" />
                  <span className="w-0.5 h-0.5 sm:w-1 sm:h-1 rounded-full bg-current" />
                  <span className="w-0.5 h-0.5 sm:w-1 sm:h-1 rounded-full bg-current" />
                  <span className="w-0.5 h-0.5 sm:w-1 sm:h-1 rounded-full bg-current" />
                  <span className="w-0.5 h-0.5 sm:w-1 sm:h-1 rounded-full bg-current" />
                  <span className="w-0.5 h-0.5 sm:w-1 sm:h-1 rounded-full bg-current" />
                </span>
              </span>
            )}

            {/* Ambient vermilion glow ring on hover */}
            <span
              className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#ff4d1f]/25 via-transparent to-[#ece6d8]/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
              aria-hidden="true"
            />

            {/* Clean Dot AI–inspired rounded speech-bubble smile mark */}
            <div className="relative z-10 flex items-center justify-center pointer-events-none text-[#ece6d8]">
              <svg
                viewBox="0 0 28 28"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5 sm:w-[22px] sm:h-[22px] transition-transform duration-200 group-hover:scale-105"
                aria-hidden="true"
              >
                <path
                  d="M6.5 8.5A3.5 3.5 0 0 1 10 5h8a3.5 3.5 0 0 1 3.5 3.5v13.2a.7.7 0 0 1-1.12.56L17.4 20H10a3.5 3.5 0 0 1-3.5-3.5v-8Z"
                  fill="currentColor"
                />
                <path
                  d="M10.4 13.8c1.1 1.45 2.35 2.15 3.6 2.15s2.5-.7 3.6-2.15"
                  stroke="#ff4d1f"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Open Assistant Shell */}
      <AssistantWindow
        isOpen={effectiveIsOpen}
        onClose={handleClose}
        assistantName={assistantName}
        avatarUrl={avatarUrl}
        onExitComplete={handleExitComplete}
        initialView={initialView}
      />

      {/* Cloudflare Turnstile Verification Popover */}
      <AssistantTurnstileGate
        isOpen={isTurnstileGateOpen}
        onClose={() => setIsTurnstileGateOpen(false)}
        onVerified={handleTurnstileVerified}
        positionMode={positionMode}
        customPosition={customPosition}
      />
    </>
  );
};
