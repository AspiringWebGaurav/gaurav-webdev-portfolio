"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  CONSCIOUSNESS_RESTORED_EVENT,
  readCheckpoint,
  resolveRestoreY,
  saveCheckpoint,
} from "@/lib/motion/consciousness-engine";

export function ScrollChoreography() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    let mounted = true;

    // Read same-tab consciousness checkpoint before triggers mount or overwrite scrollY
    const pendingCheckpoint = readCheckpoint();
    let restoreLock = pendingCheckpoint !== null;
    let saveTimer: number | null = null;

    const getTriggerById = (id: string) => ScrollTrigger.getById(id);

    const flushCheckpoint = () => {
      if (!mounted || restoreLock) return;
      if (saveTimer !== null) {
        window.clearTimeout(saveTimer);
        saveTimer = null;
      }
      saveCheckpoint(getTriggerById);
    };

    const scheduleCheckpoint = () => {
      if (!mounted || restoreLock) return;
      if (saveTimer !== null) return;
      saveTimer = window.setTimeout(() => {
        saveTimer = null;
        if (!mounted || restoreLock) return;
        saveCheckpoint(getTriggerById);
      }, 120);
    };

    const nav = document.getElementById("nav");
    const menu = document.getElementById("menu");
    const openButton = nav?.querySelector<HTMLButtonElement>(".nav__menu") ?? null;
    const closeButton = menu?.querySelector<HTMLButtonElement>(".menu__close") ?? null;
    const scrollHintButton = menu?.querySelector<HTMLButtonElement>(".menu__scroll-hint") ?? null;

    const updateMenuScrollHint = () => {
      if (!menu) return;
      if (menu.hidden) {
        menu.dataset.scrollMore = "false";
        return;
      }
      const remaining = menu.scrollHeight - menu.clientHeight - menu.scrollTop;
      menu.dataset.scrollMore = remaining > 12 ? "true" : "false";
    };

    const setMenuOpen = (open: boolean, restoreFocus = true) => {
      if (!menu || !openButton) return;
      menu.hidden = !open;
      menu.dataset.menuOpen = open ? "true" : "false";
      openButton.setAttribute("aria-expanded", String(open));
      if (open) {
        document.body.style.overflow = "hidden";
        document.documentElement.style.overscrollBehavior = "contain";
        lenisRef.current?.stop();
        closeButton?.focus();
        requestAnimationFrame(updateMenuScrollHint);
      } else {
        menu.dataset.scrollMore = "false";
        document.body.style.overflow = "";
        document.documentElement.style.overscrollBehavior = "";
        lenisRef.current?.start();
        if (restoreFocus) openButton.focus();
      }
    };

    const onMenuScroll = () => updateMenuScrollHint();
    const onMenuScrollHintClick = () => {
      if (!menu) return;
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      menu.scrollBy({ top: 180, behavior: prefersReduced ? "auto" : "smooth" });
    };

    const onOpenMenu = () => setMenuOpen(true);
    const onCloseMenu = () => setMenuOpen(false);
    const onMenuClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("a") && menu && !menu.hidden) {
        setMenuOpen(false, false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menu && !menu.hidden) {
        setMenuOpen(false);
      }
    };

    const STATION_LABELS: Record<string, string> = {
      opening: "TOP",
      projects: "PROJECTS",
      apps: "APPS",
      promises: "PRINCIPLES",
      catalog: "CATALOG",
      experience: "EXPERIENCE",
      process: "PROCESS",
      engagement: "ENGAGEMENT",
      faq: "FAQ",
      contact: "CONTACT",
    };

    // Express cruise out, then prolonged asymptotic brake like a train pulling into a station.
    const trainStationEase = (t: number): number => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      const launch = t < 0.16 ? 2 * t * t : 1;
      const brake = 1 - Math.pow(1 - t, 4.15);
      const blend = Math.min(1, Math.max(0, (t - 0.08) / 0.22));
      const smoothBlend = blend * blend * (3 - 2 * blend);
      return launch * (1 - smoothBlend) + brake * smoothBlend;
    };

    // Scale blur & transit pacing cleanly across mobile, tablet, and desktop GPUs.
    const getTransitProfile = (delta: number) => {
      const vw = window.innerWidth;
      const isMobile = vw <= 640;
      const isTablet = vw > 640 && vw <= 1024;
      const isLowPower =
        typeof navigator !== "undefined" &&
        typeof navigator.hardwareConcurrency === "number" &&
        navigator.hardwareConcurrency <= 4;

      const maxBlur = isMobile ? (isLowPower ? 4.5 : 6) : isTablet ? 9 : 12;
      const durationSec = isMobile
        ? Math.min(2.0, Math.max(1.05, delta / 3200))
        : isTablet
          ? Math.min(2.4, Math.max(1.25, delta / 2900))
          : Math.min(2.8, Math.max(1.4, delta / 2600));

      return {
        maxBlur,
        durationSec,
        navGap: isMobile ? 8 : 14,
      };
    };

    const getNavOffset = () => {
      if (!nav) return 0;
      const gap = window.innerWidth <= 640 ? 8 : 14;
      return Math.max(0, nav.getBoundingClientRect().bottom + gap);
    };

    // Dynamic window-clear blur: ramps up to maxBlur on departure, holds across cruise,
    // and clears smoothly to 0px as the train brakes into the station.
    const computeWindowClearBlur = (t: number, maxBlur: number): number => {
      if (t <= 0 || t >= 0.96) return 0;
      if (t < 0.14) {
        const u = t / 0.14;
        return maxBlur * (u * u * (3 - 2 * u));
      }
      if (t <= 0.44) return maxBlur;
      const u = (t - 0.44) / (0.96 - 0.44);
      return maxBlur * Math.pow(1 - u, 1.85);
    };

    let navTimer: number | null = null;
    let navRevealTimer: number | null = null;
    let arrivedTimer: number | null = null;
    let settledSectionEl: HTMLElement | null = null;
    let settleClassTimer: number | null = null;
    let activeRafId: number | null = null;
    let isProgrammaticScroll = false;
    let programmaticAllowImmediateInterrupt = false;
    let programmaticStartAt = 0;

    const emitAscendProgress = (
      active: boolean,
      progress: number,
      options?: {
        mode?: "ascend" | "transit";
        label?: string;
        phase?: "cruising" | "arrived";
        blurPx?: number;
      }
    ) => {
      window.dispatchEvent(
        new CustomEvent("gp:ascend-progress", {
          detail: {
            active,
            progress,
            mode: options?.mode ?? "ascend",
            label: options?.label ?? "TOP",
            phase: options?.phase ?? "cruising",
            blurPx: options?.blurPx ?? 0,
          },
        })
      );
    };

    const emitNavTransit = (active: boolean, targetId: string | null) => {
      window.dispatchEvent(
        new CustomEvent("gp:nav-transit", { detail: { active, targetId } })
      );
    };

    const clearStationSettle = () => {
      if (settleClassTimer !== null) {
        window.clearTimeout(settleClassTimer);
        settleClassTimer = null;
      }
      if (settledSectionEl) {
        settledSectionEl.classList.remove("is-station-arrived");
        settledSectionEl = null;
      }
    };

    const setFooterAscending = (active: boolean) => {
      const pill = document.querySelector<HTMLElement>("a.footer__top");
      const label = pill?.querySelector<HTMLElement>(".footer__top-label");
      pill?.classList.toggle("is-ascending", active);
      if (label) label.textContent = active ? "Ascending..." : "Back to top";
    };

    const cancelProgrammaticScroll = () => {
      if (navTimer !== null) {
        window.clearTimeout(navTimer);
        navTimer = null;
      }
      if (navRevealTimer !== null) {
        window.clearTimeout(navRevealTimer);
        navRevealTimer = null;
      }
      if (arrivedTimer !== null) {
        window.clearTimeout(arrivedTimer);
        arrivedTimer = null;
      }
      if (activeRafId !== null) {
        cancelAnimationFrame(activeRafId);
        activeRafId = null;
      }
      clearStationSettle();
      if (isProgrammaticScroll) {
        isProgrammaticScroll = false;
        programmaticAllowImmediateInterrupt = false;
        nav?.classList.remove("is-hidden");
        lenisRef.current?.scrollTo(window.scrollY, { immediate: true, force: true });
        lenisRef.current?.start();
      }
      setFooterAscending(false);
      emitNavTransit(false, null);
      emitAscendProgress(false, 0, { blurPx: 0 });
    };

    const onWheelInterrupt = (event: WheelEvent) => {
      if (!isProgrammaticScroll) return;
      if (!programmaticAllowImmediateInterrupt && performance.now() - programmaticStartAt < 250) return;
      if (Math.abs(event.deltaY) < 12 && Math.abs(event.deltaX) < 12) return;
      cancelProgrammaticScroll();
    };

    const onTouchInterrupt = () => {
      if (!isProgrammaticScroll) return;
      if (!programmaticAllowImmediateInterrupt && performance.now() - programmaticStartAt < 250) return;
      cancelProgrammaticScroll();
    };

    const runProgrammaticScroll = ({
      targetEl,
      targetTop,
      durationSec,
      showAscendUi,
      mode = "ascend",
      label = "TOP",
      hideNav = true,
      easing,
    }: {
      targetEl: HTMLElement | null;
      targetTop: number;
      durationSec: number;
      showAscendUi: boolean;
      mode?: "ascend" | "transit";
      label?: string;
      hideNav?: boolean;
      easing: (t: number) => number;
    }) => {
      cancelProgrammaticScroll();

      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const navOffset = getNavOffset();
      const { maxBlur } = getTransitProfile(0);

      if (prefersReduced) {
        const y = targetEl
          ? Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - navOffset)
          : targetTop;
        window.scrollTo({ top: y, behavior: "instant" });
        if (!targetEl) {
          nav?.classList.remove("is-hidden");
        }
        return;
      }

      isProgrammaticScroll = true;
      programmaticAllowImmediateInterrupt = !showAscendUi;
      programmaticStartAt = performance.now();
      if (showAscendUi) {
        if (hideNav) {
          nav?.classList.add("is-hidden");
        } else {
          nav?.classList.remove("is-hidden");
        }
        if (mode === "ascend") {
          setFooterAscending(true);
        } else {
          const transitId =
            targetEl?.id ||
            targetEl?.closest<HTMLElement>("section[id]")?.id ||
            null;
          if (transitId) {
            emitNavTransit(true, transitId);
          }
        }
        emitAscendProgress(true, 0, { mode, label, phase: "cruising", blurPx: 0 });
      }

      lenisRef.current?.stop();

      const getTargetY = () => {
        if (!targetEl) return targetTop;
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        return Math.min(
          maxScroll,
          Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - navOffset)
        );
      };

      const finish = () => {
        if (!mounted) return;
        if (navTimer !== null) {
          window.clearTimeout(navTimer);
          navTimer = null;
        }
        if (activeRafId !== null) {
          cancelAnimationFrame(activeRafId);
          activeRafId = null;
        }
        isProgrammaticScroll = false;
        programmaticAllowImmediateInterrupt = false;
        if (mode === "ascend") {
          setFooterAscending(false);
        }

        const anchorToTarget = () => {
          ScrollTrigger.update();
          const settledY = getTargetY();
          window.scrollTo({ top: settledY, behavior: "instant" });
          lenisRef.current?.scrollTo(settledY, { immediate: true, force: true });
          ScrollTrigger.update();
        };

        anchorToTarget();
        lenisRef.current?.start();

        // One extra post-paint alignment pass in case content-visibility or ScrollTrigger shifted heights.
        requestAnimationFrame(() => {
          if (!mounted || isProgrammaticScroll) return;
          const drift = targetEl
            ? Math.abs(targetEl.getBoundingClientRect().top - navOffset)
            : Math.abs(window.scrollY - targetTop);
          if (drift > 4) {
            anchorToTarget();
          }
        });

        if (showAscendUi && mode === "transit" && targetEl) {
          // Brief station-arrival settle + ARRIVED pill hold
          clearStationSettle();
          settledSectionEl = targetEl;
          targetEl.classList.add("is-station-arrived");
          settleClassTimer = window.setTimeout(() => {
            settleClassTimer = null;
            clearStationSettle();
          }, 520);

          emitAscendProgress(true, 100, { mode, label, phase: "arrived", blurPx: 0 });
          arrivedTimer = window.setTimeout(() => {
            arrivedTimer = null;
            if (!mounted || isProgrammaticScroll) return;
            emitAscendProgress(false, 0, { mode, label, phase: "cruising", blurPx: 0 });
            emitNavTransit(false, null);
          }, 900);
        } else {
          emitAscendProgress(false, 0, { mode, label, phase: "cruising", blurPx: 0 });
          emitNavTransit(false, null);
        }

        if (!targetEl) {
          if (showAscendUi && hideNav) {
            navRevealTimer = window.setTimeout(() => {
              navRevealTimer = null;
              if (!mounted || isProgrammaticScroll) return;
              nav?.classList.remove("is-hidden");
            }, 260);
          } else {
            nav?.classList.remove("is-hidden");
          }
        }
      };

      const startY = window.scrollY;
      const initialDestinationY = getTargetY();
      const delta = Math.abs(startY - initialDestinationY);
      if (delta < 2) {
        finish();
        return;
      }

      const durationMs = durationSec * 1000;
      let startTime: number | null = null;
      let lastEmittedPct = -1;
      let lastEmittedBlur = -1;
      const step = (now: number) => {
        if (!isProgrammaticScroll || !mounted) return;
        if (startTime === null) startTime = now;
        const progress = Math.min(1, (now - startTime) / durationMs);
        const eased = easing(progress);
        const liveDestinationY = getTargetY();
        const nextY = startY + (liveDestinationY - startY) * eased;
        window.scrollTo({ top: nextY, behavior: "instant" });
        ScrollTrigger.update();
        if (showAscendUi) {
          const pct = Math.round(progress * 100);
          const blurPx = computeWindowClearBlur(progress, maxBlur);
          const blurStep = Math.round(blurPx * 2) / 2;
          if (pct !== lastEmittedPct || blurStep !== lastEmittedBlur) {
            lastEmittedPct = pct;
            lastEmittedBlur = blurStep;
            emitAscendProgress(true, pct, {
              mode,
              label,
              phase: "cruising",
              blurPx: blurStep,
            });
          }
        }
        if (progress < 1) {
          activeRafId = requestAnimationFrame(step);
        } else {
          finish();
        }
      };
      activeRafId = requestAnimationFrame(step);
      navTimer = window.setTimeout(finish, Math.round(durationMs) + 250);
    };

    const onAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const backToTopTrigger = target?.closest<HTMLElement>(
        "a.footer__top, a.footer__mark--link, #nav a.nav__brand"
      );
      if (backToTopTrigger) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        if (isProgrammaticScroll) return;
        const delta = window.scrollY;
        if (delta < 2) return;
        const durationSec = Math.min(2.6, Math.max(1.15, delta / 3400));
        runProgrammaticScroll({
          targetEl: null,
          targetTop: 0,
          durationSec,
          showAscendUi: delta > 120,
          mode: "ascend",
          label: "TOP",
          hideNav: true,
          easing: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
        });
        return;
      }

      const liveChatAnchor = target?.closest<HTMLAnchorElement>('a[href="#live-chat"]');
      if (liveChatAnchor) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        if (menu && !menu.hidden) {
          setMenuOpen(false, false);
        }
        window.dispatchEvent(
          new CustomEvent("gp:open-assistant", { detail: { view: "home" } })
        );
        return;
      }

      const navAnchor = target?.closest<HTMLAnchorElement>('#nav a[href^="#"], #menu a[href^="#"]');
      if (!navAnchor) return;
      const hash = navAnchor.getAttribute("href");
      if (!hash || hash.length < 2) return;
      const targetId = hash.slice(1);
      const rawEl = document.getElementById(targetId);
      if (!rawEl) return;
      const targetEl =
        targetId === "contact"
          ? rawEl.querySelector<HTMLElement>(".contact__body") ?? rawEl
          : rawEl;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (menu && !menu.hidden) {
        setMenuOpen(false, false);
      }

      const navOffset = getNavOffset();
      const targetY = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - navOffset);
      const delta = Math.abs(window.scrollY - targetY);
      const { durationSec } = getTransitProfile(delta);
      const label =
        STATION_LABELS[targetId] ??
        (navAnchor.textContent?.trim().toUpperCase() || targetId.toUpperCase());

      runProgrammaticScroll({
        targetEl,
        targetTop: 0,
        durationSec,
        showAscendUi: delta > 80,
        mode: "transit",
        label,
        hideNav: false,
        easing: trainStationEase,
      });
    };

    window.addEventListener("wheel", onWheelInterrupt, { passive: true });
    window.addEventListener("touchstart", onTouchInterrupt, { passive: true });
    openButton?.addEventListener("click", onOpenMenu);
    closeButton?.addEventListener("click", onCloseMenu);
    menu?.addEventListener("click", onMenuClick);
    menu?.addEventListener("scroll", onMenuScroll, { passive: true });
    scrollHintButton?.addEventListener("click", onMenuScrollHintClick);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onAnchorClick, true);

    const safeScrollTriggerRefresh = () => {
      if (!mounted) return;
      if ((ScrollTrigger as { isRefreshing?: boolean }).isRefreshing) return;
      ScrollTrigger.sort();
      ScrollTrigger.refresh(true);
    };

    let lastWindowWidth = window.innerWidth;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      updateMenuScrollHint();
      const nextWidth = window.innerWidth;
      if (nextWidth === lastWindowWidth) return;
      lastWindowWidth = nextWidth;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(safeScrollTriggerRefresh, 300);
    };
    window.addEventListener("resize", onResize);

    const mm = gsap.matchMedia();
    const revealedRises = new Set<HTMLElement>();

    const ctx = gsap.context(() => {
      // Frame-rate-independent Lenis smooth scroll on desktop; native momentum scroll on touch
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const lenis = new Lenis({
          duration: 0.95,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          syncTouch: false,
          anchors: false,
        });
        lenisRef.current = lenis;
        const tick = (time: number) => lenis.raf(time * 1000);
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        return () => {
          gsap.ticker.remove(tick);
          gsap.ticker.lagSmoothing(500, 33);
          lenis.destroy();
          lenisRef.current = null;
        };
      });

      // Shared primitives: shift headings, rise reveals, marquee
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const undoMarquees: Array<() => void> = [];

        const vw = window.innerWidth;
        const shiftPx = vw <= 760 ? 16 : vw <= 1080 ? 24 : 48;

        document.querySelectorAll<HTMLElement>("[data-8b-section]").forEach((section) => {
          const shifts = section.querySelectorAll<HTMLElement>('[data-8b-motion~="shift"]');
          shifts.forEach((element, index) => {
            const lines = element.querySelectorAll<HTMLElement>(".line");
            if (!lines.length) return;
            const tl = gsap.timeline();
            lines.forEach((line, lineIdx) => {
              const startX = lineIdx % 2 ? shiftPx : -shiftPx;
              tl.fromTo(
                line,
                { x: startX },
                { x: 0, ease: "power2.out", duration: 1 },
                0
              );
            });
            ScrollTrigger.create({
              id: `effect:shift:${section.id}:${index}`,
              trigger: element,
              start: "top 96%",
              end: "top 50%",
              scrub: true,
              animation: tl,
            });
          });

          const rises = section.querySelectorAll<HTMLElement>('[data-8b-motion~="rise"]');
          rises.forEach((element, index) => {
            if (revealedRises.has(element)) return;
            const tl = gsap.timeline({ paused: true }).fromTo(
              element,
              { clipPath: "inset(100% 0% 0% 0%)", y: 28 },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                y: 0,
                duration: 0.9,
                ease: "power3.out",
                clearProps: "clipPath",
              }
            );
            const playOnce = () => {
              if (revealedRises.has(element)) return;
              revealedRises.add(element);
              tl.play();
            };
            ScrollTrigger.create({
              id: `effect:rise:${section.id}:${index}`,
              trigger: element,
              start: "top 92%",
              onEnter: playOnce,
              onEnterBack: playOnce,
              onLeave: playOnce,
            });
          });

          const loops = section.querySelectorAll<HTMLElement>('[data-8b-motion~="marquee"]');
          loops.forEach((track, index) => {
            const firstOriginal = track.querySelector<HTMLElement>(".voices__card:not(.voices__card--dup)");
            const firstDup = track.querySelector<HTMLElement>(".voices__card--dup");
            if (!firstOriginal || !firstDup) return;

            track.classList.add("is-looping");
            const distance = firstDup.offsetLeft - firstOriginal.offsetLeft;
            if (distance <= 0) {
              track.classList.remove("is-looping");
              return;
            }

            const tween = gsap.fromTo(
              track,
              { x: 0 },
              { x: -distance, duration: distance / 55, ease: "none", repeat: -1, paused: true }
            );

            let visible = false;
            let held = false;
            const sync = () => (visible && !held ? tween.play() : tween.pause());

            ScrollTrigger.create({
              id: `effect:marquee:${section.id}:${index}`,
              trigger: track,
              start: "top bottom",
              end: "bottom top",
              onToggle: (self) => {
                visible = self.isActive;
                sync();
              },
            });

            const hold = () => {
              held = true;
              sync();
            };
            const release = () => {
              held = false;
              sync();
            };
            const onPointerMove = (event: PointerEvent) => {
              if (event.pointerType === "mouse" && (event.movementX || event.movementY)) hold();
            };
            const onPointerDown = (event: PointerEvent) => {
              if (event.pointerType !== "mouse") hold();
            };
            const onFocusOut = () =>
              requestAnimationFrame(() => {
                held = track.matches(":hover") || track.contains(document.activeElement);
                sync();
              });

            track.addEventListener("pointermove", onPointerMove);
            track.addEventListener("pointerdown", onPointerDown);
            track.addEventListener("pointerup", release);
            track.addEventListener("pointercancel", release);
            track.addEventListener("pointerleave", release);
            track.addEventListener("focusin", hold);
            track.addEventListener("focusout", onFocusOut);

            undoMarquees.push(() => {
              track.removeEventListener("pointermove", onPointerMove);
              track.removeEventListener("pointerdown", onPointerDown);
              track.removeEventListener("pointerup", release);
              track.removeEventListener("pointercancel", release);
              track.removeEventListener("pointerleave", release);
              track.removeEventListener("focusin", hold);
              track.removeEventListener("focusout", onFocusOut);
              tween.kill();
              track.classList.remove("is-looping");
            });
          });
        });

        return () => {
          undoMarquees.forEach((fn) => fn());
        };
      });

      // Scene: Featured Systems (#projects)
      mm.add(
        {
          wide: "(prefers-reduced-motion: no-preference) and (min-width: 1081px)",
          narrow: "(prefers-reduced-motion: no-preference) and (max-width: 1080px)",
        },
        (context) => {
          const section = document.getElementById("projects");
          const deck = section?.querySelector<HTMLElement>(".projects__deck");
          if (!section || !deck) return;
          const cards = [...deck.querySelectorAll<HTMLElement>(".projects__card")];
          if (!cards.length) return;

          if (context.conditions?.wide) {
            const turns = [-7, 5, -3, 8];
            const deal = gsap.timeline({
              defaults: { ease: "power2.inOut", duration: 1 },
              scrollTrigger: {
                id: "projects",
                trigger: deck,
                start: "center center",
                end: "+=120%",
                pin: true,
                scrub: true,
                invalidateOnRefresh: true,
              },
            });
            cards.forEach((card, index) => {
              gsap.set(card, { zIndex: cards.length - index });
              deal.fromTo(
                card,
                {
                  x: () => deck.offsetWidth / 2 - (card.offsetLeft + card.offsetWidth / 2),
                  y: () => 26 + index * 6,
                  rotation: turns[index % turns.length],
                  scale: 0.9,
                },
                { x: 0, y: 0, rotation: 0, scale: 1 },
                0.15 + index * 0.62
              );
            });
            deal.to({}, { duration: 0.3 });
          } else {
            cards.forEach((card, index) => {
              const side = index % 2 ? 1 : -1;
              gsap.fromTo(
                card,
                { xPercent: side * 38, y: 20, rotation: side * 6, scale: 0.94, autoAlpha: 0.85 },
                {
                  xPercent: 0,
                  y: 0,
                  rotation: 0,
                  scale: 1,
                  autoAlpha: 1,
                  ease: "power2.out",
                  scrollTrigger: {
                    id: `projects:card-${index}`,
                    trigger: card,
                    start: "top 98%",
                    end: "top 58%",
                    scrub: true,
                  },
                }
              );
            });
          }
        }
      );

      // Scene: Apps Track (#apps)
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const section = document.getElementById("apps");
        const stage = section?.querySelector<HTMLElement>(".apps__stage");
        const rail = section?.querySelector<HTMLElement>(".apps__rail");
        if (!section || !stage || !rail) return;

        const bigs = [...section.querySelectorAll<HTMLElement>(".apps__big")];
        section.classList.add("is-tracking");

        const distance = () => Math.max(0, rail.scrollWidth - stage.clientWidth);
        const items = bigs
          .map((big) => {
            const card = big.closest<HTMLElement>(".apps__item");
            if (!card) return null;
            return { big, card, set: gsap.quickSetter(big, "x", "px") };
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

        let cachedHalf = stage.clientWidth / 2;
        let cachedTravelled = distance();
        let cachedMetrics: Array<{
          set: ReturnType<typeof gsap.quickSetter>;
          start: number;
          rest: number;
          width: number;
        }> = [];

        const measure = () => {
          const left = stage.getBoundingClientRect().left;
          const shift = Number(gsap.getProperty(rail, "x")) || 0;
          cachedHalf = stage.clientWidth / 2;
          cachedTravelled = distance();
          cachedMetrics = items.map(({ card, set }) => {
            const box = card.getBoundingClientRect();
            const centre = box.left - left + box.width / 2;
            const start = centre - shift;
            const rest = gsap.utils.clamp(start - cachedTravelled, start, cachedHalf);
            return { set, start, rest, width: box.width };
          });
        };

        const lag = () => {
          const shift = Number(gsap.getProperty(rail, "x")) || 0;
          const half = cachedHalf || 1;
          for (let i = 0; i < cachedMetrics.length; i++) {
            const { set, start, rest, width } = cachedMetrics[i];
            const centre = start + shift;
            set(gsap.utils.clamp(-1.6, 1.6, (centre - rest) / half) * -width * 0.32);
          }
        };

        measure();

        const travel = gsap.timeline({
          defaults: { ease: "none", duration: 1 },
          onUpdate: lag,
          scrollTrigger: {
            id: "apps",
            trigger: stage,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: true,
            invalidateOnRefresh: true,
            onRefresh: () => {
              measure();
              lag();
            },
          },
        });

        travel.fromTo(rail, { x: 0 }, { x: () => -distance() }, 0);
        lag();

        return () => {
          bigs.forEach((big) => big.style.removeProperty("transform"));
        };
      });

      // Scene: Promises (#promises)
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const section = document.getElementById("promises");
        if (!section) return;
        section.querySelectorAll<HTMLElement>(".promises__item").forEach((item, index) => {
          const band = item.querySelector<HTMLElement>(".promises__band");
          if (!band) return;
          gsap
            .timeline({
              scrollTrigger: {
                id: `promises:${index}`,
                trigger: band,
                start: "top 80%",
                end: "bottom 22%",
                scrub: true,
              },
            })
            .fromTo(item, { "--promises-p": -100 }, { "--promises-p": 0, ease: "power2.out", duration: 1 })
            .to(item, { "--promises-p": 0, duration: 0.7 })
            .to(item, { "--promises-p": 100, ease: "power2.in", duration: 1 })
            .set(item, { "--promises-p": -100 });
        });
      });

      // Scene: Experience (#experience)
      mm.add(
        {
          wide: "(prefers-reduced-motion: no-preference) and (min-width: 761px)",
          narrow: "(prefers-reduced-motion: no-preference) and (max-width: 760px)",
        },
        (context) => {
          const section = document.getElementById("experience");
          if (!section) return;
          section.querySelectorAll<HTMLElement>(".experience__row").forEach((row, index) => {
            const name = row.querySelector<HTMLElement>(".experience__name");
            const first = row.querySelector<HTMLElement>(".experience__first");
            const last = row.querySelector<HTMLElement>(".experience__last");
            const photo = row.querySelector<HTMLElement>(".experience__photo");
            if (!name || !first || !last || !photo) return;

            const timeline = gsap.timeline({
              defaults: { ease: "power2.out", duration: 1 },
              scrollTrigger: {
                id: `experience:${index}`,
                trigger: row,
                start: "top 92%",
                end: "top 36%",
                scrub: true,
                invalidateOnRefresh: true,
              },
            });

            if (context.conditions?.wide) {
              timeline
                .fromTo(
                  first,
                  { x: () => name.offsetWidth / 2 - (first.offsetLeft + first.offsetWidth) - 8 },
                  { x: 0 },
                  0
                )
                .fromTo(last, { x: () => name.offsetWidth / 2 - last.offsetLeft + 8 }, { x: 0 }, 0)
                .fromTo(
                  photo,
                  { clipPath: "inset(0% 50% 0% 50% round 18px)" },
                  { clipPath: "inset(0% 0% 0% 0% round 18px)" },
                  0.12
                );
            } else {
              timeline
                .fromTo(first, { xPercent: -40 }, { xPercent: 0 }, 0)
                .fromTo(last, { xPercent: 40 }, { xPercent: 0 }, 0)
                .fromTo(
                  photo,
                  { clipPath: "inset(50% 0% 50% 0% round 12px)" },
                  { clipPath: "inset(0% 0% 0% 0% round 12px)" },
                  0.12
                );
            }
          });
        }
      );

      // Scene: Process (#process)
      mm.add(
        {
          wide: "(prefers-reduced-motion: no-preference) and (min-width: 1081px)",
          narrow: "(prefers-reduced-motion: no-preference) and (max-width: 1080px)",
        },
        (context) => {
          const section = document.getElementById("process");
          const list = section?.querySelector<HTMLElement>(".process__steps");
          if (!section || !list) return;
          const steps = [...list.querySelectorAll<HTMLElement>(".process__step")];
          if (!steps.length) return;

          if (context.conditions?.wide) {
            const timeline = gsap.timeline({
              scrollTrigger: {
                id: "process",
                trigger: list,
                start: "center center",
                end: "+=230%",
                pin: true,
                scrub: true,
                invalidateOnRefresh: true,
              },
            });

            steps.forEach((step, index) => {
              const number = step.querySelector<HTMLElement>(".process__num");
              const words = step.querySelectorAll<HTMLElement>(".process__title, .process__text");
              if (!number) return;
              const at = index * 1.15;
              timeline
                .fromTo(
                  number,
                  { autoAlpha: index ? 0 : 1 },
                  { autoAlpha: 1, duration: 0.2, ease: "none" },
                  at
                )
                .fromTo(
                  number,
                  {
                    x: () => list.offsetWidth / 2 - (step.offsetLeft + number.offsetLeft + number.offsetWidth / 2),
                    y: () => list.offsetHeight / 2 - (step.offsetTop + number.offsetTop + number.offsetHeight / 2),
                    scale: 3,
                  },
                  { x: 0, y: 0, scale: 1, duration: 0.8, ease: "power3.inOut" },
                  at + 0.2
                );
              words.forEach((word, order) => {
                timeline.fromTo(
                  word,
                  { autoAlpha: 0, y: 26 },
                  { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" },
                  at + 0.8 + order * 0.08
                );
              });
            });
            timeline.to({}, { duration: 0.4 });
          } else {
            steps.forEach((step, index) => {
              const number = step.querySelector<HTMLElement>(".process__num");
              const words = step.querySelectorAll<HTMLElement>(".process__title, .process__text");
              if (!number) return;
              const stepTl = gsap.timeline({
                scrollTrigger: {
                  id: `process:step-${index}`,
                  trigger: step,
                  start: "top 94%",
                  end: "top 50%",
                  scrub: true,
                },
              });
              stepTl.fromTo(
                number,
                { scale: 1.9, xPercent: 28, transformOrigin: "0% 50%" },
                { scale: 1, xPercent: 0, duration: 0.7, ease: "power2.out" },
                0
              );
              words.forEach((word, order) => {
                stepTl.fromTo(
                  word,
                  { autoAlpha: 0, y: 22 },
                  { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out" },
                  0.25 + order * 0.1
                );
              });
            });
          }
        }
      );

      // Scene: Engagement (#engagement)
      mm.add(
        {
          wide: "(prefers-reduced-motion: no-preference) and (min-width: 761px)",
          narrow: "(prefers-reduced-motion: no-preference) and (max-width: 760px)",
        },
        (context) => {
          const section = document.getElementById("engagement");
          const stage = section?.querySelector<HTMLElement>(".engagement__stage");
          const field = section?.querySelector<HTMLElement>(".engagement__field--2");
          if (!section || !stage || !field) return;

          const timeline = gsap.timeline({
            defaults: { ease: "none", duration: 1 },
            scrollTrigger: {
              id: "engagement",
              trigger: stage,
              start: "top 92%",
              end: "center 52%",
              scrub: true,
              invalidateOnRefresh: true,
            },
          });

          if (context.conditions?.wide) {
            const col1 = section.querySelector<HTMLElement>(".engagement__col--1");
            const col3 = section.querySelector<HTMLElement>(".engagement__col--3");
            timeline.fromTo(
              field,
              {
                scaleX: () => stage.offsetWidth / field.offsetWidth,
                x: () => stage.offsetWidth / 2 - (field.offsetLeft + field.offsetWidth / 2),
              },
              { scaleX: 1, x: 0 },
              0
            );
            if (col1) timeline.fromTo(col1, { xPercent: -100 }, { xPercent: 0 }, 0);
            if (col3) timeline.fromTo(col3, { xPercent: 100 }, { xPercent: 0 }, 0);
          } else {
            const col1 = section.querySelector<HTMLElement>(".engagement__col--1");
            const col3 = section.querySelector<HTMLElement>(".engagement__col--3");
            timeline.fromTo(
              field,
              {
                scaleY: () => stage.offsetHeight / field.offsetHeight,
                y: () => stage.offsetHeight / 2 - (field.offsetTop + field.offsetHeight / 2),
              },
              { scaleY: 1, y: 0 },
              0
            );
            if (col1) timeline.fromTo(col1, { y: -18, autoAlpha: 0.75 }, { y: 0, autoAlpha: 1 }, 0.1);
            if (col3) timeline.fromTo(col3, { y: 18, autoAlpha: 0.75 }, { y: 0, autoAlpha: 1 }, 0.1);
          }
        }
      );

      // Scene: Contact drifting poster rows (#contact)
      mm.add(
        "(prefers-reduced-motion: no-preference)",
        () => {
          const section = document.getElementById("contact");
          const block = section?.querySelector<HTMLElement>(".contact__rows");
          if (!section || !block) return;

          const rows = [...block.querySelectorAll<HTMLElement>(".contact__row")];
          if (!rows.length) return;

          section.classList.add("is-drifting");

          const lead = () => {
            rows.forEach((row) => {
              row.style.setProperty("--contact-lead", "0px");
              const mainText = row.querySelector<HTMLElement>(".contact__text:not([aria-hidden])");
              if (mainText) {
                row.style.setProperty("--contact-lead", `${-(mainText.offsetLeft - row.offsetLeft)}px`);
              }
            });
          };

          lead();

          const drift = gsap.timeline({
            defaults: { ease: "none", duration: 1 },
            scrollTrigger: {
              id: "contact",
              trigger: block,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
              invalidateOnRefresh: true,
              onRefreshInit: lead,
            },
          });

          rows.forEach((row, index) => {
            const side = index % 2 ? -1 : 1;
            drift.fromTo(
              row,
              { x: () => -side * window.innerWidth * 0.16 },
              { x: () => side * window.innerWidth * 0.16 },
              0
            );
          });

          return () => {
            rows.forEach((row) => row.style.removeProperty("--contact-lead"));
            section.classList.remove("is-drifting");
          };
        }
      );

      // Scene: Systems Catalog bidirectional scroll up/down row choreography (#catalog)
      mm.add(
        "(prefers-reduced-motion: no-preference)",
        () => {
          const catalogSection = document.getElementById("catalog");
          const catalogRows = catalogSection
            ? [...catalogSection.querySelectorAll<HTMLElement>("tbody tr")]
            : [];
          if (!catalogRows.length) return;

          const rowTweens = catalogRows
            .filter((row) => row.isConnected)
            .map((row) => {
              const tween = gsap.fromTo(
                row,
                { opacity: 0.28, y: 26, scale: 0.97 },
                {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  ease: "none",
                  paused: true,
                }
              );

              const scrubTrigger = ScrollTrigger.create({
                trigger: row,
                start: "top 95%",
                end: "top 70%",
                scrub: 0.45,
                animation: tween,
              });

              const focusTrigger = ScrollTrigger.create({
                trigger: row,
                start: "top 68%",
                end: "bottom 32%",
                toggleClass: { targets: row, className: "is-inview" },
              });

              return { tween, scrubTrigger, focusTrigger };
            });

          return () => {
            rowTweens.forEach(({ tween, scrubTrigger, focusTrigger }) => {
              scrubTrigger.kill();
              tween.kill();
              focusTrigger.kill();
              gsap.set(tween.targets(), { clearProps: "opacity,transform" });
            });
          };
        }
      );
    });

    if (document.fonts?.ready) {
      document.fonts.ready.then(safeScrollTriggerRefresh);
    }

    const onVisibilitySave = () => {
      if (document.visibilityState === "hidden") {
        flushCheckpoint();
      }
    };

    window.addEventListener("scroll", scheduleCheckpoint, { passive: true });
    window.addEventListener("pagehide", flushCheckpoint);
    window.addEventListener("beforeunload", flushCheckpoint);
    window.addEventListener("offline", flushCheckpoint);
    document.addEventListener("visibilitychange", onVisibilitySave);

    // Multi-pass restore keeping restoreLock = true until user input OR post-load settle.
    // Never calls flushCheckpoint() inside runRestore().
    let restoreSafetyTimer: number | null = null;
    let restoreDisconnectTimer: number | null = null;
    let restoreBodyObserver: ResizeObserver | null = null;
    let restoreUserReleaseCleanup: (() => void) | null = null;
    let restoreLoadListenerCleanup: (() => void) | null = null;

    if (pendingCheckpoint) {
      let initialEventDispatched = false;
      let loadSettled = document.readyState === "complete";

      const snapToCheckpoint = () => {
        if (!mounted || !restoreLock) return;
        const targetY = resolveRestoreY(pendingCheckpoint, getTriggerById);
        lenisRef.current?.resize();
        if (Math.abs(window.scrollY - targetY) > 1) {
          window.scrollTo({ top: targetY, behavior: "instant" });
          lenisRef.current?.scrollTo(targetY, { immediate: true, force: true });
        }
        ScrollTrigger.update();
        return targetY;
      };

      const releaseRestoreLock = () => {
        if (!restoreLock) return;
        restoreLock = false;
        if (restoreSafetyTimer !== null) {
          window.clearTimeout(restoreSafetyTimer);
          restoreSafetyTimer = null;
        }
        if (restoreDisconnectTimer !== null) {
          window.clearTimeout(restoreDisconnectTimer);
          restoreDisconnectTimer = null;
        }
        if (restoreBodyObserver) {
          restoreBodyObserver.disconnect();
          restoreBodyObserver = null;
        }
        if (restoreUserReleaseCleanup) {
          restoreUserReleaseCleanup();
          restoreUserReleaseCleanup = null;
        }
        if (restoreLoadListenerCleanup) {
          restoreLoadListenerCleanup();
          restoreLoadListenerCleanup = null;
        }
      };

      const schedulePostLoadDisconnect = () => {
        if (!mounted || !restoreLock) return;
        if (restoreDisconnectTimer !== null) {
          window.clearTimeout(restoreDisconnectTimer);
        }
        restoreDisconnectTimer = window.setTimeout(() => {
          restoreDisconnectTimer = null;
          releaseRestoreLock();
        }, 1500);
      };

      const runRestorePass = (refreshTriggers = true) => {
        if (!mounted || !restoreLock) return;
        if (restoreSafetyTimer !== null) {
          window.clearTimeout(restoreSafetyTimer);
          restoreSafetyTimer = null;
        }
        if (refreshTriggers) {
          safeScrollTriggerRefresh();
        }
        const targetY = snapToCheckpoint() ?? resolveRestoreY(pendingCheckpoint, getTriggerById);

        requestAnimationFrame(() => {
          if (!mounted) return;
          if (restoreLock) {
            snapToCheckpoint();
          }
          if (!initialEventDispatched) {
            initialEventDispatched = true;
            window.dispatchEvent(
              new CustomEvent(CONSCIOUSNESS_RESTORED_EVENT, {
                detail: { targetY, sectionId: pendingCheckpoint.sectionId },
              })
            );
          }
          if (loadSettled) {
            schedulePostLoadDisconnect();
          }
        });
      };

      // Release immediately on first real user scroll input
      const onUserScrollIntent = () => releaseRestoreLock();
      const onUserScrollKey = (event: KeyboardEvent) => {
        if (
          event.key === "ArrowDown" ||
          event.key === "ArrowUp" ||
          event.key === "PageDown" ||
          event.key === "PageUp" ||
          event.key === "Home" ||
          event.key === "End" ||
          event.key === " "
        ) {
          releaseRestoreLock();
        }
      };
      window.addEventListener("wheel", onUserScrollIntent, { passive: true, once: true });
      window.addEventListener("touchstart", onUserScrollIntent, { passive: true, once: true });
      window.addEventListener("keydown", onUserScrollKey, { passive: true });
      restoreUserReleaseCleanup = () => {
        window.removeEventListener("wheel", onUserScrollIntent);
        window.removeEventListener("touchstart", onUserScrollIntent);
        window.removeEventListener("keydown", onUserScrollKey);
      };

      // Re-anchor immediately whenever ScrollTrigger finishes calculating pin-spacer heights
      const onTriggerRefresh = () => {
        if (!mounted || !restoreLock) return;
        snapToCheckpoint();
      };
      ScrollTrigger.addEventListener("refresh", onTriggerRefresh);

      // Short ResizeObserver on document.body + maxScroll check to catch late height shifts
      if (typeof ResizeObserver !== "undefined" && document.body) {
        let lastMaxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        restoreBodyObserver = new ResizeObserver(() => {
          if (!mounted || !restoreLock) return;
          const nextMaxScroll = Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight
          );
          if (Math.abs(nextMaxScroll - lastMaxScroll) > 4) {
            lastMaxScroll = nextMaxScroll;
            safeScrollTriggerRefresh();
            snapToCheckpoint();
          }
        });
        restoreBodyObserver.observe(document.body);
      }

      // Pass 1: fonts.ready (or 250ms offline-safe fallback)
      restoreSafetyTimer = window.setTimeout(() => runRestorePass(true), 250);
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          requestAnimationFrame(() => runRestorePass(true));
        });
      } else {
        requestAnimationFrame(() => runRestorePass(true));
      }

      // Pass 2: window.load + ScrollTrigger.refresh(), then disconnect observer 1.5s later
      if (loadSettled) {
        schedulePostLoadDisconnect();
      } else {
        const onWindowLoadRestore = () => {
          loadSettled = true;
          runRestorePass(true);
          schedulePostLoadDisconnect();
        };
        window.addEventListener("load", onWindowLoadRestore, { once: true });
        restoreLoadListenerCleanup = () => {
          window.removeEventListener("load", onWindowLoadRestore);
        };
      }

    const prevCleanup = restoreLoadListenerCleanup;
      restoreLoadListenerCleanup = () => {
        ScrollTrigger.removeEventListener("refresh", onTriggerRefresh);
        if (prevCleanup) prevCleanup();
      };
    }

    // Settle direct deep-link URL hashes (e.g. https://gauravpatil.site/#contact)
    // after GSAP ScrollTrigger injects pin-spacer heights (prevents landing mid-pin
    // inside the Process/Approach section when opened from emails or external links).
    let hashLock = false;
    let hashSafetyTimer: number | null = null;
    let hashDisconnectTimer: number | null = null;
    let hashBodyObserver: ResizeObserver | null = null;
    let hashUserReleaseCleanup: (() => void) | null = null;
    let hashLoadCleanup: (() => void) | null = null;
    let hashRefreshCleanup: (() => void) | null = null;

    const resolveHashTargetEl = (rawHash: string): HTMLElement | null => {
      const targetId = rawHash.replace(/^#/, "").trim();
      if (!targetId || targetId === "live-chat") return null;
      const rawEl = document.getElementById(targetId);
      if (!rawEl) return null;
      return targetId === "contact"
        ? rawEl.querySelector<HTMLElement>(".contact__body") ?? rawEl
        : rawEl;
    };

    const releaseHashLock = () => {
      if (!hashLock) return;
      hashLock = false;
      if (hashSafetyTimer !== null) {
        window.clearTimeout(hashSafetyTimer);
        hashSafetyTimer = null;
      }
      if (hashDisconnectTimer !== null) {
        window.clearTimeout(hashDisconnectTimer);
        hashDisconnectTimer = null;
      }
      if (hashBodyObserver) {
        hashBodyObserver.disconnect();
        hashBodyObserver = null;
      }
      if (hashUserReleaseCleanup) {
        hashUserReleaseCleanup();
        hashUserReleaseCleanup = null;
      }
      if (hashLoadCleanup) {
        hashLoadCleanup();
        hashLoadCleanup = null;
      }
      if (hashRefreshCleanup) {
        hashRefreshCleanup();
        hashRefreshCleanup = null;
      }
    };

    const snapToHash = (rawHash: string) => {
      if (!mounted || isProgrammaticScroll) return;
      const targetEl = resolveHashTargetEl(rawHash);
      if (!targetEl) return;
      const navOffset = getNavOffset();
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const targetY = Math.min(
        maxScroll,
        Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - navOffset)
      );
      lenisRef.current?.resize();
      if (Math.abs(window.scrollY - targetY) > 2) {
        window.scrollTo({ top: targetY, behavior: "instant" });
        lenisRef.current?.scrollTo(targetY, { immediate: true, force: true });
      }
      ScrollTrigger.update();
    };

    const startHashSettle = (rawHash: string) => {
      if (!resolveHashTargetEl(rawHash)) return;
      releaseHashLock();
      hashLock = true;
      let loadSettled = document.readyState === "complete";

      const scheduleHashDisconnect = () => {
        if (!mounted || !hashLock) return;
        if (hashDisconnectTimer !== null) {
          window.clearTimeout(hashDisconnectTimer);
        }
        hashDisconnectTimer = window.setTimeout(() => {
          hashDisconnectTimer = null;
          releaseHashLock();
        }, 1500);
      };

      const runHashPass = (refreshTriggers: boolean) => {
        if (!mounted || !hashLock) return;
        if (hashSafetyTimer !== null) {
          window.clearTimeout(hashSafetyTimer);
          hashSafetyTimer = null;
        }
        if (refreshTriggers) {
          safeScrollTriggerRefresh();
        }
        snapToHash(rawHash);
        requestAnimationFrame(() => {
          if (!mounted || !hashLock) return;
          snapToHash(rawHash);
          if (loadSettled) {
            scheduleHashDisconnect();
          }
        });
      };

      const onHashUserIntent = () => releaseHashLock();
      const onHashUserKey = (event: KeyboardEvent) => {
        if (
          event.key === "ArrowDown" ||
          event.key === "ArrowUp" ||
          event.key === "PageDown" ||
          event.key === "PageUp" ||
          event.key === "Home" ||
          event.key === "End" ||
          event.key === " "
        ) {
          releaseHashLock();
        }
      };
      window.addEventListener("wheel", onHashUserIntent, { passive: true, once: true });
      window.addEventListener("touchstart", onHashUserIntent, { passive: true, once: true });
      window.addEventListener("keydown", onHashUserKey, { passive: true });
      hashUserReleaseCleanup = () => {
        window.removeEventListener("wheel", onHashUserIntent);
        window.removeEventListener("touchstart", onHashUserIntent);
        window.removeEventListener("keydown", onHashUserKey);
      };

      const onHashTriggerRefresh = () => {
        if (!mounted || !hashLock) return;
        snapToHash(rawHash);
      };
      ScrollTrigger.addEventListener("refresh", onHashTriggerRefresh);
      hashRefreshCleanup = () => {
        ScrollTrigger.removeEventListener("refresh", onHashTriggerRefresh);
      };

      if (typeof ResizeObserver !== "undefined" && document.body) {
        let lastMaxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        hashBodyObserver = new ResizeObserver(() => {
          if (!mounted || !hashLock) return;
          const nextMaxScroll = Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight
          );
          if (Math.abs(nextMaxScroll - lastMaxScroll) > 4) {
            lastMaxScroll = nextMaxScroll;
            safeScrollTriggerRefresh();
            snapToHash(rawHash);
          }
        });
        hashBodyObserver.observe(document.body);
      }

      // Immediate initial pass + fonts/load re-alignment
      runHashPass(true);
      hashSafetyTimer = window.setTimeout(() => runHashPass(true), 250);
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          requestAnimationFrame(() => runHashPass(true));
        });
      }

      if (loadSettled) {
        scheduleHashDisconnect();
      } else {
        const onWindowLoadHash = () => {
          loadSettled = true;
          runHashPass(true);
          scheduleHashDisconnect();
        };
        window.addEventListener("load", onWindowLoadHash, { once: true });
        hashLoadCleanup = () => {
          window.removeEventListener("load", onWindowLoadHash);
        };
      }
    };

    const onHashChange = () => {
      if (!mounted) return;
      if (window.location.hash) {
        startHashSettle(window.location.hash);
      }
    };
    window.addEventListener("hashchange", onHashChange);

    if (!pendingCheckpoint && window.location.hash) {
      startHashSettle(window.location.hash);
    }

    return () => {
      mounted = false;
      releaseHashLock();
      window.removeEventListener("hashchange", onHashChange);
      if (saveTimer !== null) window.clearTimeout(saveTimer);
      if (restoreSafetyTimer !== null) window.clearTimeout(restoreSafetyTimer);
      if (restoreDisconnectTimer !== null) window.clearTimeout(restoreDisconnectTimer);
      if (restoreBodyObserver) restoreBodyObserver.disconnect();
      if (restoreUserReleaseCleanup) restoreUserReleaseCleanup();
      if (restoreLoadListenerCleanup) restoreLoadListenerCleanup();
      document.body.style.overflow = "";
      document.documentElement.style.overscrollBehavior = "";
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("scroll", scheduleCheckpoint);
      window.removeEventListener("pagehide", flushCheckpoint);
      window.removeEventListener("beforeunload", flushCheckpoint);
      window.removeEventListener("offline", flushCheckpoint);
      document.removeEventListener("visibilitychange", onVisibilitySave);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", onWheelInterrupt);
      window.removeEventListener("touchstart", onTouchInterrupt);
      openButton?.removeEventListener("click", onOpenMenu);
      closeButton?.removeEventListener("click", onCloseMenu);
      menu?.removeEventListener("click", onMenuClick);
      menu?.removeEventListener("scroll", onMenuScroll);
      scrollHintButton?.removeEventListener("click", onMenuScrollHintClick);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onAnchorClick, true);
      cancelProgrammaticScroll();
      mm.revert();
      ctx.revert();
    };
  }, []);

  return null;
}
