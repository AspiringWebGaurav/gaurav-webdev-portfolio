import type { Database } from "firebase-admin/database";
import { filterActiveNotices, normalizeNotices } from "@/lib/downex/notices";
import { normalizeAppMachinesMap, type EcosystemAppKey } from "./app-admin";

// Hobby Fluid Compute allows up to 300s maxDuration: rotating at 285s avoids
// unnecessary reconnect storms while maintaining a 15s shutdown safety buffer.
const STREAM_ROTATE_MS = 285_000;
const KEEPALIVE_INTERVAL_MS = 140_000;
const PRESENCE_STALE_MS = 1_800_000; // 30 minutes
const CHANNEL_ROTATION_LINGER_MS = 18_000;
const CLIENT_RETRY_MS = 15_000;
const ADMIN_RETRY_MS = 10_000;
const ADMIN_MACHINES_DEBOUNCE_MS = 1_500;
const MAX_PRESENCE_CACHE_ENTRIES = 512;

interface SharedChannel {
  lastSerialized: string | null;
  subscribers: Set<(serialized: string) => void>;
  detachTimer: ReturnType<typeof setTimeout> | null;
  debounceTimer: ReturnType<typeof setTimeout> | null;
  detach: () => void;
}

interface PresenceCacheEntry {
  lastSyncedAt: number;
  lastIp: string;
}

interface EcosystemSseGlobalState {
  sharedChannels: Map<string, SharedChannel>;
  presenceSyncCache: Map<string, PresenceCacheEntry>;
}

const sseGlobal = globalThis as unknown as {
  __gpEcosystemSseState?: EcosystemSseGlobalState;
};

const sseState: EcosystemSseGlobalState = sseGlobal.__gpEcosystemSseState ?? {
  sharedChannels: new Map<string, SharedChannel>(),
  presenceSyncCache: new Map<string, PresenceCacheEntry>(),
};
sseGlobal.__gpEcosystemSseState = sseState;

// Persist across route chunks in a warm Fluid container via globalThis
const { sharedChannels, presenceSyncCache } = sseState;

export function markClientPresenceSynced(
  rtdbBase: string,
  hwid: string,
  clientIp: string
): void {
  const presenceKey = `${rtdbBase}:${hwid}`;
  if (
    presenceSyncCache.size >= MAX_PRESENCE_CACHE_ENTRIES &&
    !presenceSyncCache.has(presenceKey)
  ) {
    const oldestKey = presenceSyncCache.keys().next().value;
    if (oldestKey) presenceSyncCache.delete(oldestKey);
  }
  presenceSyncCache.set(presenceKey, {
    lastSyncedAt: Date.now(),
    lastIp: clientIp || "unknown",
  });
}

