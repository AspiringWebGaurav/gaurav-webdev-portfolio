"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AssistantErrorBoundary } from "./AssistantErrorBoundary";
import { AssistantBubbleSkeleton } from "./AssistantBubbleSkeleton";
import type { AssistantConfig } from "./types";

const DynamicAssistantBubble = dynamic(
  () => import("./AssistantBubble").then((mod) => mod.AssistantBubble),
  {
    ssr: false,
    loading: () => <AssistantBubbleSkeleton />,
  }
);

export interface AssistantMountProps {
  config?: AssistantConfig;
}

/**
 * Lightweight client-only mount wrapper for the Gaurav Assistant chat bubble.
 * Syncs entrance directly with `PortfolioLoader`'s `gp:loader-reveal` shutter
 * lines so the launcher never flashes on top of the initial loading spinner.
 */
export function AssistantMount({ config }: AssistantMountProps) {
  const [loaderRevealed, setLoaderRevealed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const reveal = () => setLoaderRevealed(true);

    // If the loader is absent (e.g. reduced motion) or already revealing/done, show immediately.
    const activeLoader = document.querySelector('[data-portfolio-loader="loading"]');
    if (!activeLoader) {
      queueMicrotask(reveal);
      return;
    }

    window.addEventListener("gp:loader-reveal", reveal, { once: true });

    // Safety fallback in case the loader unmounts unexpectedly.
    const safetyTimer = window.setTimeout(reveal, 13000);

    return () => {
      window.removeEventListener("gp:loader-reveal", reveal);
      window.clearTimeout(safetyTimer);
    };
  }, []);

  if (!loaderRevealed) {
    return null;
  }

  return (
    <AssistantErrorBoundary>
      <DynamicAssistantBubble config={config} />
    </AssistantErrorBoundary>
  );
}
