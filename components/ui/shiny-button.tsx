"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type ShinyButtonTone =
  | "default"
  | "operational"
  | "degraded"
  | "outage"
  | "maintenance";

export type ShinyButtonSize = "sm" | "md" | "lg";

export interface ShinyButtonProps {
  children: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLElement>;
  className?: string;
  href?: string;
  target?: string;
  rel?: string;
  prefetch?: boolean;
  tone?: ShinyButtonTone;
  size?: ShinyButtonSize;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  "aria-label"?: string;
}

const sizeClasses: Record<ShinyButtonSize, string> = {
  sm: "px-3.5 py-1.5 text-[13px] font-medium",
  md: "px-5 py-2.5 text-sm font-medium",
  lg: "px-8 py-4 text-base font-medium",
};

const toneClasses: Record<ShinyButtonTone, string> = {
  default: "",
  operational: "shiny-cta--operational",
  degraded: "shiny-cta--degraded",
  outage: "shiny-cta--outage",
  maintenance: "shiny-cta--maintenance",
};

export function ShinyButton({
  children,
  onClick,
  className = "",
  href,
  target,
  rel,
  prefetch = false,
  tone = "default",
  size = "md",
  type = "button",
  disabled = false,
  "aria-label": ariaLabel,
}: ShinyButtonProps) {
  const classes = cn(
    "shiny-cta inline-flex items-center justify-center gap-2 select-none touch-manipulation",
    sizeClasses[size],
    toneClasses[tone],
    disabled && "pointer-events-none opacity-60",
    className
  );

  if (href) {
    const isInternal = href.startsWith("/") && !href.startsWith("//");
    if (isInternal) {
      return (
        <Link
          href={href}
          prefetch={prefetch}
          target={target}
          rel={rel ?? (target === "_blank" ? "noopener noreferrer" : undefined)}
          onClick={onClick}
          aria-label={ariaLabel}
          className={classes}
        >
          <span className="shiny-cta__content inline-flex items-center gap-2">
            {children}
          </span>
        </Link>
      );
    }

    return (
      <a
        href={href}
        target={target}
        rel={rel ?? (target === "_blank" ? "noopener noreferrer" : undefined)}
        onClick={onClick}
        aria-label={ariaLabel}
        className={classes}
      >
        <span className="shiny-cta__content inline-flex items-center gap-2">
          {children}
        </span>
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={classes}
    >
      <span className="shiny-cta__content inline-flex items-center gap-2">
        {children}
      </span>
    </button>
  );
}

export default ShinyButton;
