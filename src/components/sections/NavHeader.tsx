"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { MOBILE_MENU_LINKS, NAV_LINKS, SITE_META } from "@/data/portfolio";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { isNewTabRequired } from "@/lib/link-policy";

interface TrackedSection {
  id: string;
  label: string;
  navHref?: string;
}

const TRACKED_SECTIONS: TrackedSection[] = [
  { id: "opening", label: "Intro" },
  { id: "projects", label: "Projects", navHref: "#projects" },
  { id: "apps", label: "Apps", navHref: "#apps" },
  { id: "promises", label: "Principles", navHref: "#promises" },
  { id: "catalog", label: "Catalog", navHref: "#promises" },
  { id: "experience", label: "Experience", navHref: "#experience" },
  { id: "process", label: "Process", navHref: "#experience" },
  { id: "engagement", label: "Engagement", navHref: "#engagement" },
  { id: "faq", label: "FAQ", navHref: "#faq" },
  { id: "contact", label: "Contact", navHref: "#contact" },
];

export function NavHeader() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const springProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });
  const activeProgress = prefersReducedMotion ? scrollYProgress : springProgress;

  const [isScrolled, setIsScrolled] = useState(false);
  const [isAutoHidden, setIsAutoHidden] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>("opening");
  const [transitTargetId, setTransitTargetId] = useState<string | null>(null);
  const [showTopHint, setShowTopHint] = useState(false);
  const [isLiveChatOpen, setIsLiveChatOpen] = useState(false);

  const prevYRef = useRef(0);
  const directionAnchorYRef = useRef(0);
  const isInteractingRef = useRef(false);
  const transitTargetIdRef = useRef<string | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const lastPctRef = useRef(-1);
  const hintHideTimerRef = useRef<number | null>(null);
  const lastHintAtRef = useRef(0);

  const resolvedSectionId = transitTargetId ?? activeSectionId;

  const activeSection = useMemo(
    () =>
      TRACKED_SECTIONS.find((section) => section.id === resolvedSectionId) ??
      TRACKED_SECTIONS[0],
    [resolvedSectionId]
  );

  useEffect(() => {
    transitTargetIdRef.current = transitTargetId;
  }, [transitTargetId]);

  useEffect(() => {
    const onTransit = (event: Event) => {
      const custom = event as CustomEvent<{ active: boolean; targetId: string | null }>;
      if (!custom.detail) return;
      if (custom.detail.active && custom.detail.targetId) {
        setTransitTargetId(custom.detail.targetId);
        setIsAutoHidden(false);
      } else {
        setTransitTargetId(null);
      }
    };
    window.addEventListener("gp:nav-transit", onTransit);
    return () => window.removeEventListener("gp:nav-transit", onTransit);
  }, []);

  useEffect(() => {
    const onAssistantState = (event: Event) => {
      const custom = event as CustomEvent<{ isOpen?: boolean }>;
      setIsLiveChatOpen(Boolean(custom.detail?.isOpen));
    };
    window.addEventListener("gp:assistant-state", onAssistantState);
    return () => window.removeEventListener("gp:assistant-state", onAssistantState);
  }, []);

  const triggerTopHint = (durationMs = 2600) => {
    const now = Date.now();
    if (now - lastHintAtRef.current < 4200) return;
    lastHintAtRef.current = now;
    setShowTopHint(true);
    if (hintHideTimerRef.current !== null) {
      window.clearTimeout(hintHideTimerRef.current);
    }
    hintHideTimerRef.current = window.setTimeout(() => {
      hintHideTimerRef.current = null;
      setShowTopHint(false);
    }, durationMs);
  };

  useMotionValueEvent(scrollY, "change", (latest) => {
    const nextScrolled = latest > 24;
    setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));

    const prevY = prevYRef.current;
    prevYRef.current = latest;

    const menuEl = document.getElementById("menu");
    const isMenuOpen = Boolean(menuEl && !menuEl.hidden);
    const nearBottom =
      typeof document !== "undefined" &&
      latest + window.innerHeight >= document.documentElement.scrollHeight - 120;
    const isContactHashActive =
      typeof window !== "undefined" &&
      window.location.hash === "#contact" &&
      latest > 220;

    if (
      latest <= 120 ||
      nearBottom ||
      isMenuOpen ||
      isContactHashActive ||
      isInteractingRef.current ||
      transitTargetIdRef.current !== null
    ) {
      directionAnchorYRef.current = latest;
      setIsAutoHidden(false);
    } else {
      const deltaFromAnchor = latest - directionAnchorYRef.current;
      if (deltaFromAnchor >= 12) {
        directionAnchorYRef.current = latest;
        setIsAutoHidden(true);
      } else if (deltaFromAnchor <= -8) {
        directionAnchorYRef.current = latest;
        setIsAutoHidden(false);
      } else if (
        (latest > prevY && deltaFromAnchor < 0) ||
        (latest < prevY && deltaFromAnchor > 0)
      ) {
        directionAnchorYRef.current = latest;
      }
    }

    if (latest <= 220) {
      if (hintHideTimerRef.current !== null) {
        window.clearTimeout(hintHideTimerRef.current);
        hintHideTimerRef.current = null;
      }
      setShowTopHint(false);
      return;
    }

    const crossedIntoMidPage = prevY <= 260 && latest > 260;
    const scrollingUp = latest < prevY - 14 && latest > 280;
    if (crossedIntoMidPage || scrollingUp) {
      triggerTopHint(2600);
    }
  });

  useEffect(() => {
    if (isScrolled && pctRef.current) {
      pctRef.current.textContent = `${Math.max(0, lastPctRef.current)}%`;
    }
  }, [isScrolled]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isContactLanding = window.location.hash === "#contact";
    if (activeSectionId === "contact" || (isContactLanding && window.scrollY > 220)) {
      if (hintHideTimerRef.current !== null) {
        window.clearTimeout(hintHideTimerRef.current);
        hintHideTimerRef.current = null;
      }
      setIsAutoHidden(false);
      setShowTopHint(true);
    }
  }, [activeSectionId, isScrolled]);

  const isTopHintActive =
    showTopHint || (isScrolled && activeSectionId === "contact");

  useEffect(() => {
    if (!isScrolled) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible" && window.scrollY > 280) {
        triggerTopHint(2600);
      }
    }, 8500);
    return () => {
      window.clearInterval(interval);
    };
  }, [isScrolled]);

  useEffect(() => {
    return () => {
      if (hintHideTimerRef.current !== null) {
        window.clearTimeout(hintHideTimerRef.current);
      }
    };
  }, []);

  useMotionValueEvent(activeProgress, "change", (latest) => {
    const nextPct = Math.max(0, Math.min(100, Math.round(latest * 100)));
    if (nextPct === lastPctRef.current) return;
    lastPctRef.current = nextPct;
    if (pctRef.current) {
      pctRef.current.textContent = `${nextPct}%`;
    }
    if (nextPct >= 99 && document.getElementById("contact")) {
      setActiveSectionId((prev) => (prev === "contact" ? prev : "contact"));
    }
  });

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const visibleRatios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = (entry.target as HTMLElement).id;
          if (!id) return;
          if (entry.isIntersecting) {
            visibleRatios.set(id, entry.boundingClientRect.top);
          } else {
            visibleRatios.delete(id);
          }
        });

        let bestId = "";
        for (const section of TRACKED_SECTIONS) {
          if (visibleRatios.has(section.id)) {
            bestId = section.id;
          }
        }
        if (bestId) {
          setActiveSectionId((prev) => (prev === bestId ? prev : bestId));
        }
      },
      {
        rootMargin: "-30% 0px -60% 0px",
        threshold: 0,
      }
    );

    TRACKED_SECTIONS.forEach((section) => {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  const activeNavHref = activeSection.navHref ?? "";

  const navClasses = [
    isScrolled ? "is-scrolled" : "",
    isAutoHidden && transitTargetId === null ? "is-auto-hidden" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <header
      id="nav"
      data-8b-section="navigation"
      className={navClasses || undefined}
      onPointerEnter={() => {
        isInteractingRef.current = true;
        setIsAutoHidden(false);
      }}
      onPointerLeave={() => {
        isInteractingRef.current = false;
      }}
      onFocusCapture={() => {
        isInteractingRef.current = true;
        setIsAutoHidden(false);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          isInteractingRef.current = false;
        }
      }}
    >
      <nav className="nav__bar" aria-label="Main">
        {/* Layer 1: Smooth translucent warm-sand/vermilion scroll fill */}
        <motion.div
          aria-hidden="true"
          className="nav__fill"
          style={{ scaleX: activeProgress }}
        />

        {/* Layer 2: Crisp 2px #ff4d1f progress rail along the bottom edge */}
        <motion.div
          aria-hidden="true"
          className="nav__rail"
          style={{ scaleX: activeProgress }}
        />

        <a
          className="nav__brand"
          href="#opening"
          aria-label={`${SITE_META.name}, back to the top`}
        >
          <span
            className={isTopHintActive ? "nav__mark is-top-hint" : "nav__mark"}
            aria-hidden="true"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isTopHintActive ? (
                <motion.svg
                  key="top-arrow"
                  viewBox="0 0 20 20"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  <path d="M4 13 10 7l6 6" />
                </motion.svg>
              ) : (
                <motion.img
                  key="brand-logo"
                  src={SITE_META.logo}
                  alt=""
                  width={34}
                  height={34}
                  className="nav__logo"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
            </AnimatePresence>
          </span>
          <span className="nav__brand-slot">
            <AnimatePresence mode="wait" initial={false}>
              {isTopHintActive ? (
                <motion.span
                  key="top-hint"
                  className="nav__top-hint"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -7 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  Back to top
                </motion.span>
              ) : (
                <motion.span
                  key="brand-name"
                  className="nav__name"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -7 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  {SITE_META.name}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </a>

        <ul className="nav__links">
          {NAV_LINKS.map((item) => {
            const opensNewTab = Boolean(item.external) || isNewTabRequired(item.href);
            const isLiveChat = item.href === "#live-chat";
            const isActive = isLiveChat
              ? isLiveChatOpen
              : !opensNewTab && activeNavHref === item.href;
            return (
              <li key={item.href}>
                {opensNewTab ? (
                  <NewTabLink className="nav__link m-link-2" href={item.href}>
                    <span className="nav__link-label">{item.label}</span>
                  </NewTabLink>
                ) : (
                  <a
                    className={[
                      "nav__link",
                      isLiveChat ? "nav__link--live" : "",
                      isActive ? "is-active" : "m-link-2",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    href={item.href}
                    aria-current={isActive && !isLiveChat ? "location" : undefined}
                    aria-expanded={isLiveChat ? isLiveChatOpen : undefined}
                    aria-haspopup={isLiveChat ? "dialog" : undefined}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="nav-active-pill"
                        aria-hidden="true"
                        className="nav__active-pill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 380, damping: 30 }
                        }
                      />
                    ) : null}
                    <span className="nav__link-label">{item.label}</span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>

        <AnimatePresence>
          {isScrolled ? (
            <motion.div
              key="nav-progress-chip"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="nav__progress-chip"
              aria-hidden="true"
            >
              <span className="nav__progress-dot" />
              <span className="nav__progress-section">{activeSection.label}</span>
              <span className="nav__progress-pct" ref={pctRef}>
                0%
              </span>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <a className="m-btn-2 nav__cta" href="#contact">
          <span className="m-btn-2__label">Get in touch</span>
          <span className="m-btn-2__mark" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <path d="M4 12 12 4M5.5 4H12v6.5" />
            </svg>
          </span>
        </a>

        <button
          className="m-icon nav__menu"
          type="button"
          aria-label="Open menu"
          aria-expanded="false"
          aria-controls="menu"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 5h12M2 11h12" />
          </svg>
        </button>
      </nav>

      <div id="menu" data-lenis-prevent hidden>
        <button className="m-icon menu__close" type="button" aria-label="Close menu">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3 3 13" />
          </svg>
        </button>
        <ul className="menu__links">
          {MOBILE_MENU_LINKS.map((item, idx) => {
            const opensNewTab = Boolean(item.external) || isNewTabRequired(item.href);
            const isActive =
              !opensNewTab &&
              (item.href === `#${resolvedSectionId}` ||
                (activeNavHref !== "" && item.href === activeNavHref));
            return (
              <li
                key={item.label}
                style={{ "--menu-idx": idx } as React.CSSProperties}
              >
                {opensNewTab ? (
                  <NewTabLink href={item.href}>{item.label}</NewTabLink>
                ) : (
                  <a
                    href={item.href}
                    className={
                      item.href === "#live-chat"
                        ? isLiveChatOpen
                          ? "is-active"
                          : undefined
                        : isActive
                          ? "is-active"
                          : undefined
                    }
                    aria-current={isActive ? "location" : undefined}
                    aria-expanded={item.href === "#live-chat" ? isLiveChatOpen : undefined}
                    aria-haspopup={item.href === "#live-chat" ? "dialog" : undefined}
                  >
                    {item.label}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
        <button
          className="menu__scroll-hint"
          type="button"
          aria-label="Scroll down menu"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 6l4.5 4.5L12.5 6" />
          </svg>
        </button>
      </div>
    </header>
  );
}
