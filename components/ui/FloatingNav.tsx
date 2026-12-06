"use client";

import React, { JSX, useState, useEffect, useRef, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useMotionValueEvent,
} from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { getSubdomainUrl } from "@/lib/theme/navigation";
import { writeThemeCookieSync } from "@/lib/theme/cookie";

const SECTIONS = ["about", "projects", "apps", "testimonials", "experience", "approach", "contact"] as const;

export const FloatingNav = ({
  navItems,
  className,
}: {
  navItems: {
    name: string;
    link: string;
    icon?: JSX.Element;
  }[];
  className?: string;
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const { scrollYProgress } = useScroll();
  const { resolvedTheme } = useTheme();

  // set true for the initial state so that nav bar is visible in the hero section
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const isNavigatingRef = useRef(false);
  const navigationTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Listen for Contact and Assistant Modal open/close state to dynamically hide navbar
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleModalState = (e: Event) => {
      const customEvent = e as CustomEvent<{ isOpen?: boolean }>;
      setIsModalOpen(!!customEvent.detail?.isOpen);
    };

    window.addEventListener("contact-modal-state", handleModalState);
    window.addEventListener("assistant-modal-state", handleModalState);

    return () => {
      window.removeEventListener("contact-modal-state", handleModalState);
      window.removeEventListener("assistant-modal-state", handleModalState);
    };
  }, []);

  // =========================================================================
  // 1. Layout-Stabilized Auto-Scroll on Direct Load & Hard Refresh
  // =========================================================================
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname !== "/") return;

    // Prevent browser native scroll restore from fighting dynamic React layout
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const hashSection = window.location.hash.replace(/^#/, "").toLowerCase();
    const pathSection = window.location.pathname.replace(/^\//, "").toLowerCase();
    const currentSection =
      hashSection === "projects-explore" ||
      SECTIONS.includes(hashSection as (typeof SECTIONS)[number])
        ? hashSection
        : SECTIONS.includes(pathSection as (typeof SECTIONS)[number])
        ? pathSection
        : "";

    // Check saved scroll position from sessionStorage if no explicit section
    let savedScrollY = 0;
    try {
      const saved = sessionStorage.getItem("portfolio_scroll_y");
      if (saved) savedScrollY = parseInt(saved, 10) || 0;
    } catch {}

    if (!currentSection && savedScrollY <= 120) {
      return;
    }

    // Lock scroll-spy during initial glide
    isNavigatingRef.current = true;

    // Pre-hydrate target section and preceding sections
    if (currentSection) {
      window.dispatchEvent(
        new CustomEvent("nav-scroll-start", { detail: { link: `/#${currentSection}` } })
      );
    }

    const scrollToTarget = () => {
      if (currentSection) {
        const el = document.getElementById(currentSection);
        if (el) {
          const navOffset = window.innerWidth < 768 ? 60 : 75;
          const targetY = el.getBoundingClientRect().top + window.scrollY - navOffset;
          window.scrollTo({
            top: Math.max(0, targetY),
            behavior: "smooth",
          });
        } else if (currentSection === "contact") {
          window.scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: "smooth",
          });
        }
      } else if (savedScrollY > 120) {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({
          top: Math.min(savedScrollY, maxScroll),
          behavior: "smooth",
        });
      }
    };

    // Staggered multi-frame alignment as heavy dynamic chunks (WebGL / Canvas) hydrate
    const t1 = setTimeout(scrollToTarget, 80);
    const t2 = setTimeout(scrollToTarget, 280);
    const t3 = setTimeout(scrollToTarget, 650);
    const t4 = setTimeout(scrollToTarget, 1100);

    const unlockTimer = setTimeout(() => {
      isNavigatingRef.current = false;
    }, 1400);

    // Dynamic Height Observer: Re-anchor if below-the-fold layout expands during load
    let lastHeight = document.documentElement.scrollHeight;
    let resizeObserver: ResizeObserver | null = null;

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        const newHeight = document.documentElement.scrollHeight;
        if (Math.abs(newHeight - lastHeight) > 50 && isNavigatingRef.current) {
          lastHeight = newHeight;
          scrollToTarget();
        }
      });
      resizeObserver.observe(document.body);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(unlockTimer);
      isNavigatingRef.current = false;
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [pathname]);

  // =========================================================================
  // 2. Universal Dominant-Viewport Scroll-Spy (Mobile + Tablet + Desktop)
  // =========================================================================
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname !== "/") return;

    let ticking = false;

    const handleScroll = () => {
      if (isNavigatingRef.current || ticking || isModalOpen) return;
      ticking = true;

      requestAnimationFrame(() => {
        ticking = false;
        if (isNavigatingRef.current || isModalOpen) return;

        const scrollY = window.scrollY;
        const viewportHeight = window.innerHeight;
        const docHeight = document.documentElement.scrollHeight;

        // Persist scroll position to sessionStorage for refresh restoration
        try {
          sessionStorage.setItem("portfolio_scroll_y", String(scrollY));
        } catch {}

        // 1. Hero fold detection
        if (scrollY < 120) {
          if (window.location.hash !== "" || (window.location.pathname !== "/" && !window.location.pathname.startsWith("/blog"))) {
            window.history.replaceState(null, "", "/");
            try {
              sessionStorage.removeItem("portfolio_active_section");
            } catch {}
          }
          return;
        }

        // 2. Absolute bottom detection (Footer / Contact section view)
        if (viewportHeight + scrollY >= docHeight - 120) {
          if (window.location.hash !== "#contact") {
            window.history.replaceState(null, "", "/#contact");
            try {
              sessionStorage.setItem("portfolio_active_section", "contact");
            } catch {}
          }
          return;
        }

        // 3. Dominant Section Calculation (Mathematical intersection area in viewport)
        let maxVisibleHeight = 0;
        let dominantSection = "";

        for (const id of SECTIONS) {
          const el = document.getElementById(id);
          if (el) {
            const rect = el.getBoundingClientRect();
            const visibleTop = Math.max(0, rect.top);
            const visibleBottom = Math.min(viewportHeight, rect.bottom);
            const visibleHeight = Math.max(0, visibleBottom - visibleTop);

            if (visibleHeight > maxVisibleHeight) {
              maxVisibleHeight = visibleHeight;
              dominantSection = id;
            }
          }
        }

        if (dominantSection) {
          const targetHash = `#${dominantSection}`;
          if (window.location.hash !== targetHash) {
            window.history.replaceState(null, "", `/${targetHash}`);
            try {
              sessionStorage.setItem("portfolio_active_section", dominantSection);
            } catch {}
          }
        }
      });
    };

    const handleSaveScroll = () => {
      try {
        sessionStorage.setItem("portfolio_scroll_y", String(window.scrollY));
      } catch {}
    };

    const onNavStartCustom = () => {
      isNavigatingRef.current = true;
      if (navigationTimerRef.current) clearTimeout(navigationTimerRef.current);
      navigationTimerRef.current = setTimeout(() => {
        isNavigatingRef.current = false;
      }, 1000);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("beforeunload", handleSaveScroll, { passive: true });
    window.addEventListener("pagehide", handleSaveScroll, { passive: true });
    window.addEventListener("nav-scroll-start", onNavStartCustom);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("beforeunload", handleSaveScroll);
      window.removeEventListener("pagehide", handleSaveScroll);
      window.removeEventListener("nav-scroll-start", onNavStartCustom);
      if (navigationTimerRef.current) clearTimeout(navigationTimerRef.current);
    };
  }, [pathname, isModalOpen]);

  // =========================================================================
  // 3. Navbar Visibility & Directional Motion
  // =========================================================================
  useMotionValueEvent(scrollYProgress, "change", (current) => {
    if (typeof current === "number") {
      const prev = scrollYProgress.getPrevious() ?? 0;
      const direction = current - prev;

      if (current < 0.05) {
        setVisible(true);
      } else {
        if (direction < 0) {
          setVisible(true);
        } else {
          setVisible(false);
        }
      }
    }
  });

  // =========================================================================
  // 4. Smooth Nav Click Handler (Touch-Optimized for Mobile)
  // =========================================================================
  const handleNavClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, link: string) => {
      if (
        link.startsWith("http://") ||
        link.startsWith("https://") ||
        link === "/blog" ||
        link.startsWith("/blog")
      ) {
        return;
      }

      const sectionId = link.replace(/^\//, "").replace(/^#/, "");
      const isHomePage = pathname === "/";

      if (isHomePage) {
        e.preventDefault();

        // Lock scroll-spy during animated glide
        isNavigatingRef.current = true;
        if (navigationTimerRef.current) clearTimeout(navigationTimerRef.current);
        navigationTimerRef.current = setTimeout(() => {
          isNavigatingRef.current = false;
        }, 1000);

        window.dispatchEvent(
          new CustomEvent("nav-scroll-start", { detail: { link } })
        );

        if (!sectionId) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          const el = document.getElementById(sectionId);
          if (el) {
            const navOffset = window.innerWidth < 768 ? 60 : 75;
            const targetY = el.getBoundingClientRect().top + window.scrollY - navOffset;
            window.scrollTo({
              top: Math.max(0, targetY),
              behavior: "smooth",
            });
          } else if (sectionId === "contact") {
            window.scrollTo({
              top: document.documentElement.scrollHeight,
              behavior: "smooth",
            });
          }
        }

        const targetUrl = sectionId ? `/#${sectionId}` : "/";
        window.history.replaceState(null, "", targetUrl);
        try {
          if (sectionId) {
            sessionStorage.setItem("portfolio_active_section", sectionId);
          } else {
            sessionStorage.removeItem("portfolio_active_section");
          }
        } catch {}
      } else {
        e.preventDefault();
        const targetUrl = sectionId ? `/#${sectionId}` : "/";
        try {
          if (sectionId) {
            sessionStorage.setItem("portfolio_active_section", sectionId);
          } else {
            sessionStorage.removeItem("portfolio_active_section");
            sessionStorage.removeItem("portfolio_scroll_y");
          }
        } catch {}
        if (typeof window !== "undefined" && window.location.pathname === "/") {
          window.history.replaceState(null, "", targetUrl);
          window.location.reload();
        } else if (typeof window !== "undefined") {
          window.location.assign(targetUrl);
        } else {
          router.push(targetUrl);
        }
      }
    },
    [pathname, router]
  );

  const displayedNavItems =
    pathname === "/projects"
      ? navItems.filter((item) => item.name.trim().toLowerCase() !== "projects")
      : navItems;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{
          opacity: 1,
          y: -100,
        }}
        animate={{
          y: (visible && !isModalOpen) ? 0 : -100,
          opacity: (visible && !isModalOpen) ? 1 : 0,
        }}
        transition={{
          duration: 0.2,
        }}
        className={cn(
          "flex max-w-[96vw] sm:max-w-fit fixed z-[5000] top-4 sm:top-10 inset-x-0 mx-auto px-3 sm:px-6 md:px-10 py-2 sm:py-3 md:py-4 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-white/[0.15] bg-white/85 dark:bg-[rgba(255,255,255,0.025)] shadow-[0_8px_30px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] items-center justify-center space-x-1 sm:space-x-3 md:space-x-4 select-none backdrop-blur-xl",
          "hover:shadow-[0_8px_32px_0_rgba(124,58,237,0.12)] dark:hover:shadow-[0_8px_32px_0_rgba(31,38,135,0.37)] transition-all duration-300",
          className
        )}
        style={{
          backdropFilter: "blur(30px) saturate(150%)",
          WebkitBackdropFilter: "blur(30px) saturate(150%)",
          top: "calc(1rem + env(safe-area-inset-top, 0px))",
        }}
      >
        {displayedNavItems.map((navItem, idx: number) => {
          const isExternal =
            navItem.link.startsWith("http://") || navItem.link.startsWith("https://");
          const targetHref = isExternal
            ? (mounted ? getSubdomainUrl(navItem.link, resolvedTheme) : navItem.link)
            : navItem.link;

          return (
            <Link
              key={`nav-link-${idx}-${navItem.name}`}
              href={targetHref}
              prefetch={false}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              suppressHydrationWarning
              onClick={(e) => {
                if (isExternal) {
                  writeThemeCookieSync(resolvedTheme);
                }
                handleNavClick(e, navItem.link);
              }}
              className={cn(
                "relative items-center flex space-x-1 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white touch-manipulation py-2 px-1.5 sm:px-2.5 min-h-[44px] transition-colors"
              )}
            >
              {navItem.icon && <span className="block sm:hidden">{navItem.icon}</span>}
              <span className="text-[11px] xs:text-xs sm:text-sm !cursor-pointer font-medium whitespace-nowrap">
                {navItem.name}
              </span>
            </Link>
          );
        })}
      </motion.div>
    </AnimatePresence>
  );
};
