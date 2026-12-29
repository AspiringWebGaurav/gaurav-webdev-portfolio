"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BASE_VERSION,
  LIMITS,
  OtaError,
  STORAGE_KEYS,
  clearIdbMirror,
  getQuarantinedVersions,
  hasOtaEndpointConfig,
  initProbationGuard,
  isAllowedUrl,
  isNewerVersion,
  markProbationHealthy,
  parseVersionParts,
  quarantineVersion,
  readIdbMirror,
  resolveManifestUrl,
  saveIdbMirror,
  sha256Hex,
  sleep,
  unpackPayload,
} from "@/lib/ota";

export type UpdateStage =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "verifying"
  | "queued"
  | "patching"
  | "installing"
  | "working"
  | "restarting"
  | "up-to-date"
  | "standby"
  | "not-found"
  | "corrupt"
  | "timeout"
  | "offline"
  | "quarantined"
  | "rolled-back"
  | "error";

export interface ReleaseManifest {
  version?: string;
  url?: string;
  sha256?: string;
  size?: number;
  platforms?: Record<string, { url?: string }>;
}

export interface ReloadState {
  visible: boolean;
  fadingOut: boolean;
  version: string;
}

export interface UseOtaUpdaterOptions {
  otaConfigured?: boolean;
}

export function useOtaUpdater({ otaConfigured = false }: UseOtaUpdaterOptions = {}) {
  const [version, setVersion] = useState(BASE_VERSION);
  const [rolling, setRolling] = useState(false);
  const [stage, setStage] = useState<UpdateStage>("idle");
  const [statusText, setStatusText] = useState("");
  const [dlPct, setDlPct] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [progressVisible, setProgressVisible] = useState(false);
  const [checking, setChecking] = useState(false);
  const [swapKey, setSwapKey] = useState(0);
  const [reloadState, setReloadState] = useState<ReloadState>({
    visible: false,
    fadingOut: false,
    version: BASE_VERSION,
  });

  const versionRef = useRef(BASE_VERSION);
  const checkingRef = useRef(false);
  const reloadingRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const lastAutoFailureAtRef = useRef(0);
  const resetTimerRef = useRef<number | null>(null);
  const bootTimerRef = useRef<number | null>(null);
  const watchdogTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const rollingTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const fillRef = useRef<HTMLSpanElement | null>(null);
  const trackRef = useRef<HTMLSpanElement | null>(null);

  const versionLabel =
    typeof window !== "undefined" && (window as unknown as { __TAURI__?: unknown }).__TAURI__
      ? "APP VERSION"
      : "WEBSITE VERSION";

  const clearResetTimer = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const applyStage = useCallback(
    (nextStage: UpdateStage, text = "", pct = 0, showBar = false) => {
      if (!mountedRef.current) return;
      clearResetTimer();
      setStage((prev) => {
        if (prev !== nextStage) setSwapKey((k) => k + 1);
        return nextStage;
      });
      setStatusText(text);
      setDlPct(nextStage === "downloading" ? Math.round(pct) : null);
      setProgress(pct);
      setProgressVisible(showBar);
    },
    [clearResetTimer]
  );

  const resetAfter = useCallback(
    (ms: number) => {
      clearResetTimer();
      resetTimerRef.current = window.setTimeout(() => {
        applyStage("idle", "", 0, false);
      }, ms);
    },
    [applyStage, clearResetTimer]
  );

  const showTerminalStage = useCallback(
    (isAuto: boolean, nextStage: UpdateStage, label: string) => {
      if (!isAuto) {
        applyStage(nextStage, label, 0, false);
        resetAfter(3500);
      } else {
        applyStage("idle", "", 0, false);
      }
    },
    [applyStage, resetAfter]
  );

  const setGpuBar = (pct: number) => {
    const scale = Math.max(0, Math.min(1, pct / 100));
    const tf = `scaleX(${scale}) translateZ(0)`;
    if (fillRef.current) fillRef.current.style.transform = tf;
    if (trackRef.current) trackRef.current.style.transform = tf;
  };

  useEffect(() => {
    mountedRef.current = true;
    queueMicrotask(() => {
      if (!mountedRef.current) return;
      const { rolledBack } = initProbationGuard();

      let saved: string | null = null;
      try {
        saved = window.localStorage.getItem(STORAGE_KEYS.version);
      } catch {}
      const activeVer = saved && parseVersionParts(saved) ? saved : BASE_VERSION;
      versionRef.current = activeVer;
      setVersion(activeVer);
      markProbationHealthy(activeVer);

      if (!rolledBack && (!saved || !isNewerVersion(saved, BASE_VERSION))) {
        void readIdbMirror().then((mirror) => {
          if (!mountedRef.current || !mirror?.version || !mirror.html) return;
          if (!isNewerVersion(mirror.version, BASE_VERSION)) return;
          if (getQuarantinedVersions().includes(mirror.version)) return;
          try {
            window.localStorage.setItem(STORAGE_KEYS.version, mirror.version);
            window.localStorage.setItem(STORAGE_KEYS.htmlCache, mirror.html);
            window.localStorage.setItem(
              STORAGE_KEYS.probation,
              JSON.stringify({ version: mirror.version, is_healthy: true, boot_attempts: 0 })
            );
          } catch {}
          versionRef.current = mirror.version;
          setVersion(mirror.version);
        });
      }

      let justUpdatedVer: string | null = null;
      try {
        justUpdatedVer = window.sessionStorage.getItem("gp_just_updated");
        if (justUpdatedVer) window.sessionStorage.removeItem("gp_just_updated");
      } catch {}

      if (rolledBack) {
        applyStage("rolled-back", "ROLLED BACK", 0, false);
        resetAfter(3500);
      } else if (justUpdatedVer && justUpdatedVer === activeVer) {
        applyStage("up-to-date", "UP TO DATE", 0, false);
        resetAfter(3500);
      }
    });

    return () => {
      mountedRef.current = false;
      clearResetTimer();
      if (bootTimerRef.current !== null) window.clearTimeout(bootTimerRef.current);
      if (watchdogTimerRef.current !== null) window.clearTimeout(watchdogTimerRef.current);
      if (fallbackTimerRef.current !== null) window.clearTimeout(fallbackTimerRef.current);
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
      if (rollingTimerRef.current !== null) window.clearTimeout(rollingTimerRef.current);
    };
  }, [applyStage, clearResetTimer, resetAfter]);

  const downloadWithPacing = useCallback(
    async (url: string, expectedSha256?: string, expectedSize = 0) => {
      let realPct = 1;
      let wireDone = false;
      let wireErr: unknown = null;
      let resultBuf: { rawBuffer: ArrayBuffer; expectedSha256?: string } | null = null;
      let total = Number(expectedSize || 0);

      applyStage("downloading", "", 1, true);
      setGpuBar(1);

      const controller = new AbortController();
      const overallTimer = window.setTimeout(
        () => controller.abort(new OtaError("timeout", "TIMED OUT", "Download timeout (120s)")),
        LIMITS.downloadTimeoutMs
      );
      let stallTimer: number | null = null;
      const bumpStallTimer = () => {
        if (stallTimer !== null) window.clearTimeout(stallTimer);
        stallTimer = window.setTimeout(
          () => controller.abort(new OtaError("timeout", "TIMED OUT", "Download stalled (20s)")),
          LIMITS.stallTimeoutMs
        );
      };

      const wirePromise = (async () => {
        if (!isAllowedUrl(url)) throw new OtaError("error", "FAILED", "Blocked untrusted download origin");
        bumpStallTimer();
        const res = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (res.status === 404 || res.status === 410) {
          throw new OtaError("not-found", "NOT FOUND", `Binary HTTP ${res.status}`);
        }
        if (!res.ok) throw new OtaError("error", "FAILED", `HTTP ${res.status}`);

        const headerTotal = Number(res.headers.get("content-length") || 0);
        if (headerTotal > 0) total = headerTotal;
        if (total > LIMITS.maxOtaBytes) throw new Error("OTA payload exceeds 256 MB cap");

        const reader = res.body?.getReader();
        let rawBuffer: ArrayBuffer;

        if (!reader) {
          rawBuffer = await res.arrayBuffer();
          if (rawBuffer.byteLength > LIMITS.maxOtaBytes) throw new Error("OTA payload exceeds 256 MB cap");
          realPct = 100;
        } else {
          const chunks: Uint8Array[] = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bumpStallTimer();
            chunks.push(value);
            received += value.byteLength;
            if (received > LIMITS.maxOtaBytes) throw new Error("OTA payload exceeds 256 MB cap");
            if (total > 0) realPct = Math.max(1, Math.min(99, (received / total) * 100));
          }
          const merged = new Uint8Array(received);
          let offset = 0;
          for (const chunk of chunks) {
            merged.set(chunk, offset);
            offset += chunk.byteLength;
          }
          rawBuffer = merged.buffer;
          realPct = 100;
        }
        resultBuf = { rawBuffer, expectedSha256 };
      })()
        .catch((e) => {
          wireErr = e;
          try {
            controller.abort();
          } catch {}
        })
        .finally(() => {
          window.clearTimeout(overallTimer);
          if (stallTimer !== null) window.clearTimeout(stallTimer);
          wireDone = true;
        });

      await sleep(550);
      if (wireErr) throw wireErr;

      await new Promise<void>((resolve, reject) => {
        let displayFloat = 1;
        let lastShownInt = 1;
        let lastTime = performance.now();
        const pacePerMs = 99 / 6000;

        function tick(now: number) {
          if (!mountedRef.current) return resolve();
          if (wireErr) {
            reject(wireErr);
            return;
          }
          const dt = Math.min(250, Math.max(0, now - lastTime));
          lastTime = now;

          const cap = wireDone ? 100 : Math.max(1, Math.min(99, realPct));
          if (displayFloat < cap) {
            displayFloat = Math.min(cap, displayFloat + pacePerMs * dt);
          } else if (!wireDone && displayFloat < 95) {
            const creepCap = total > 0 ? Math.min(95, realPct + 2) : 90;
            if (displayFloat < creepCap) displayFloat = Math.min(creepCap, displayFloat + 0.004 * dt);
          }

          setGpuBar(displayFloat);
          const nextInt = Math.min(100, Math.floor(displayFloat + 1e-6));
          if (nextInt > lastShownInt) {
            lastShownInt = nextInt;
            setDlPct(nextInt);
          }

          if (wireDone && displayFloat >= 100) {
            if (lastShownInt !== 100) setDlPct(100);
            setGpuBar(100);
            resolve();
            return;
          }
          requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);
      });

      await sleep(1000);
      await wirePromise;
      if (wireErr) throw wireErr;
      return resultBuf!;
    },
    [applyStage]
  );

  const showUpdatingReloadOverlay = useCallback(
    async (nextVersion: string) => {
      reloadingRef.current = true;
      try {
        window.sessionStorage.setItem("gp_just_updated", nextVersion);
      } catch {}

      if (mountedRef.current) {
        setReloadState({ visible: true, fadingOut: false, version: nextVersion });
      }

      await sleep(LIMITS.reloadHoldMs);

      fallbackTimerRef.current = window.setTimeout(() => {
        reloadingRef.current = false;
        if (mountedRef.current) {
          setReloadState((prev) => ({ ...prev, fadingOut: true }));
          fadeTimerRef.current = window.setTimeout(() => {
            if (mountedRef.current) setReloadState((prev) => ({ ...prev, visible: false }));
          }, 300);
          applyStage("up-to-date", "UP TO DATE", 0, false);
          resetAfter(3500);
        }
      }, LIMITS.reloadFallbackMs);

      try {
        window.location.reload();
      } catch {
        if (fallbackTimerRef.current !== null) window.clearTimeout(fallbackTimerRef.current);
        reloadingRef.current = false;
      }
    },
    [applyStage, resetAfter]
  );

  const fetchManifestWithRetry = async (
    url: string,
    isAuto = false
  ): Promise<{ notModified?: boolean; noRelease?: boolean; manifest?: ReleaseManifest }> => {
    let lastErr: unknown = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const ctrl = new AbortController();
      const timer = window.setTimeout(
        () => ctrl.abort(new OtaError("timeout", "TIMED OUT", "Manifest timeout (12s)")),
        LIMITS.manifestTimeoutMs
      );
      try {
        const res = await fetch(url, { cache: isAuto ? "no-cache" : "no-store", signal: ctrl.signal });
        window.clearTimeout(timer);
        if (res.status === 304) return { notModified: true };
        if (res.status === 404 || res.status === 204) return { noRelease: true };
        if (!res.ok) throw new OtaError("error", "FAILED", `Manifest HTTP ${res.status}`);

        const text = await res.text();
        if (text.length > LIMITS.maxManifestBytes) throw new OtaError("corrupt", "CORRUPT", "Manifest exceeds 2 MB cap");

        try {
          return { manifest: JSON.parse(text) as ReleaseManifest };
        } catch {
          throw new OtaError("corrupt", "CORRUPT", "Invalid manifest JSON");
        }
      } catch (err) {
        window.clearTimeout(timer);
        lastErr = err;
        if (err instanceof OtaError && (err.stage === "corrupt" || err.stage === "timeout")) break;
        if (attempt < 2) await sleep(800);
      }
    }
    throw lastErr || new OtaError("error", "FAILED", "Manifest fetch failed");
  };

  const checkForUpdates = useCallback(
    async (isAuto = false) => {
      if (checkingRef.current || reloadingRef.current) return;

      if (!hasOtaEndpointConfig(otaConfigured)) {
        if (isAuto) return;
        checkingRef.current = true;
        setChecking(true);
        applyStage("checking", "CHECKING...", 0, false);
        try {
          await sleep(450);
          if (!mountedRef.current) return;
          applyStage("standby", "KEY PENDING", 0, false);
          resetAfter(3500);
        } finally {
          checkingRef.current = false;
          if (mountedRef.current) setChecking(false);
        }
        return;
      }

      if (
        isAuto &&
        lastAutoFailureAtRef.current &&
        Date.now() - lastAutoFailureAtRef.current < LIMITS.autoFailureBackoffMs
      ) {
        return;
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        showTerminalStage(isAuto, "offline", "OFFLINE");
        return;
      }

      checkingRef.current = true;
      lastCheckAtRef.current = Date.now();
      setChecking(true);
      if (!isAuto) applyStage("checking", "CHECKING...", 0, false);

      watchdogTimerRef.current = window.setTimeout(() => {
        checkingRef.current = false;
        if (mountedRef.current) setChecking(false);
        showTerminalStage(isAuto, "timeout", "TIMED OUT");
      }, LIMITS.checkWatchdogMs);

      try {
        let result: { notModified?: boolean; noRelease?: boolean; manifest?: ReleaseManifest };
        try {
          const [fetched] = await Promise.all([
            fetchManifestWithRetry(resolveManifestUrl(), isAuto),
            !isAuto ? sleep(1200) : Promise.resolve(),
          ]);
          result = fetched;
          lastAutoFailureAtRef.current = 0;
        } catch (err) {
          if (isAuto) lastAutoFailureAtRef.current = Date.now();
          if (!isAuto) {
            if (err instanceof OtaError) {
              applyStage(err.stage as UpdateStage, err.label, 0, false);
            } else {
              applyStage("up-to-date", "UP TO DATE", 0, false);
            }
            resetAfter(3500);
          } else {
            applyStage("idle", "", 0, false);
          }
          return;
        }

        if (result.notModified) {
          showTerminalStage(isAuto, "up-to-date", "UP TO DATE");
          return;
        }

        if (result.noRelease || !result.manifest) {
          if (versionRef.current !== BASE_VERSION) {
            window.localStorage.removeItem(STORAGE_KEYS.version);
            window.localStorage.removeItem(STORAGE_KEYS.quarantine);
            window.localStorage.removeItem(STORAGE_KEYS.probation);
            window.localStorage.removeItem(STORAGE_KEYS.htmlCache);
            await clearIdbMirror();
            versionRef.current = BASE_VERSION;
            setRolling(true);
            setVersion(BASE_VERSION);
            if (rollingTimerRef.current !== null) window.clearTimeout(rollingTimerRef.current);
            rollingTimerRef.current = window.setTimeout(() => {
              rollingTimerRef.current = null;
              if (mountedRef.current) setRolling(false);
            }, 520);
          }
          showTerminalStage(isAuto, "up-to-date", "UP TO DATE");
          return;
        }

        const manifest = result.manifest;
        const remoteVersion = String(manifest.version || "").replace(/^v/i, "");
        const downloadUrl =
          manifest.url ||
          manifest.platforms?.["web-universal"]?.url ||
          manifest.platforms?.["windows-x86_64"]?.url;

        if (remoteVersion && getQuarantinedVersions().includes(remoteVersion)) {
          showTerminalStage(isAuto, "quarantined", "QUARANTINED");
          return;
        }

        if (!remoteVersion || !isNewerVersion(remoteVersion, versionRef.current)) {
          showTerminalStage(isAuto, "up-to-date", "UP TO DATE");
          return;
        }

        if (!downloadUrl) {
          showTerminalStage(isAuto, "not-found", "NOT FOUND");
          return;
        }

        applyStage("available", "UPDATE AVAILABLE", 0, false);
        await sleep(3000);

        let payloadBuffer: ArrayBuffer;
        try {
          const { rawBuffer, expectedSha256 } = await downloadWithPacing(
            downloadUrl,
            manifest.sha256,
            manifest.size
          );
          applyStage("verifying", "VERIFYING", 0, false);
          payloadBuffer = await unpackPayload(rawBuffer);
          if (expectedSha256) {
            const actual = await sha256Hex(payloadBuffer);
            if (actual.toLowerCase() !== expectedSha256.toLowerCase()) {
              throw new OtaError("corrupt", "CORRUPT", "Checksum mismatch");
            }
          }
        } catch (stageErr) {
          if (stageErr instanceof OtaError && stageErr.stage === "corrupt") {
            quarantineVersion(remoteVersion);
          }
          throw stageErr;
        }
        await sleep(1000);

        applyStage("installing", "INSTALLING", 0, false);
        const decodedText = new TextDecoder().decode(payloadBuffer);
        if (decodedText.includes("<!DOCTYPE html") || decodedText.includes("<html")) {
          try {
            window.localStorage.setItem(STORAGE_KEYS.htmlCache, decodedText);
            window.localStorage.setItem(
              STORAGE_KEYS.probation,
              JSON.stringify({ version: remoteVersion, is_healthy: false, boot_attempts: 0 })
            );
          } catch {}
          void saveIdbMirror(remoteVersion, decodedText);
        }
        await sleep(1500);

        applyStage("patching", "PATCHING", 0, false);
        await sleep(1000);

        versionRef.current = remoteVersion;
        window.localStorage.setItem(STORAGE_KEYS.version, remoteVersion);
        setRolling(true);
        setVersion(remoteVersion);
        window.setTimeout(() => {
          if (mountedRef.current) setRolling(false);
        }, 520);
        window.dispatchEvent(new CustomEvent("gp:update-ready", { detail: manifest }));

        await showUpdatingReloadOverlay(remoteVersion);
      } catch (err) {
        if (isAuto) lastAutoFailureAtRef.current = Date.now();
        if (!isAuto) {
          if (err instanceof OtaError) {
            applyStage(err.stage as UpdateStage, err.label, 0, false);
          } else if (err instanceof Error && (err.name === "AbortError" || /timeout|stalled/i.test(err.message))) {
            applyStage("timeout", "TIMED OUT", 0, false);
          } else {
            applyStage("error", "FAILED", 0, false);
          }
          resetAfter(3500);
        } else {
          applyStage("idle", "", 0, false);
        }
      } finally {
        if (watchdogTimerRef.current !== null) {
          window.clearTimeout(watchdogTimerRef.current);
          watchdogTimerRef.current = null;
        }
        checkingRef.current = false;
        if (mountedRef.current && !reloadingRef.current) setChecking(false);
      }
    },
    [applyStage, downloadWithPacing, otaConfigured, resetAfter, showTerminalStage, showUpdatingReloadOverlay]
  );

  useEffect(() => {
    bootTimerRef.current = window.setTimeout(() => {
      bootTimerRef.current = null;
      void checkForUpdates(true);
    }, LIMITS.bootCheckDelayMs);

    const onOnline = () => {
      lastAutoFailureAtRef.current = 0;
      void checkForUpdates(true);
    };
    const handleVisibleWake = () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheckAtRef.current >= LIMITS.visibilityCooldownMs) {
        void checkForUpdates(true);
      }
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("focus", handleVisibleWake);
    document.addEventListener("visibilitychange", handleVisibleWake);
    return () => {
      if (bootTimerRef.current !== null) {
        window.clearTimeout(bootTimerRef.current);
        bootTimerRef.current = null;
      }
      window.removeEventListener("online", onOnline);
      window.removeEventListener("focus", handleVisibleWake);
      document.removeEventListener("visibilitychange", handleVisibleWake);
    };
  }, [checkForUpdates]);

  const checkUpdatesManually = useCallback(() => {
    if (bootTimerRef.current !== null) {
      window.clearTimeout(bootTimerRef.current);
      bootTimerRef.current = null;
    }
    void checkForUpdates(false);
  }, [checkForUpdates]);

  return {
    version,
    rolling,
    stage,
    statusText,
    dlPct,
    progress,
    progressVisible,
    checking,
    swapKey,
    reloadState,
    versionLabel,
    fillRef,
    trackRef,
    checkUpdatesManually,
  };
}
