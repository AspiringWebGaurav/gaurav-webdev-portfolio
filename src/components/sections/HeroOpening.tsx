"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { HERO_OPENING } from "@/data/portfolio";
import { BeamsBackground } from "@/components/ui/beams-background";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export function HeroOpening() {
  const sectionRef = useRef<HTMLElement>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [loaderRevealed, setLoaderRevealed] = useState(false);
  const [heroImgStatus, setHeroImgStatus] = useState<"loading" | "loaded" | "error">("loading");
  const [heroRetry, setHeroRetry] = useState(0);

  useEffect(() => {
    const img = heroImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const raf = window.requestAnimationFrame(() => setHeroImgStatus("loaded"));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [heroRetry]);

  useEffect(() => {
    if (prefersReducedMotion) {
      return;
    }

    const reveal = () => setLoaderRevealed(true);

    // If the loader already moved past "loading" (or is bypassed), reveal immediately
    const existingLoader = document.querySelector("[data-portfolio-loader]");
    if (!existingLoader || existingLoader.getAttribute("data-portfolio-loader") !== "loading") {
      const raf = window.requestAnimationFrame(reveal);
      return () => window.cancelAnimationFrame(raf);
    }

    window.addEventListener("gp:loader-reveal", reveal, { once: true });
    const safetyTimer = window.setTimeout(reveal, 10500);

    return () => {
      window.removeEventListener("gp:loader-reveal", reveal);
      window.clearTimeout(safetyTimer);
    };
  }, [prefersReducedMotion]);

  const shouldRevealHero = Boolean(prefersReducedMotion) || loaderRevealed;

  const statementWords = useMemo(
    () => HERO_OPENING.statement.split(" "),
    []
  );

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  // Bidirectional scroll parallax & fade on outer containers
  const statementY = useTransform(smoothProgress, [0, 0.48], [0, -72]);
  const statementOpacity = useTransform(smoothProgress, [0, 0.44], [1, 0]);

  const actionsY = useTransform(smoothProgress, [0, 0.38], [0, -90]);
  const actionsOpacity = useTransform(smoothProgress, [0, 0.32], [1, 0]);

  // Keep the showcase frame full-size and crisp; animate only inner image parallax
  const huddleImgScale = useTransform(smoothProgress, [0, 1], [1, 1.04]);
  const huddleImgY = useTransform(smoothProgress, [0, 1], [0, -24]);

  // Aceternity pointer-tracking radial spotlight on the showcase frame (cached rect for 1000Hz mice)
  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const huddleRectRef = useRef<DOMRect | null>(null);
  const spotlightBackground = useMotionTemplate`radial-gradient(520px circle at ${mouseX}px ${mouseY}px, rgba(255, 77, 31, 0.14), transparent 72%)`;

  const cacheHuddleRect = (el: HTMLElement) => {
    huddleRectRef.current = el.getBoundingClientRect();
  };

  const handleHuddlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = huddleRectRef.current ?? event.currentTarget.getBoundingClientRect();
    huddleRectRef.current = rect;
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  };

  const handleHuddlePointerLeave = () => {
    huddleRectRef.current = null;
    mouseX.set(-999);
    mouseY.set(-999);
  };

  return (
    <section
      ref={sectionRef}
      id="opening"
      data-8b-section="opening"
      aria-labelledby="opening-title"
      className="relative overflow-x-clip"
    >
      <BeamsBackground
        intensity="subtle"
        palette="brand"
        edgeFade="bottom"
        className="z-0"
      />
      <div className="opening__second relative z-[1]">
        <motion.h1
          className="m-text-5 opening__statement"
          id="opening-title"
          style={
            prefersReducedMotion
              ? undefined
              : { y: statementY, opacity: statementOpacity }
          }
        >
          {statementWords.map((word, index) => (
            <span key={`${word}-${index}`}>
              <motion.span
                className="opening__word"
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, y: 18 }
                }
                animate={
                  shouldRevealHero
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 18 }
                }
                transition={{
                  duration: 0.48,
                  delay: 0.04 + index * 0.02,
                  ease: EASE_OUT_EXPO,
                }}
              >
                {word}
              </motion.span>
              {index < statementWords.length - 1 ? " " : ""}
            </span>
          ))}
        </motion.h1>

        <motion.div
          className="opening__actions"
          style={
            prefersReducedMotion
              ? undefined
              : { y: actionsY, opacity: actionsOpacity }
          }
        >
          <motion.div
            className="opening__actions-inner"
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, y: 16 }
            }
            animate={
              shouldRevealHero
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 16 }
            }
            transition={{ duration: 0.6, delay: 0.42, ease: EASE_OUT_EXPO }}
          >
            <a className="m-btn" href={HERO_OPENING.primaryCta.href}>
              <span className="m-btn__label">{HERO_OPENING.primaryCta.label}</span>
              <span className="m-btn__mark" aria-hidden="true">
                <svg viewBox="0 0 16 16">
                  <path d="M4 12 12 4M5.5 4H12v6.5" />
                </svg>
              </span>
            </a>
            <a className="m-link" href={HERO_OPENING.secondaryCta.href}>
              {HERO_OPENING.secondaryCta.label}
            </a>
          </motion.div>
        </motion.div>

        <figure className="opening__huddle">
          <ContainerScroll
            className="opening__huddle-scroll"
            cardClassName="opening__huddle-frame"
            innerClassName="opening__huddle-inner"
            cardProps={{
              onPointerEnter: (event) => cacheHuddleRect(event.currentTarget),
              onPointerMove: handleHuddlePointerMove,
              onPointerDown: (event) => {
                cacheHuddleRect(event.currentTarget);
                handleHuddlePointerMove(event);
              },
              onPointerUp: handleHuddlePointerLeave,
              onPointerCancel: handleHuddlePointerLeave,
              onPointerLeave: handleHuddlePointerLeave,
            }}
          >
            <motion.div
              className="opening__huddle-media"
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, y: 20, scale: 0.985 }
              }
              animate={
                shouldRevealHero
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 20, scale: 0.985 }
              }
              transition={{ duration: 0.72, delay: 0.28, ease: EASE_OUT_EXPO }}
            >
              <motion.span
                className="opening__huddle-spotlight"
                aria-hidden="true"
                style={{ background: spotlightBackground }}
              />
              <motion.img
                ref={heroImgRef}
                src={heroRetry === 0 ? HERO_OPENING.visualImage : `${HERO_OPENING.visualImage}?retry=${heroRetry}`}
                alt={HERO_OPENING.visualAlt}
                width={1440}
                height={630}
                fetchPriority="high"
                draggable={false}
                onLoad={() => setHeroImgStatus("loaded")}
                onError={() => setHeroImgStatus("error")}
                style={
                  prefersReducedMotion
                    ? undefined
                    : { scale: huddleImgScale, y: huddleImgY }
                }
              />
              {heroImgStatus === "loading" ? (
                <span
                  aria-hidden="true"
                  className="media-shimmer media-shimmer--dark pointer-events-none absolute inset-0 grid place-items-center"
                >
                  <span className="h-8 w-8 animate-[spin_0.6s_linear_infinite] rounded-full border-[2.5px] border-[#ff4d1f] border-b-transparent" />
                </span>
              ) : null}
              {heroImgStatus === "error" ? (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#191816] text-[#a7a194]">
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
                    Preview unavailable
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setHeroImgStatus("loading");
                      setHeroRetry((prev) => prev + 1);
                    }}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[#ff4d1f]/60 bg-[#ff4d1f]/10 px-4 text-xs font-medium text-[#ff4d1f] transition-colors touch-manipulation active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff4d1f] [@media(hover:hover)]:hover:bg-[#ff4d1f]/20"
                  >
                    Retry
                  </button>
                </span>
              ) : null}
            </motion.div>
          </ContainerScroll>
        </figure>
      </div>
    </section>
  );
}
