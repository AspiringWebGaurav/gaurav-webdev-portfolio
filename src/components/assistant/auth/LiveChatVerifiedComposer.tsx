"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  IoCheckmarkCircle,
  IoLockClosedOutline,
  IoTimeOutline,
  IoSparkles,
  IoChevronDown,
} from "react-icons/io5";
import { BsLightningChargeFill } from "react-icons/bs";
import { CgSpinner } from "react-icons/cg";

import { useChatAutoScroll } from "@/components/chat/useChatAutoScroll";
import {
  ChatThreadMessage,
  ChatThreadStatusCard,
} from "@/components/ui/chat-thread";
import { ChatComposerInput } from "@/components/ui/chat-composer";

interface ChatMessage {
  id: string;
  sender: "gaurav" | "visitor" | "user";
  senderName?: string;
  text: string;
  createdAt?: string;
  timestamp?: string;
}

type DeliveryStage = "idle" | "sending" | "notifying" | "notified";

const PAGE_SIZE = 15;

interface LiveChatVerifiedComposerProps {
  name: string;
  email: string;
  onBack: () => void;
  onSignOut?: () => void;
}

export const LiveChatVerifiedComposer: React.FC<LiveChatVerifiedComposerProps> = ({
  name,
  email,
  onSignOut,
}) => {
  const firstName = name.split(" ")[0] || name || "there";

  const welcomeMessage: ChatMessage = useMemo(
    () => ({
      id: "msg_welcome",
      sender: "gaurav",
      senderName: "Gaurav Patil",
      text: `Hi ${firstName}! Welcome to my direct channel.\n\nFeel free to share any engineering opportunity, project inquiry, or question. Messages sent here are routed to me with high priority.\n\nI will follow up shortly — you'll see my reply in this conversation and receive an instant email notification at ${email}.`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }),
    [firstName, email]
  );

  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isVisitorLocked, setIsVisitorLocked] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [deliveryStage, setDeliveryStage] = useState<DeliveryStage>("idle");
  const [sendError, setSendError] = useState<string | null>(null);
  const [isCircuitBroken, setIsCircuitBroken] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const timersRef = useRef<NodeJS.Timeout[]>([]);
  const consecutiveErrorsRef = useRef(0);
  const isIdleRef = useRef(false);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);

  const serverMessages = useMemo(
    () => messages.filter((m) => m.id !== "msg_welcome"),
    [messages]
  );
  const totalServerMessages = serverMessages.length;
  const hasOlderMessages = totalServerMessages > visibleLimit;
  const remainingOlderCount = Math.max(0, totalServerMessages - visibleLimit);

  const displayedMessages = useMemo(() => {
    if (!hasOlderMessages) {
      return [welcomeMessage, ...serverMessages];
    }
    return serverMessages.slice(-visibleLimit);
  }, [hasOlderMessages, welcomeMessage, serverMessages, visibleLimit]);

  const {
    scrollContainerRef,
    messagesContentRef,
    composerContainerRef,
    handleScroll,
    scrollToLatest,
    prepareHistoryPrepend,
    finishHistoryPrepend,
    showScrollBottom,
    hasNewMessageBelow,
  } = useChatAutoScroll({
    conversationKey: email || "live_chat_visitor",
    messages: displayedMessages,
    adminSender: "gaurav",
    visitorSender: "visitor",
    bottomTolerance: 28,
    nearBottomThreshold: 100,
    isOpen: true,
  });

  const handleLoadOlderMessages = () => {
    if (isLoadingOlder || !hasOlderMessages) return;
    setIsLoadingOlder(true);

    const snapshot = prepareHistoryPrepend();

    const timerId = setTimeout(() => {
      setVisibleLimit((prev) => Math.min(prev + PAGE_SIZE, totalServerMessages));
      setIsLoadingOlder(false);
      finishHistoryPrepend(snapshot);
    }, 120);

    timersRef.current.push(timerId);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      abortControllerRef.current?.abort();
      broadcastRef.current?.close();
    };
  }, []);

  const resetIdleState = useCallback(() => {
    isIdleRef.current = false;
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      isIdleRef.current = true;
    }, 10 * 60 * 1000);
  }, []);

  const fetchMessages = useCallback(
    async (isManualRetry = false) => {
      if (isManualRetry) {
        consecutiveErrorsRef.current = 0;
        setIsCircuitBroken(false);
      }

      try {
        abortControllerRef.current?.abort();
        abortControllerRef.current = new AbortController();

        const res = await fetch("/api/assistant/chat/messages", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          signal: abortControllerRef.current.signal,
        });

        if (res.status === 401) {
          onSignOut?.();
          return;
        }

        const data = await res.json();
        if (res.ok && data.ok) {
          consecutiveErrorsRef.current = 0;
          if (isCircuitBroken) setIsCircuitBroken(false);

          const locked = data.isVisitorLocked === true;
          setIsVisitorLocked(locked);

          setDeliveryStage((prev) => {
            if (locked && prev === "idle") return "notified";
            if (!locked) return "idle";
            return prev;
          });

          if (Array.isArray(data.messages) && data.messages.length > 0) {
            const serverMsgs: ChatMessage[] = data.messages.map(
              (m: {
                id: string;
                sender: "visitor" | "gaurav";
                senderName?: string;
                text: string;
                createdAt?: string;
              }) => ({
                id: m.id,
                sender: m.sender,
                senderName: m.senderName,
                text: m.text,
                timestamp: m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              })
            );

            setMessages([welcomeMessage, ...serverMsgs]);
          }
        } else {
          throw new Error(data.message || "Failed to sync");
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        consecutiveErrorsRef.current += 1;
        if (consecutiveErrorsRef.current >= 5) {
          setIsCircuitBroken(true);
        }
      }
    },
    [welcomeMessage, isCircuitBroken, onSignOut]
  );

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    resetIdleState();
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 140)}px`;
    }
  };

  useEffect(() => {
    const handleRefresh = () => {
      fetchMessages(true);
    };

    window.addEventListener("refresh-live-chat-transcript", handleRefresh);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        broadcastRef.current?.close();
        bc = new BroadcastChannel("live_chat_transcript_sync");
        broadcastRef.current = bc;
        bc.onmessage = (event) => {
          if (event.data?.type === "REFRESH_TRANSCRIPT") {
            fetchMessages(true);
          }
        };
      } catch {
        // Safe fallback
      }
    }

    return () => {
      window.removeEventListener("refresh-live-chat-transcript", handleRefresh);
      if (bc) {
        bc.close();
        if (broadcastRef.current === bc) {
          broadcastRef.current = null;
        }
      }
    };
  }, [fetchMessages]);

  const lockStartedAtRef = useRef<number | null>(null);
  const lastWakeFetchAtRef = useRef<number>(0);
  const [isSessionPaused, setIsSessionPaused] = useState(false);

  // Smart visibility-aware polling scheduler (strictly paused when hidden)
  useEffect(() => {
    resetIdleState();

    let timeoutId: NodeJS.Timeout | null = null;
    let sessionPauseTimer: NodeJS.Timeout | null = null;
    let isDisposed = false;

    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      queueMicrotask(() => {
        if (!isDisposed) {
          void fetchMessages();
        }
      });
    }

    const armSessionPauseTimer = () => {
      if (sessionPauseTimer) clearTimeout(sessionPauseTimer);
      sessionPauseTimer = setTimeout(() => {
        setIsSessionPaused(true);
      }, 25 * 60 * 1000);
    };

    armSessionPauseTimer();

    const scheduleNextPoll = () => {
      if (isDisposed) return;

      if (
        consecutiveErrorsRef.current >= 5 ||
        document.visibilityState !== "visible" ||
        isSessionPaused
      ) {
        return;
      }

      let delayMs = 15000;

      if (isVisitorLocked) {
        if (!lockStartedAtRef.current) lockStartedAtRef.current = Date.now();
        const waitingMs = Date.now() - lockStartedAtRef.current;

        if (waitingMs < 2 * 60 * 1000) {
          delayMs = 5000;
        } else if (waitingMs < 8 * 60 * 1000) {
          delayMs = 8000;
        } else if (waitingMs < 20 * 60 * 1000) {
          delayMs = 15000;
        } else {
          delayMs = 30000;
        }
      } else {
        lockStartedAtRef.current = null;
        delayMs = isIdleRef.current ? 30000 : 15000;
      }

      if (consecutiveErrorsRef.current === 1) delayMs = Math.max(delayMs, 8000);
      else if (consecutiveErrorsRef.current >= 2) delayMs = Math.max(delayMs, 16000);

      timeoutId = setTimeout(async () => {
        if (!isDisposed && document.visibilityState === "visible" && !isSessionPaused) {
          await fetchMessages();
          scheduleNextPoll();
        }
      }, delayMs);
    };

    scheduleNextPoll();

    const handleVisibilityChange = () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (document.visibilityState === "visible" && !isSessionPaused) {
        resetIdleState();
        armSessionPauseTimer();
        const now = Date.now();
        if (now - lastWakeFetchAtRef.current >= 8000) {
          lastWakeFetchAtRef.current = now;
          void fetchMessages(true);
        }
        scheduleNextPoll();
      }
    };

    const handleOnline = () => {
      if (!isSessionPaused && document.visibilityState === "visible") {
        const now = Date.now();
        if (now - lastWakeFetchAtRef.current >= 8000) {
          lastWakeFetchAtRef.current = now;
          void fetchMessages(true);
        }
        scheduleNextPoll();
      }
    };

    const handleUserActivity = () => {
      resetIdleState();
      armSessionPauseTimer();
      if (isSessionPaused && document.visibilityState === "visible") {
        setIsSessionPaused(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleOnline);
    window.addEventListener("pointerdown", handleUserActivity, { passive: true });
    window.addEventListener("keydown", handleUserActivity, { passive: true });

    return () => {
      isDisposed = true;
      if (timeoutId) clearTimeout(timeoutId);
      if (sessionPauseTimer) clearTimeout(sessionPauseTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("pointerdown", handleUserActivity);
      window.removeEventListener("keydown", handleUserActivity);
    };
  }, [fetchMessages, resetIdleState, isVisitorLocked, isSessionPaused]);

  const handleSendMessage = async () => {
    const trimmed = inputText.trim();
    if (!trimmed || isSending || isVisitorLocked) return;

    setSendError(null);
    setIsSending(true);
    setDeliveryStage("sending");

    const tempId = `usr_${Date.now()}`;
    const optimisticMsg: ChatMessage = {
      id: tempId,
      sender: "visitor",
      senderName: name,
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setInputText("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }
    setIsVisitorLocked(true);

    try {
      const res = await fetch("/api/assistant/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSendError(data.message || "Failed to deliver message. Please try again.");
        setIsVisitorLocked(false);
        setDeliveryStage("idle");
      } else {
        setDeliveryStage("notifying");
        const timerId = setTimeout(() => {
          setDeliveryStage("notified");
        }, 1200);
        timersRef.current.push(timerId);

        broadcastRef.current?.postMessage({
          type: "REFRESH_TRANSCRIPT",
          threadId: data.thread?.id,
        });
      }
    } catch {
      setSendError("Network error. Please check your connection.");
      setIsVisitorLocked(false);
      setDeliveryStage("idle");
    } finally {
      setIsSending(false);
      fetchMessages();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full w-full bg-transparent relative overflow-hidden select-none min-w-0">
      {/* 1. Message Transcript */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3.5 sm:px-4 py-3.5 sm:py-4 space-y-3.5 sm:space-y-4 min-h-0 select-text overscroll-contain touch-pan-y"
      >
        <div ref={messagesContentRef} className="space-y-3.5 sm:space-y-4">
          {hasOlderMessages ? (
            <div className="flex flex-col items-center justify-center pb-2 animate-in fade-in duration-150">
              <button
                type="button"
                onClick={handleLoadOlderMessages}
                disabled={isLoadingOlder}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#1a1917] hover:bg-[#24221f] border border-[#2c2a27] text-[#ece6d8] text-[11px] font-medium transition-all cursor-pointer active:scale-95 disabled:opacity-50 touch-manipulation"
              >
                {isLoadingOlder ? (
                  <>
                    <CgSpinner className="w-3.5 h-3.5 animate-spin text-[#ff4d1f]" />
                    <span>Loading older history...</span>
                  </>
                ) : (
                  <>
                    <IoTimeOutline className="w-3.5 h-3.5 text-[#a7a194]" />
                    <span>Load older messages ({remainingOlderCount} earlier)</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-2.5 text-center space-y-1 border-b border-[#2c2a27]/80 mb-2">
              <div className="w-6 h-6 rounded-full bg-[#ff4d1f]/12 border border-[#ff4d1f]/30 flex items-center justify-center text-[#ff4d1f]">
                <IoSparkles className="w-3 h-3" />
              </div>
              <p className="text-[11px] font-semibold text-[#ece6d8] tracking-tight">
                Beginning of Direct Channel
              </p>
              <p className="text-[10px] text-[#a7a194] font-mono">
                Verified channel with Gaurav Patil
              </p>
            </div>
          )}

          {displayedMessages.map((msg, index) => {
            const isUser = msg.sender === "user" || msg.sender === "visitor";
            const isLatestVisitorMsg = isUser && index === displayedMessages.length - 1;

            return (
              <ChatThreadMessage
                key={msg.id}
                role={isUser ? "user" : "assistant"}
                avatarText={isUser ? name.slice(0, 2).toUpperCase() || "ME" : "GP"}
                timestamp={msg.timestamp}
                footer={
                  <>
                    {!isUser && msg.id !== "msg_welcome" && (
                      <div className="flex items-center justify-start pl-9 sm:pl-10">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-emerald-300 text-[11px] font-medium">
                          <IoCheckmarkCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Gaurav replied &bull; {msg.timestamp}</span>
                        </div>
                      </div>
                    )}

                    {isLatestVisitorMsg && isVisitorLocked && (
                      <ChatThreadStatusCard
                        label={
                          deliveryStage === "sending"
                            ? "Routing to Gaurav"
                            : deliveryStage === "notifying"
                              ? "Sending priority alert"
                              : "Direct alert delivered"
                        }
                        done={deliveryStage === "notified"}
                        className="ml-auto mr-9 sm:mr-10"
                      />
                    )}
                  </>
                }
              >
                {msg.text}
              </ChatThreadMessage>
            );
          })}

          {isCircuitBroken && (
            <div className="flex items-center justify-center p-2">
              <button
                type="button"
                onClick={() => fetchMessages(true)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full bg-amber-500/12 border border-amber-500/30 text-amber-300 text-[11px] font-medium hover:bg-amber-500/20 transition-colors cursor-pointer touch-manipulation"
              >
                <span>Connection paused &bull; Tap to reconnect</span>
              </button>
            </div>
          )}

          {isSessionPaused && (
            <div className="flex items-center justify-center p-2">
              <button
                type="button"
                onClick={() => {
                  setIsSessionPaused(false);
                  fetchMessages(true);
                }}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#1a1917] border border-[#2c2a27] text-[#ece6d8] text-[11px] font-medium hover:border-[#ff4d1f]/50 transition-colors cursor-pointer touch-manipulation"
              >
                <span>Live sync paused &bull; Tap to resume</span>
              </button>
            </div>
          )}

          {sendError && (
            <div className="p-2.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-300 text-xs text-center">
              {sendError}
            </div>
          )}
        </div>
      </div>

      {/* Floating Scroll to Bottom Jump Button */}
      {(showScrollBottom || hasNewMessageBelow) && (
        <button
          type="button"
          onClick={() => scrollToLatest("smooth", "latest-button")}
          className={`group absolute right-3.5 sm:right-4 bottom-[4.75rem] sm:bottom-[5rem] z-30 flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-full text-[11px] font-semibold tracking-tight transition-all duration-200 active:scale-95 cursor-pointer select-none touch-manipulation ${
            hasNewMessageBelow
              ? "bg-[#ff4d1f] text-[#141414] shadow-[0_8px_24px_rgba(255,77,31,0.4)] border border-[#ff4d1f]"
              : "bg-[#1a1917]/95 backdrop-blur-md text-[#ece6d8] border border-[#2c2a27] shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:border-[#ff4d1f]/60 hover:text-[#ff4d1f]"
          }`}
          aria-label="Scroll to latest message"
        >
          {hasNewMessageBelow ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#141414] opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#141414]" />
              </span>
              <span>New message</span>
              <IoChevronDown className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              <BsLightningChargeFill className="w-2.5 h-2.5 text-[#ff4d1f]" />
              <span>Latest</span>
              <IoChevronDown className="w-3.5 h-3.5 text-[#ff4d1f]" />
            </>
          )}
        </button>
      )}

      {/* 2. Auto-Expanding Input Bar / Turn-Locked State */}
      <div
        ref={composerContainerRef}
        className="p-3 sm:p-3.5 bg-[#141414]/90 border-t border-[#2c2a27] shrink-0 select-none pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        {isVisitorLocked ? (
          <div className="w-full py-3 px-4 rounded-2xl bg-[#1a1917] border border-[#2c2a27] flex items-center justify-between gap-3 text-[#a7a194]">
            <div className="flex items-center gap-2 text-xs font-medium min-w-0">
              <IoLockClosedOutline className="w-4 h-4 text-[#ff4d1f] shrink-0" />
              <span className="truncate">Awaiting Gaurav&apos;s reply...</span>
            </div>
            <span className="text-[10px] font-mono text-[#a7a194] bg-[#141414] border border-[#2c2a27] px-2 py-0.5 rounded-md shrink-0">
              Turn Locked
            </span>
          </div>
        ) : (
          <ChatComposerInput
            inputRef={inputRef}
            value={inputText}
            onChange={handleTextareaChange}
            onValueChange={setInputText}
            onKeyDown={handleKeyDown}
            onSubmit={handleSendMessage}
            sending={isSending}
            placeholder="Write a message to Gaurav..."
          />
        )}
      </div>
    </div>
  );
};
