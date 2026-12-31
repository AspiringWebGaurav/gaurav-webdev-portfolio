"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface BeamsBackgroundProps {
  className?: string;
  children?: React.ReactNode;
  intensity?: "subtle" | "medium" | "strong";
  palette?: "brand" | "cool";
  /** Keep the GPU canvas viewport-sized (`sticky`) inside tall sections to cap VRAM. */
  sticky?: boolean;
  /** Optional subtle edge fade on the canvas. */
  edgeFade?: "none" | "bottom";
}

interface Beam {
  x: number;
  y: number;
  width: number;
  length: number;
  angle: number;
  speed: number;
  opacity: number;
  hue: number;
  sat: number;
  light: number;
  pulse: number;
  pulseSpeed: number;
}

const OPACITY_MAP = {
  subtle: 0.78,
  medium: 0.95,
  strong: 1.15,
} as const;

function pickTone(palette: "brand" | "cool", t: number) {
  if (palette === "cool") {
    return { hue: 190 + t * 70, sat: 82, light: 64 };
  }
  // Warm portfolio-matched ember, amber, and soft cream-gold tones
  if (t < 0.55) {
    return { hue: 12 + t * 28, sat: 90, light: 56 };
  }
  if (t < 0.85) {
    return { hue: 28 + (t - 0.55) * 46, sat: 86, light: 60 };
  }
  return { hue: 36 + (t - 0.85) * 40, sat: 58, light: 74 };
}

function createBeam(width: number, height: number, palette: "brand" | "cool"): Beam {
  const angle = -35 + Math.random() * 10;
  const tone = pickTone(palette, Math.random());
  return {
    x: Math.random() * width * 1.4 - width * 0.2,
    y: Math.random() * height * 1.4 - height * 0.2,
    width: 44 + Math.random() * 68,
    length: height * 2.2,
    angle,
    speed: 0.28 + Math.random() * 0.5,
    opacity: 0.14 + Math.random() * 0.14,
    ...tone,
    pulse: Math.random() * Math.PI * 2,
    pulseSpeed: 0.012 + Math.random() * 0.016,
  };
}

/**
 * Cloudflare- and GPU-optimized diagonal Beams Background (adapted from @kokonutd).
 * - Eliminates per-frame `ctx.filter` blur and `backdrop-filter: blur(50px)` overhead.
 * - Uses capped DPR, adaptive beam count (10 mobile / 16 desktop), sticky viewport-capped
 *   canvas sizing so tall sections never allocate oversized VRAM textures, lazy init via
 *   IntersectionObserver (`rootMargin: "150px 0px"`), visibilitychange pause, and
 *   prefers-reduced-motion static fallback.
 * - Zero extra network requests or runtime dependencies.
 */
export function BeamsBackground({
  className,
  children,
  intensity = "subtle",
  palette = "brand",
  sticky = true,
  edgeFade = "none",
}: BeamsBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!container || !frame || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile =
      window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
    const beamCount = isMobile ? 10 : 16;

    let logicalW = 1;
    let logicalH = 1;
    let beams: Beam[] = [];
    let rafId = 0;
    let isIntersecting = false;
    let hasEntered = false;
    let running = false;

    const resetBeam = (beam: Beam, index: number) => {
      const cols = 3;
      const col = index % cols;
      const spacing = logicalW / cols;
      const tone = pickTone(palette, index / beamCount);

      beam.y = logicalH + 80;
      beam.x = col * spacing + spacing / 2 + (Math.random() - 0.5) * spacing * 0.55;
      beam.width = 56 + Math.random() * 78;
      beam.length = logicalH * 2.2;
      beam.speed = 0.28 + Math.random() * 0.42;
      beam.opacity = 0.14 + Math.random() * 0.12;
      beam.hue = tone.hue;
      beam.sat = tone.sat;
      beam.light = tone.light;
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, logicalW, logicalH);
      const scale = OPACITY_MAP[intensity];

      for (let i = 0; i < beams.length; i += 1) {
        const beam = beams[i];
        const alpha = beam.opacity * (0.82 + Math.sin(beam.pulse) * 0.18) * scale;

        ctx.save();
        ctx.translate(beam.x, beam.y);
        ctx.rotate((beam.angle * Math.PI) / 180);

        const gradient = ctx.createLinearGradient(0, 0, 0, beam.length);
        gradient.addColorStop(0, `hsla(${beam.hue}, ${beam.sat}%, ${beam.light}%, 0)`);
        gradient.addColorStop(0.18, `hsla(${beam.hue}, ${beam.sat}%, ${beam.light}%, ${alpha * 0.45})`);
        gradient.addColorStop(0.45, `hsla(${beam.hue}, ${beam.sat}%, ${beam.light}%, ${alpha})`);
        gradient.addColorStop(0.65, `hsla(${beam.hue}, ${beam.sat}%, ${beam.light}%, ${alpha * 0.85})`);
        gradient.addColorStop(0.9, `hsla(${beam.hue}, ${beam.sat}%, ${beam.light}%, ${alpha * 0.3})`);
        gradient.addColorStop(1, `hsla(${beam.hue}, ${beam.sat}%, ${beam.light}%, 0)`);

        ctx.fillStyle = gradient;
        ctx.fillRect(-beam.width / 2, 0, beam.width, beam.length);
        ctx.restore();
      }
    };

    const resize = () => {
      if (!hasEntered) return;
      const rect = frame.getBoundingClientRect();
      logicalW = Math.max(1, rect.width);
      logicalH = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.25);

      canvas.width = Math.round(logicalW * dpr);
      canvas.height = Math.round(logicalH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      beams = Array.from({ length: beamCount }, () =>
        createBeam(logicalW, logicalH, palette),
      );
      drawFrame();
    };

    const tick = () => {
      if (!running) return;
      for (let i = 0; i < beams.length; i += 1) {
        const beam = beams[i];
        beam.y -= beam.speed;
        beam.pulse += beam.pulseSpeed;
        if (beam.y + beam.length < -80) {
          resetBeam(beam, i);
        }
      }
      drawFrame();
      rafId = requestAnimationFrame(tick);
    };

    const syncRunning = () => {
      const shouldRun =
        hasEntered &&
        !reducedMotion &&
        isIntersecting &&
        document.visibilityState === "visible";
      if (shouldRun && !running) {
        running = true;
        rafId = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(rafId);
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(frame);

    const io = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = entry.isIntersecting;
        if (isIntersecting && !hasEntered) {
          hasEntered = true;
          resize();
        }
        syncRunning();
      },
      { rootMargin: "150px 0px" },
    );
    io.observe(container);
    document.addEventListener("visibilitychange", syncRunning);

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", syncRunning);
    };
  }, [intensity, palette]);

  const maskValue =
    edgeFade === "bottom"
      ? "linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 68%, transparent 100%)"
      : undefined;

  return (
    <div
      ref={containerRef}
      data-beams-bg=""
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-clip",
        className,
      )}
    >
      <div
        ref={frameRef}
        className={cn(
          "w-full overflow-hidden",
          sticky ? "sticky top-0 h-full max-h-[100svh]" : "h-full",
        )}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full opacity-95"
          style={{
            filter: "blur(12px)",
            ...(maskValue
              ? { maskImage: maskValue, WebkitMaskImage: maskValue }
              : {}),
          }}
        />
      </div>
      {children}
    </div>
  );
}

export default BeamsBackground;
