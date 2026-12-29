"use client";

import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  IoArrowBack,
  IoChatbubblesOutline,
  IoOpenOutline,
  IoRefreshOutline,
  IoSparkles,
} from "react-icons/io5";
import { ChatThreadMessage } from "@/components/ui/chat-thread";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { EXPERIENCE_ROWS, FAQ_ENTRIES, SITE_META } from "@/data/portfolio";
import type { AssistantViewProps } from "./types";

type TopicId = "all" | "stack" | "projects" | "hiring" | "availability";

interface PresetQuestion {
  id: string;
  topic: Exclude<TopicId, "all">;
  question: string;
  answer: string;
  cta?: {
    label: string;
    href: string;
  };
}

const TOPICS: Array<{ id: TopicId; label: string }> = [
  { id: "all", label: "All" },
  { id: "stack", label: "Stack" },
  { id: "projects", label: "Projects" },
  { id: "hiring", label: "Hiring" },
  { id: "availability", label: "Availability" },
];

const PRESET_QUESTIONS: PresetQuestion[] = [
  {
    id: FAQ_ENTRIES[0].id,
    topic: "stack",
    question: FAQ_ENTRIES[0].question,
    answer: FAQ_ENTRIES[0].answer,
    cta: { label: "View all 21 projects", href: "/projects" },
  },
  {
    id: FAQ_ENTRIES[1].id,
    topic: "availability",
    question: FAQ_ENTRIES[1].question,
    answer: FAQ_ENTRIES[1].answer,
    cta: { label: "Open Contact Portal", href: SITE_META.contactPortalUrl },
  },
  {
    id: "exp_summary",
    topic: "hiring",
    question: "Where do you currently work and what's your experience?",
    answer: `${EXPERIENCE_ROWS[0].roleMeta} at ${EXPERIENCE_ROWS[0].firstHalf} — ${EXPERIENCE_ROWS[0].summary} Previously completed ${EXPERIENCE_ROWS[3].summary}`,
    cta: { label: "Open Resume Portal", href: SITE_META.resumePortalUrl },
  },
  {
    id: FAQ_ENTRIES[2].id,
    topic: "projects",
    question: FAQ_ENTRIES[2].question,
    answer: FAQ_ENTRIES[2].answer,
    cta: { label: "Explore GPOPS Apps", href: SITE_META.appsDirectoryUrl },
  },
  {
    id: FAQ_ENTRIES[3].id,
    topic: "hiring",
    question: FAQ_ENTRIES[3].question,
    answer: FAQ_ENTRIES[3].answer,
  },
  {
    id: FAQ_ENTRIES[4].id,
    topic: "hiring",
    question: FAQ_ENTRIES[4].question,
    answer: FAQ_ENTRIES[4].answer,
    cta: { label: "Open Resume Portal", href: SITE_META.resumePortalUrl },
  },
  {
    id: FAQ_ENTRIES[5].id,
    topic: "projects",
    question: FAQ_ENTRIES[5].question,
    answer: FAQ_ENTRIES[5].answer,
    cta: { label: "Inspect GitHub", href: SITE_META.githubUrl },
  },
];