function subscribeSharedRtdbPath(
  db: Database,
  channelKey: string,
  rtdbPath: string,
  serialize: (rawVal: unknown) => string,
  onData: (serialized: string) => void,
  debounceMs = 0
): (lingerMs?: number) => void {
  let channel = sharedChannels.get(channelKey);

  if (!channel) {
    const subscribers = new Set<(serialized: string) => void>();
    const ref = db.ref(rtdbPath);
    const createdChannel: SharedChannel = {
      lastSerialized: null,
      subscribers,
      detachTimer: null,
      debounceTimer: null,
      detach: () => {},
    };

    const flushSnapshot = (raw: unknown) => {
      try {
        const nextSerialized = serialize(raw);
        if (nextSerialized === createdChannel.lastSerialized) return;
        createdChannel.lastSerialized = nextSerialized;
        for (const cb of createdChannel.subscribers) {
          cb(nextSerialized);
        }
      } catch {
        // Ignore transient snapshot parse error
      }
    };

    const listener = ref.on("value", (snapshot) => {
      const raw = snapshot.exists() ? snapshot.val() : null;
      if (debounceMs > 0 && createdChannel.lastSerialized !== null) {
        if (createdChannel.debounceTimer !== null) {
          clearTimeout(createdChannel.debounceTimer);
        }
        createdChannel.debounceTimer = setTimeout(() => {
          createdChannel.debounceTimer = null;
          flushSnapshot(raw);
        }, debounceMs);
        return;
      }
      flushSnapshot(raw);
    });

    createdChannel.detach = () => {
      if (createdChannel.debounceTimer !== null) {
        clearTimeout(createdChannel.debounceTimer);
        createdChannel.debounceTimer = null;
      }
      try {
        ref.off("value", listener);
      } catch {}
    };

    sharedChannels.set(channelKey, createdChannel);
    channel = createdChannel;
  } else if (channel.detachTimer !== null) {
    clearTimeout(channel.detachTimer);
    channel.detachTimer = null;
  }

  channel.subscribers.add(onData);
  if (channel.lastSerialized !== null) {
    onData(channel.lastSerialized);
  }

  return (lingerMs = 0) => {
    const current = sharedChannels.get(channelKey);
    if (!current) return;
    current.subscribers.delete(onData);
    if (current.subscribers.size > 0) return;

    if (lingerMs <= 0) {
      if (current.detachTimer !== null) {
        clearTimeout(current.detachTimer);
        current.detachTimer = null;
      }
      sharedChannels.delete(channelKey);
      current.detach();
      return;
    }

    if (current.detachTimer === null) {
      current.detachTimer = setTimeout(() => {
        const latest = sharedChannels.get(channelKey);
        if (!latest || latest.subscribers.size > 0) return;
        sharedChannels.delete(channelKey);
        latest.detach();
      }, lingerMs);
    }
  };
}

const textEncoder = new TextEncoder();

export interface ClientSseOptions {
  hwid: string;
  rtdbBase: string;
  clientIp: string;
  corsHeaders?: Record<string, string>;
  includeMachineStatusEvent?: boolean;
  onSignalAbort: AbortSignal;
}

