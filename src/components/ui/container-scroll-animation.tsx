"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";

type ViewportTier = "mobile" | "tablet" | "desktop";

function getViewportTier(width: number): ViewportTier {
  if (width <= 640) return "mobile";
  if (width <= 1024) return "tablet";
  return "desktop";
}

function getScaleRange(tier: ViewportTier): [number, number] {
  if (tier === "mobile") return [0.92, 1];
  if (tier === "tablet") return [0.95, 1];
  return [1.02, 1];
}

export interface ContainerScrollProps {
  /** Optional header element; omitted when limiting the scroll effect strictly to the image card. */
  titleComponent?: string | React.ReactNode;
  children: React.ReactNode;
  className?: string;
  stageClassName?: string;
  cardClassName?: string;
  innerClassName?: string;
  cardProps?: Omit<React.ComponentPropsWithoutRef<typeof motion.div>, "style" | "className" | "children">;
}

export const ContainerScroll = ({
  titleComponent,
  children,
  className,
  stageClassName,
  cardClassName,
  innerClassName,
  cardProps,
}: ContainerScrollProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [tier, setTier] = useState<ViewportTier>("desktop");

  useEffect(() => {
    const updateTier = () => {
      setTier(getViewportTier(window.innerWidth));
    };
    updateTier();
    window.addEventListener("resize", updateTier, { passive: true });
    return () => window.removeEventListener("resize", updateTier);
  }, []);

  // Scoped strictly to the image card's own viewport travel
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "center center"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.45,
    restDelta: 0.001,
  });

  const [scaleStart, scaleEnd] = getScaleRange(tier);
  const rotate = useTransform(smoothProgress, [0, 1], [20, 0]);
  const scale = useTransform(smoothProgress, [0, 1], [scaleStart, scaleEnd]);
  const translate = useTransform(smoothProgress, [0, 1], [0, -24]);

  const effectiveRotate = prefersReducedMotion ? 0 : rotate;
  const effectiveScale = prefersReducedMotion ? 1 : scale;
  const effectiveTranslate = prefersReducedMotion ? 0 : translate;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex w-full min-w-0 items-center justify-center",
        className
      )}
    >
      <div
        className={cn("relative w-full min-w-0", stageClassName)}
        style={{
          perspective: tier === "mobile" ? "900px" : "1100px",
        }}
      >
        {titleComponent ? (
          <Header translate={effectiveTranslate} titleComponent={titleComponent} />
        ) : null}
        <Card
          rotate={effectiveRotate}
          scale={effectiveScale}
          translate={effectiveTranslate}
          className={cardClassName}
          innerClassName={innerClassName}
          reducedMotion={Boolean(prefersReducedMotion)}
          cardProps={cardProps}
        >
          {children}
        </Card>
      </div>
    </div>
  );
};

export const Header = ({
  translate,
  titleComponent,
}: {
  translate: MotionValue<number> | number;
  titleComponent: string | React.ReactNode;
}) => {
  return (
    <motion.div
      style={{
        translateY: translate,
      }}
      className="mx-auto max-w-5xl text-center"
    >
      {titleComponent}
    </motion.div>
  );
};

export const Card = ({
  rotate,
  scale,
  children,
  className,
  innerClassName,
  reducedMotion = false,
  cardProps,
}: {
  rotate: MotionValue<number> | number;
  scale: MotionValue<number> | number;
  translate: MotionValue<number> | number;
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  reducedMotion?: boolean;
  cardProps?: Omit<React.ComponentPropsWithoutRef<typeof motion.div>, "style" | "className" | "children">;
}) => {
  return (
    <motion.div
      {...cardProps}
      style={
        reducedMotion
          ? {
              boxShadow:
                "0 12px 28px rgba(0,0,0,0.34), 0 36px 48px rgba(0,0,0,0.28)",
            }
          : {
              rotateX: rotate,
              scale,
              transformOrigin: "center bottom",
              willChange: "transform",
              boxShadow:
                "0 0 #0000004d, 0 9px 20px rgba(0,0,0,0.34), 0 34px 44px rgba(0,0,0,0.32), 0 72px 60px rgba(0,0,0,0.2)",
            }
      }
      className={cn(
        "relative mx-auto w-full min-w-0 overflow-hidden border border-[rgba(236,230,216,0.14)] bg-[#1a1917] p-[clamp(8px,1vw,12px)] rounded-[var(--radius-2)]",
        className
      )}
    >
      <div
        className={cn(
          "relative w-full min-w-0 overflow-hidden rounded-[calc(var(--radius-2)-6px)] bg-white",
          innerClassName
        )}
      >
        {children}
      </div>
    </motion.div>
  );
};