export const AssistantQuestionsView: React.FC<AssistantViewProps> = ({
  onBack,
  onNavigate,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeTopic, setActiveTopic] = useState<TopicId>("all");
  const [history, setHistory] = useState<PresetQuestion[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const latestPairRef = useRef<HTMLDivElement | null>(null);

  const filteredQuestions = useMemo(() => {
    const base =
      activeTopic === "all"
        ? PRESET_QUESTIONS
        : PRESET_QUESTIONS.filter((item) => item.topic === activeTopic);
    const askedIds = new Set(history.map((h) => h.id));
    return base.filter((item) => !askedIds.has(item.id));
  }, [activeTopic, history]);

  const handleAsk = (item: PresetQuestion) => {
    setHistory((prev) => [...prev, item]);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (latestPairRef.current) {
          latestPairRef.current.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "start",
          });
        }
      });
    });
  };

  const handleReset = () => {
    setHistory([]);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  return (
    <div
      data-lenis-prevent
      className="flex h-full w-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden text-left select-none"
    >
      {/* Top Topic Filter Bar */}
      <div className="shrink-0 border-b border-[#2c2a27]/80 px-3.5 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {TOPICS.map((topic) => {
            const active = activeTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setActiveTopic(topic.id)}
                className={`min-h-[34px] cursor-pointer touch-manipulation rounded-full border px-3 text-[11px] font-medium transition-all sm:min-h-[30px] ${
                  active
                    ? "border-[#ff4d1f] bg-[#ff4d1f] text-[#141414] font-semibold"
                    : "border-[#2c2a27] bg-[#1a1917] text-[#a7a194] hover:border-[#ff4d1f]/50 hover:text-[#ece6d8]"
                }`}
              >
                {topic.label}
              </button>
            );
          })}
          {history.length > 0 ? (
            <button
              type="button"
              onClick={handleReset}
              className="ml-auto inline-flex min-h-[34px] cursor-pointer touch-manipulation items-center gap-1 rounded-full border border-[#2c2a27] px-2.5 text-[10.5px] font-medium text-[#a7a194] transition-colors hover:border-[#ff4d1f]/50 hover:text-[#ece6d8] sm:min-h-[30px]"
              aria-label="Reset conversation"
            >
              <IoRefreshOutline className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Scrollable Chat Thread Body */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3.5 py-3.5 space-y-3.5 sm:px-4 sm:py-4"
      >
        {/* Welcome prompt bubble */}
        <ChatThreadMessage role="assistant" avatarText="GP">
          Tap any question below for an instant answer straight from my portfolio —
          no waiting or sign-in needed.
        </ChatThreadMessage>

        {/* Asked Q&A Pairs */}
        <AnimatePresence initial={false}>
          {history.map((item, idx) => (
            <div
              key={item.id}
              ref={idx === history.length - 1 ? latestPairRef : undefined}
              className="space-y-2.5 scroll-mt-3"
            >
              <ChatThreadMessage role="user" avatarText="YOU">
                {item.question}
              </ChatThreadMessage>

              <ChatThreadMessage
                role="assistant"
                avatarText="GP"
                footer={
                  item.cta ? (
                    <div className="pl-9 sm:pl-10">
                      <NewTabLink
                        href={item.cta.href}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#2c2a27] bg-[#1a1917] px-3.5 text-[11px] font-semibold text-[#ece6d8] transition-colors hover:border-[#ff4d1f]/60 hover:text-[#ff4d1f]"
                      >
                        <span>{item.cta.label}</span>
                        <IoOpenOutline className="h-3 w-3 text-[#ff4d1f]" />
                      </NewTabLink>
                    </div>
                  ) : null
                }
              >
                {item.answer}
              </ChatThreadMessage>
            </div>
          ))}
        </AnimatePresence>

        {/* Remaining Suggested Question Chips */}
        {filteredQuestions.length > 0 ? (
          <div className="space-y-2 pt-1">
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#a7a194]">
              <IoSparkles className="h-3 w-3 text-[#ff4d1f]" />
              {history.length === 0 ? "Suggested questions" : "Ask another question"}
            </p>
            <div className="space-y-1.5">
              {filteredQuestions.map((item, idx) => (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => handleAsk(item)}
                  initial={
                    prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: prefersReducedMotion ? 0 : Math.min(idx * 0.03, 0.15),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center justify-between gap-2.5 rounded-xl border border-[#2c2a27] bg-[#1a1917]/85 px-3.5 py-2.5 text-left text-xs leading-snug text-[#ece6d8] transition-all hover:border-[#ff4d1f]/60 hover:bg-[#1f1d1a] active:scale-[0.99]"
                >
                  <span className="min-w-0 flex-1 break-words">{item.question}</span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-mono text-[11px] text-[#ff4d1f]"
                  >
                    +
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[#2c2a27] bg-[#1a1917]/60 px-3.5 py-3 text-center text-xs text-[#a7a194]">
            You&apos;ve explored all questions in this topic. Reset to browse again or
            start a live chat!
          </div>
        )}
      </div>

      {/* Bottom Sticky Actions */}
      <div className="shrink-0 border-t border-[#2c2a27] bg-[#141414]/92 px-3.5 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[42px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full border border-[#2c2a27] bg-[#1a1917] px-3.5 text-xs font-medium text-[#ece6d8] transition-colors hover:border-[#ff4d1f]/50 hover:text-[#ff4d1f]"
          >
            <IoArrowBack className="h-3.5 w-3.5" />
            <span>Menu</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("chat")}
            className="inline-flex min-h-[42px] flex-1 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full bg-[#ff4d1f] px-4 text-xs font-semibold uppercase tracking-[0.05em] text-[#141414] transition-opacity hover:opacity-90"
          >
            <IoChatbubblesOutline className="h-4 w-4" />
            <span>Ask Gaurav Live</span>
          </button>
        </div>
      </div>
    </div>
  );
};