export function createAppClientSseResponse(
  db: Database | null,
  options: ClientSseOptions
): Response {
  const { hwid, rtdbBase, clientIp, corsHeaders, includeMachineStatusEvent = false, onSignalAbort } = options;
  let cleanup: (isRotation?: boolean) => void = () => {};

  const stream = new ReadableStream({
    start(controller) {
      let isClosed = false;

      const sendRaw = (chunk: string): boolean => {
        if (isClosed) return false;
        try {
          controller.enqueue(textEncoder.encode(chunk));
          return true;
        } catch {
          cleanup(false);
          return false;
        }
      };

      sendRaw(
        `retry: ${CLIENT_RETRY_MS}\nevent: connected\ndata: ${JSON.stringify({
          status: "connected",
          hwid,
          timestamp: Date.now(),
        })}\n\n`
      );

      if (!db) {
        sendRaw(`event: error\ndata: ${JSON.stringify({ error: "Database unavailable" })}\n\n`);
        return;
      }

      const directivePath = `${rtdbBase}/directives/${hwid}`;
      const machinePath = `${rtdbBase}/machines/${hwid}`;
      const noticesPath = `${rtdbBase}/notices`;
      const machineRef = db.ref(machinePath);
      const presenceKey = `${rtdbBase}:${hwid}`;

      const nowConnect = Date.now();
      const cachedPresence = presenceSyncCache.get(presenceKey);
      const needsPresenceCheck =
        !cachedPresence ||
        nowConnect - cachedPresence.lastSyncedAt >= PRESENCE_STALE_MS ||
        (clientIp && clientIp !== "unknown" && cachedPresence.lastIp !== clientIp);

      if (needsPresenceCheck) {
        machineRef
          .once("value")
          .then((snap) => {
            if (isClosed) return;
            const now = Date.now();
            const existing = (snap.val() || {}) as Record<string, unknown>;
            const existingLastSeen = Number(existing.last_seen || 0);
            const resolvedIp =
              clientIp && clientIp !== "unknown"
                ? clientIp
                : (existing.last_ip as string | undefined) || "unknown";

            markClientPresenceSynced(rtdbBase, hwid, resolvedIp);

            const alreadyFresh =
              existing.hwid === hwid &&
              typeof existing.version === "string" &&
              existing.version.length > 0 &&
              typeof existing.os === "string" &&
              existing.os.length > 0 &&
              typeof existing.first_seen === "number" &&
              existing.first_seen > 0 &&
              existing.is_connected === true &&
              existing.last_ip === resolvedIp &&
              now - existingLastSeen < PRESENCE_STALE_MS;

            if (alreadyFresh) return;

            return machineRef.update({
              hwid,
              version: typeof existing.version === "string" && existing.version ? existing.version : "0.0.1",
              os: typeof existing.os === "string" && existing.os ? existing.os : "Windows 11 x64",
              first_seen:
                typeof existing.first_seen === "number" && existing.first_seen > 0
                  ? existing.first_seen
                  : now,
              last_seen: now,
              last_ip: resolvedIp,
              is_banned: existing.is_banned === true,
              is_connected: true,
            });
          })
          .catch(() => {});
      }

      let lastDirectiveJson = "";
      const unsubDirective = subscribeSharedRtdbPath(
        db,
        `client-directive:${directivePath}`,
        directivePath,
        (rawVal) => (rawVal && typeof rawVal === "object" ? JSON.stringify(rawVal) : ""),
        (jsonVal) => {
          if (isClosed || !jsonVal || jsonVal === lastDirectiveJson) return;
          lastDirectiveJson = jsonVal;
          sendRaw(`event: directive\ndata: ${jsonVal}\n\n`);
        }
      );

      let lastStatusJson = "";
      const unsubMachine = includeMachineStatusEvent
        ? subscribeSharedRtdbPath(
            db,
            `client-status:${machinePath}`,
            machinePath,
            (rawVal) => {
              if (!rawVal || typeof rawVal !== "object") return "";
              const val = rawVal as Record<string, unknown>;
              return JSON.stringify({
                hwid,
                is_banned: val.is_banned === true,
                reason: typeof val.ban_reason === "string" ? val.ban_reason : undefined,
              });
            },
            (statusPayload) => {
              if (isClosed || !statusPayload || statusPayload === lastStatusJson) return;
              lastStatusJson = statusPayload;
              sendRaw(`event: status\ndata: ${statusPayload}\n\n`);
            }
          )
        : () => {};

      let isInitialNoticesPush = true;
      let lastClientNoticesSig = "";
      const unsubscribeNotices = subscribeSharedRtdbPath(
        db,
        `client-notices:${noticesPath}`,
        noticesPath,
        (rawVal) => {
          const notices = filterActiveNotices(normalizeNotices((rawVal || {}) as Record<string, unknown>));
          return JSON.stringify(notices);
        },
        (serializedNotices) => {
          if (isClosed) return;
          if (!isInitialNoticesPush && serializedNotices === lastClientNoticesSig) return;
          lastClientNoticesSig = serializedNotices;
          const payload = `{"notices":${serializedNotices},"is_initial":${isInitialNoticesPush},"timestamp":${Date.now()}}`;
          isInitialNoticesPush = false;
          sendRaw(`event: notices\ndata: ${payload}\n\n`);
        }
      );

      const keepaliveInterval = setInterval(() => {
        if (isClosed) return;
        sendRaw(": keepalive\n\n");
      }, KEEPALIVE_INTERVAL_MS);

      const rotateTimer = setTimeout(() => {
        cleanup(true);
      }, STREAM_ROTATE_MS);

      cleanup = (isRotation = false) => {
        if (isClosed) return;
        isClosed = true;
        clearInterval(keepaliveInterval);
        clearTimeout(rotateTimer);
        onSignalAbort.removeEventListener("abort", handleAbort);

        // Retain shared RTDB channels briefly only on planned rotation; detach immediately on client exit
        const lingerMs = isRotation ? CHANNEL_ROTATION_LINGER_MS : 0;
        unsubDirective(lingerMs);
        unsubMachine(lingerMs);
        unsubscribeNotices(lingerMs);

        if (!isRotation) {
          presenceSyncCache.delete(presenceKey);
          machineRef
            .update({
              hwid,
              is_connected: false,
              last_seen: Date.now(),
            })
            .catch(() => {});
        } else {
          try {
            controller.enqueue(textEncoder.encode(`retry: ${CLIENT_RETRY_MS}\n\n`));
          } catch {}
        }

        try {
          controller.close();
        } catch {}
      };

      const handleAbort = () => cleanup(false);
      onSignalAbort.addEventListener("abort", handleAbort, { once: true });
      if (onSignalAbort.aborted) {
        cleanup(false);
      }
    },
    cancel() {
      cleanup(false);
    },
  });

  return new Response(stream, {
    headers: {
      ...(corsHeaders || {}),
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export function createAppAdminSseResponse(
  db: Database | null,
  options: {
    appKey: EcosystemAppKey;
    rtdbBase: string;
    onSignalAbort: AbortSignal;
  }
): Response {
  const { appKey, rtdbBase, onSignalAbort } = options;
  let cleanup: (isRotation?: boolean) => void = () => {};

  const stream = new ReadableStream({
    start(controller) {
      let isClosed = false;

      const sendRaw = (chunk: string): boolean => {
        if (isClosed) return false;
        try {
          controller.enqueue(textEncoder.encode(chunk));
          return true;
        } catch {
          cleanup(false);
          return false;
        }
      };

      sendRaw(
        `retry: ${ADMIN_RETRY_MS}\nevent: connected\ndata: ${JSON.stringify({
          status: "connected",
          timestamp: Date.now(),
        })}\n\n`
      );

      if (!db) {
        sendRaw(`event: error\ndata: ${JSON.stringify({ error: "Database unavailable" })}\n\n`);
        return;
      }

      const machinesPath = `${rtdbBase}/machines`;
      const noticesPath = `${rtdbBase}/notices`;

      let lastMachinesSig = "";
      const unsubMachines = subscribeSharedRtdbPath(
        db,
        `admin-machines:${appKey}:${machinesPath}`,
        machinesPath,
        (rawVal) => {
          const map = (rawVal || {}) as Record<string, Record<string, unknown>>;
          const machines = normalizeAppMachinesMap(appKey, map);
          return JSON.stringify({ count: machines.length, machines });
        },
        (serialized) => {
          if (isClosed || serialized === lastMachinesSig) return;
          lastMachinesSig = serialized;
          sendRaw(`event: machines\ndata: ${serialized}\n\n`);
        },
        ADMIN_MACHINES_DEBOUNCE_MS
      );

      let lastNoticesSig = "";
      const unsubNotices = subscribeSharedRtdbPath(
        db,
        `admin-notices:${noticesPath}`,
        noticesPath,
        (rawVal) => {
          const rawMap = (rawVal || {}) as Record<string, unknown>;
          const notices = normalizeNotices(rawMap);
          return JSON.stringify({ count: notices.length, notices });
        },
        (serialized) => {
          if (isClosed || serialized === lastNoticesSig) return;
          lastNoticesSig = serialized;
          sendRaw(`event: notices\ndata: ${serialized}\n\n`);
        }
      );

      const keepaliveInterval = setInterval(() => {
        if (isClosed) return;
        sendRaw(": keepalive\n\n");
      }, KEEPALIVE_INTERVAL_MS);

      const rotateTimer = setTimeout(() => {
        cleanup(true);
      }, STREAM_ROTATE_MS);

      cleanup = (isRotation = false) => {
        if (isClosed) return;
        isClosed = true;
        clearInterval(keepaliveInterval);
        clearTimeout(rotateTimer);
        onSignalAbort.removeEventListener("abort", handleAbort);
        const lingerMs = isRotation ? CHANNEL_ROTATION_LINGER_MS : 0;
        unsubMachines(lingerMs);
        unsubNotices(lingerMs);
        try {
          controller.close();
        } catch {}
      };

      const handleAbort = () => cleanup(false);
      onSignalAbort.addEventListener("abort", handleAbort, { once: true });
      if (onSignalAbort.aborted) {
        cleanup(false);
      }
    },
    cancel() {
      cleanup(false);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
