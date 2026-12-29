"use client";

import type { CSSProperties } from "react";
import { useOtaUpdater } from "@/hooks/use-ota-updater";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { UpdateReloadOverlay } from "@/components/update-reload-overlay";
import { VersionDigits } from "@/components/version-digits";
import { cn } from "@/lib/utils";

export interface UpdateControlProps {
  otaConfigured?: boolean;
  compact?: boolean;
}

export function UpdateControl({ otaConfigured = false, compact = true }: UpdateControlProps) {
  const {
    version,
    rolling,
    stage,
    statusText,
    dlPct,
    progress,
    progressVisible,
    swapKey,
    reloadState,
    versionLabel,
    fillRef,
    trackRef,
  } = useOtaUpdater({ otaConfigured });

  const standbyHint = "Live OTA manifest endpoint is not configured on this deployment.";
  const pillTitle =
    stage === "standby"
      ? standbyHint
      : !otaConfigured
        ? "Live OTA checks await manifest configuration."
        : `Current version V${version}`;

  const liveStatusDescription =
    stage === "standby"
      ? `KEY PENDING. ${standbyHint}`
      : stage === "idle"
        ? `${versionLabel} V${version}`
        : stage === "downloading" && dlPct !== null
          ? `DOWNLOADING ${dlPct}%`
          : statusText;

  return (
    <SpotlightCard
      variant="dark"
      className={cn(
        compact
          ? "w-fit min-w-0 max-w-full rounded-full p-0.5"
          : "w-full min-w-0 max-w-[300px] rounded-xl p-1.5"
      )}
    >
      <div
        data-stage={stage}
        title={pillTitle}
        style={{ "--ota-progress": `${progress}%` } as CSSProperties}
        className="update-pill relative flex h-6 w-full min-w-0 max-w-full select-none items-center justify-between gap-2.5 overflow-hidden rounded-full border border-transparent bg-[#141414] px-2.5 font-mono text-[10.5px] font-medium tracking-[0.04em] text-[#a7a194] [contain:layout_paint] [transition:background-color_320ms_cubic-bezier(0.22,1,0.36,1),color_320ms_cubic-bezier(0.22,1,0.36,1),border-color_320ms_cubic-bezier(0.22,1,0.36,1),border-radius_280ms_cubic-bezier(0.22,1,0.36,1),padding_280ms_cubic-bezier(0.22,1,0.36,1)]"
      >
        <span
          ref={fillRef}
          className="pointer-events-none absolute inset-0 z-[1] w-full origin-left bg-emerald-500/15 transition-opacity duration-200 will-change-[transform,opacity]"
          style={{
            opacity: progressVisible ? 1 : 0,
            transform: progressVisible ? `scaleX(${progress / 100}) translateZ(0)` : "scaleX(0) translateZ(0)",
          }}
        />
        <span
          ref={trackRef}
          className="pointer-events-none absolute inset-x-2 bottom-0 z-[2] h-0.5 origin-left rounded-full bg-emerald-500 transition-opacity duration-200 will-change-[transform,opacity]"
          style={{
            opacity: progressVisible ? 1 : 0,
            transform: progressVisible ? `scaleX(${progress / 100}) translateZ(0)` : "scaleX(0) translateZ(0)",
          }}
        />
        <span
          key={`ver-${swapKey}`}
          className="ver-slot is-stage-entering relative z-[2] inline-flex shrink-0 items-center whitespace-nowrap font-medium text-[#a7a194] tabular-nums"
        >
          {stage === "idle" ? versionLabel : <VersionDigits version={version} rolling={rolling} />}
        </span>
        <span
          key={`st-${swapKey}`}
          className="status-slot is-stage-entering relative z-[2] min-w-0 truncate whitespace-nowrap font-semibold uppercase tracking-[0.06em] tabular-nums text-[#ece6d8]"
        >
          {stage === "idle" ? (
            <VersionDigits version={version} rolling={rolling} />
          ) : stage === "downloading" && dlPct !== null ? (
            <>
              DOWNLOADING (<span className="pct-slot">{dlPct}%</span>)
            </>
          ) : (
            statusText
          )}
        </span>
      </div>

      <span className="sr-only" aria-live="polite">
        {liveStatusDescription}
      </span>

      <UpdateReloadOverlay
        visible={reloadState.visible}
        fadingOut={reloadState.fadingOut}
        version={reloadState.version}
      />
    </SpotlightCard>
  );
}
