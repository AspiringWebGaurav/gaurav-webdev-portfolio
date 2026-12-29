"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  variant?: "dark" | "light";
  spotlightColor?: string;
}

export function SpotlightCard({
  children,
  className,
  variant = "light",
  spotlightColor,
}: SpotlightCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRectRef = useRef<DOMRect | null>(null);
  const mouseX = useMotionValue(-180);
  const mouseY = useMotionValue(-180);

  const resolvedSpotlight =
    spotlightColor ??
    (variant === "dark" ? "rgba(236, 230, 216, 0.08)" : "rgba(26, 25, 23, 0.055)");

  const resolvedBorderGlow =
    variant === "dark" ? "rgba(255, 77, 31, 0.14)" : "rgba(26, 25, 23, 0.16)";

  const spotlight = useMotionTemplate`radial-gradient(240px circle at ${mouseX}px ${mouseY}px, ${resolvedSpotlight}, transparent 75%)`;
  const borderGlow = useMotionTemplate`radial-gradient(180px circle at ${mouseX}px ${mouseY}px, ${resolvedBorderGlow}, transparent 70%)`;

  const cacheRect = (e: PointerEvent<HTMLDivElement>) => {
    cardRectRef.current = e.currentTarget.getBoundingClientRect();
  };

  const updatePointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = cardRectRef.current ?? e.currentTarget.getBoundingClientRect();
    cardRectRef.current = rect;
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const resetPointer = () => {
    cardRectRef.current = null;
    mouseX.set(-180);
    mouseY.set(-180);
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      onPointerEnter={cacheRect}
      onPointerMove={updatePointer}
      onPointerDown={(e) => {
        cacheRect(e);
        updatePointer(e);
      }}
      onPointerUp={resetPointer}
      onPointerCancel={resetPointer}
      onPointerLeave={resetPointer}
      className={cn(
        "group relative rounded-2xl border p-4",
        variant === "dark"
          ? "border-[#2c2a27] bg-[#1b1b1b] text-[#ece6d8]"
          : "border-[#e5e4de] bg-white text-[#1a1917]",
        className
      )}
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-active:opacity-100 [@media(pointer:coarse)]:opacity-45"
        style={{
          background: borderGlow,
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
          padding: "1px",
        }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-active:opacity-100 [@media(pointer:coarse)]:opacity-35"
        style={{ background: spotlight }}
      />
      <div className="relative z-10 flex flex-col gap-2">{children}</div>
    </motion.div>
  );
}
