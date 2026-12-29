"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Columns2,
  Copy,
  Monitor,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import {
  MONITORED_EMAIL_ALIASES,
  buildDirectEmailAutoReplyEmail,
  buildLiveChatReplyPreviewEmail,
  buildOwnerNotificationEmail,
  buildSecurityOtpPreviewEmail,
  buildVisitorAutoReplyEmail,
  type MonitoredEmailAlias,
} from "@/lib/contact/email-templates";
import { buildHardenedAppsScriptCode } from "@/lib/contact/google-apps-script";
import { GmailFrame } from "@/components/email-studio/gmail-frame";

type TemplateId = "auto-reply" | "owner-alert" | "direct-email" | "security-otp" | "live-chat";
type EditorTab = "fields" | "html" | "text" | "gas";
type ViewportMode = "desktop" | "mobile" | "both";

interface EmailRuleCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

const SHORT_PRESET = {
  name: "Alex Rivera",
  email: "alex.rivera@studio-north.io",
  topic: "Web Platform / MVP",
  requestId: "req_7f3a9c12",
  brief:
    "Looking to ship a fast Next.js client portal with role-based auth and clean typography by late January. Open to a weekend kickoff call.",
};

const LONG_PRESET = {
  name: "Priya Deshmukh",
  email: "priya.deshmukh@acme-systems.co",
  topic: "Desktop App (Rust / Tauri)",
  requestId: "req_9b42e1d0",
  brief:
    "We need a lightweight Windows desktop companion utility built with Tauri and Rust for our internal QA team. Key requirements include silent tray operation, offline SQLite caching, instant startup under 1s, and a clean light/dark theme toggle with zero telemetry. Timeline is flexible over the next 6–8 weeks.",
};

function lintEmailHtml(html: string): {
  bytes: number;
  checks: EmailRuleCheck[];
} {
  const bytes = new TextEncoder().encode(html).length;
  const kb = (bytes / 1024).toFixed(1);

  const hasScript = /<script[\s>]/i.test(html);
  const hasExternalCss = /<link[^>]+rel=["']?stylesheet/i.test(html);
  const hasViewportVh = /min-height\s*:\s*\d+d?vh/i.test(html);
  const hasPositionFixedOrAbs = /position\s*:\s*(fixed|absolute)/i.test(html);
  const hasFlexOrGrid = /display\s*:\s*(flex|inline-flex|grid|inline-grid)/i.test(html);
  const hasTablePresentation = /<table[^>]+role=["']?presentation/i.test(html);

  return {
    bytes,
    checks: [
      {
        id: "gmail-size",
        label: `Size ${kb} KB / 102 KB`,
        passed: bytes <= 102 * 1024,
        detail: bytes <= 102 * 1024 ? "Under Gmail clip limit" : "Exceeds Gmail 102 KB clip limit",
      },
      {
        id: "no-script",
        label: "No <script>",
        passed: !hasScript,
        detail: hasScript ? "Blocked by all email clients" : "Safe",
      },
      {
        id: "no-ext-css",
        label: "Inline CSS only",
        passed: !hasExternalCss,
        detail: hasExternalCss ? "Remove external stylesheet links" : "Safe",
      },
      {
        id: "no-vh",
        label: "No 100vh stretch",
        passed: !hasViewportVh,
        detail: hasViewportVh ? "Avoid min-height:100vh in Gmail" : "Compact",
      },
      {
        id: "no-pos",
        label: "No fixed/absolute",
        passed: !hasPositionFixedOrAbs,
        detail: hasPositionFixedOrAbs ? "Stripped by Gmail" : "Safe",
      },
      {
        id: "table-layout",
        label: "Table layout",
        passed: !hasFlexOrGrid && hasTablePresentation,
        detail: hasFlexOrGrid
          ? "Use <table role='presentation'> instead of flex/grid"
          : hasTablePresentation
            ? "Uses role='presentation' table"
            : "Add role='presentation' on layout tables",
      },
    ],
  };
}

const STUDIO_STORAGE_KEY = "gp_email_studio_state_v1";

export function EmailStudioClient() {
  const [hydrated, setHydrated] = useState(false);
  const [template, setTemplate] = useState<TemplateId>("auto-reply");
  const [tab, setTab] = useState<EditorTab>("fields");
  const [viewport, setViewport] = useState<ViewportMode>("both");

  const [name, setName] = useState(SHORT_PRESET.name);
  const [email, setEmail] = useState(SHORT_PRESET.email);
  const [topic, setTopic] = useState(SHORT_PRESET.topic);
  const [requestId, setRequestId] = useState(SHORT_PRESET.requestId);
  const [brief, setBrief] = useState(SHORT_PRESET.brief);
  const [alias, setAlias] = useState<MonitoredEmailAlias>("hello@gauravpatil.site");

  const [htmlOverrides, setHtmlOverrides] = useState<Partial<Record<TemplateId, string>>>({});
  const [copiedKey, setCopiedKey] = useState<"html" | "text" | "gas" | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Restore saved studio state after hydration so hard refreshes keep the active view
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STUDIO_STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as Partial<{
            template: TemplateId;
            tab: EditorTab;
            viewport: ViewportMode;
            name: string;
            email: string;
            topic: string;
            requestId: string;
            brief: string;
            alias: MonitoredEmailAlias;
          }>;
          if (
            saved.template === "auto-reply" ||
            saved.template === "owner-alert" ||
            saved.template === "direct-email" ||
            saved.template === "security-otp" ||
            saved.template === "live-chat"
          ) {
            setTemplate(saved.template);
          }
          if (saved.tab === "fields" || saved.tab === "html" || saved.tab === "text" || saved.tab === "gas") {
            setTab(saved.tab);
          }
          if (saved.viewport === "desktop" || saved.viewport === "mobile" || saved.viewport === "both") {
            setViewport(saved.viewport);
          }
          if (typeof saved.name === "string") setName(saved.name);
          if (typeof saved.email === "string") setEmail(saved.email);
          if (typeof saved.topic === "string") setTopic(saved.topic);
          if (typeof saved.requestId === "string") setRequestId(saved.requestId);
          if (typeof saved.brief === "string") setBrief(saved.brief);
          if (
            saved.alias &&
            (MONITORED_EMAIL_ALIASES as readonly string[]).includes(saved.alias)
          ) {
            setAlias(saved.alias);
          }
        }
      } catch {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STUDIO_STORAGE_KEY,
        JSON.stringify({ template, tab, viewport, name, email, topic, requestId, brief, alias })
      );
    } catch {
      // ignore storage errors
    }
  }, [hydrated, template, tab, viewport, name, email, topic, requestId, brief, alias]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const generated = useMemo(() => {
    const payload = { name, email, topic, brief };
    if (template === "direct-email") {
      return buildDirectEmailAutoReplyEmail(name, alias);
    }
    if (template === "security-otp") {
      return buildSecurityOtpPreviewEmail(name);
    }
    if (template === "live-chat") {
      return buildLiveChatReplyPreviewEmail(name);
    }
    return template === "auto-reply"
      ? buildVisitorAutoReplyEmail(payload, requestId || "req_preview")
      : buildOwnerNotificationEmail(payload, requestId || "req_preview", "22 Dec 2026, 10:30 am IST");
  }, [alias, brief, email, name, requestId, template, topic]);

  const overrideHtml = htmlOverrides[template];
  const activeHtml = overrideHtml ?? generated.html;
  const isCustomHtml = overrideHtml !== undefined;

  const gasCode = useMemo(() => {
    const baseDirect = buildDirectEmailAutoReplyEmail("", "hello@gauravpatil.site");
    return buildHardenedAppsScriptCode({
      subject: baseDirect.subject,
      html: template === "direct-email" && isCustomHtml ? activeHtml : baseDirect.html,
      text: baseDirect.text,
    });
  }, [activeHtml, isCustomHtml, template]);

  const lint = useMemo(() => lintEmailHtml(activeHtml), [activeHtml]);
  const passCount = lint.checks.filter((c) => c.passed).length;

  const handleCopy = async (kind: "html" | "text" | "gas") => {
    try {
      const value =
        kind === "html" ? activeHtml : kind === "gas" ? gasCode : generated.text;
      await navigator.clipboard.writeText(value);
      setCopiedKey(kind);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const applyPreset = (preset: typeof SHORT_PRESET) => {
    setName(preset.name);
    setEmail(preset.email);
    setTopic(preset.topic);
    setRequestId(preset.requestId);
    setBrief(preset.brief);
    setHtmlOverrides((prev) => {
      const next = { ...prev };
      delete next[template];
      return next;
    });
  };

  const resetCurrentHtml = () => {
    setHtmlOverrides((prev) => {
      const next = { ...prev };
      delete next[template];
      return next;
    });
  };

  const frameMeta =
    template === "owner-alert"
      ? {
          fromName: name.trim() || "Visitor",
          fromEmail: email.trim() || "visitor@example.com",
          toLabel: "gauravpatil5737@gmail.com",
          timestamp: "10:30 AM IST",
          avatarBg: "#111111",
        }
      : {
          fromName: "Gaurav Patil",
          fromEmail:
            template === "direct-email"
              ? alias
              : template === "security-otp"
                ? "security@gauravpatil.site"
                : "hello@gauravpatil.site",
          toLabel: "me",
          timestamp: "10:30 AM (0 min ago)",
          avatarBg: "#18181B",
        };

  return (
    <main className="flex min-h-[100dvh] w-full flex-col bg-[#0E0E0E] text-[#ECE6D8] lg:h-[100dvh] lg:overflow-hidden">
      {/* Studio Header */}
      <header className="flex flex-none flex-wrap items-center justify-between gap-3 border-b border-[#2C2A27] bg-[#141414] px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <NewTabLink
            href="/#contact"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A7A194] transition hover:text-[#ECE6D8]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#FF4D1F]" />
            <span>Back</span>
          </NewTabLink>
          <span className="h-4 w-px bg-[#2C2A27]" />
          <h1 className="font-mono text-sm font-semibold tracking-tight text-[#ECE6D8]">
            Email Studio
          </h1>
          <span className="rounded-full border border-[#FF4D1F]/40 bg-[#FF4D1F]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FF4D1F]">
            DEV ONLY
          </span>
          <span
            className={`hidden rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold sm:inline-flex ${
              passCount === lint.checks.length
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/35 bg-amber-500/10 text-amber-300"
            }`}
          >
            {passCount}/{lint.checks.length} Gmail OK
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Template Switcher */}
          <div className="inline-flex rounded-full border border-[#2C2A27] bg-[#181715] p-0.5 text-[11px]">
            {(
              [
                { id: "auto-reply", label: "Auto-Reply" },
                { id: "owner-alert", label: "Owner Alert" },
                { id: "direct-email", label: "Direct Email" },
                { id: "security-otp", label: "Security OTP" },
                { id: "live-chat", label: "Live Chat" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTemplate(item.id);
                  if (item.id !== "direct-email" && tab === "gas") {
                    setTab("fields");
                  }
                }}
                className={`relative rounded-full px-3 py-1 font-medium transition ${
                  template === item.id ? "text-[#141414]" : "text-[#A7A194] hover:text-[#ECE6D8]"
                }`}
              >
                {template === item.id ? (
                  <motion.span
                    layoutId="studio-template-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#ECE6D8]"
                  />
                ) : null}
                <span className="relative z-10">{item.label}</span>
              </button>
            ))}
          </div>

          {/* Viewport Switcher */}
          <div className="inline-flex rounded-full border border-[#2C2A27] bg-[#181715] p-0.5 text-[11px]">
            {(
              [
                { id: "desktop", label: "Desktop", Icon: Monitor },
                { id: "mobile", label: "Mobile", Icon: Smartphone },
                { id: "both", label: "Both", Icon: Columns2 },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewport(id)}
                className={`relative inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
                  viewport === id ? "text-white" : "text-[#A7A194] hover:text-[#ECE6D8]"
                }`}
              >
                {viewport === id ? (
                  <motion.span
                    layoutId="studio-viewport-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#FF4D1F]"
                  />
                ) : null}
                <Icon className="relative z-10 h-3 w-3" />
                <span className="relative z-10 hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Copy HTML */}
          <button
            type="button"
            onClick={() => void handleCopy("html")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2C2A27] bg-[#181715] px-3 py-1 font-mono text-[11px] font-medium text-[#ECE6D8] transition hover:border-[#FF4D1F]"
          >
            {copiedKey === "html" ? (
              <Check className="h-3 w-3 text-emerald-400" />
            ) : (
              <Copy className="h-3 w-3 text-[#FF4D1F]" />
            )}
            <span>{copiedKey === "html" ? "Copied" : "Copy HTML"}</span>
          </button>
        </div>
      </header>

      {/* Main Split Body */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left Editor & Linter Pane */}
        <aside className="flex min-h-0 flex-col border-b border-[#2C2A27] bg-[#141414] lg:border-r lg:border-b-0">
          {/* Tab Switcher */}
          <div className="flex flex-none items-center justify-between gap-2 border-b border-[#2C2A27] px-4 py-2.5">
            <div className="inline-flex rounded-full border border-[#2C2A27] bg-[#181715] p-0.5 text-[11px]">
              {(
                template === "direct-email"
                  ? ([
                      { id: "fields", label: "Fields" },
                      { id: "html", label: "HTML" },
                      { id: "text", label: "Plain Text" },
                      { id: "gas", label: "Code.gs" },
                    ] as const)
                  : ([
                      { id: "fields", label: "Fields" },
                      { id: "html", label: "HTML" },
                      { id: "text", label: "Plain Text" },
                    ] as const)
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative rounded-full px-3 py-1 font-medium transition ${
                    tab === item.id ? "text-[#141414]" : "text-[#A7A194] hover:text-[#ECE6D8]"
                  }`}
                >
                  {tab === item.id ? (
                    <motion.span
                      layoutId="studio-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#ECE6D8]"
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </button>
              ))}
            </div>

            {isCustomHtml ? (
              <button
                type="button"
                onClick={resetCurrentHtml}
                className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#FF4D1F] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            ) : null}
          </div>

          {/* Scrollable Editor Body */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {tab === "fields" ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#A7A194]">
                    Sample Inquiry Data
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => applyPreset(SHORT_PRESET)}
                      className="rounded-full border border-[#2C2A27] px-2 py-0.5 text-[#ECE6D8] hover:border-[#FF4D1F]"
                    >
                      Short
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset(LONG_PRESET)}
                      className="rounded-full border border-[#2C2A27] px-2 py-0.5 text-[#ECE6D8] hover:border-[#FF4D1F]"
                    >
                      Long Brief
                    </button>
                  </div>
                </div>

                {isCustomHtml ? (
                  <p className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                    Raw HTML override is active. Click <strong>Reset</strong> to resume live field compilation.
                  </p>
                ) : null}

                <label htmlFor="es-name" className="block space-y-1">
                  <span className="font-mono text-[10.5px] text-[#A7A194]">Name</span>
                  <input
                    id="es-name"
                    name="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-[#2C2A27] bg-[#181715] px-3 py-2 text-xs text-[#ECE6D8] outline-none focus:border-[#FF4D1F]"
                  />
                </label>

                <label htmlFor="es-email" className="block space-y-1">
                  <span className="font-mono text-[10.5px] text-[#A7A194]">Email</span>
                  <input
                    id="es-email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#2C2A27] bg-[#181715] px-3 py-2 font-mono text-xs text-[#ECE6D8] outline-none focus:border-[#FF4D1F]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label htmlFor="es-topic" className="block space-y-1">
                    <span className="font-mono text-[10.5px] text-[#A7A194]">Topic</span>
                    <input
                      id="es-topic"
                      name="topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full rounded-lg border border-[#2C2A27] bg-[#181715] px-2.5 py-2 text-xs text-[#ECE6D8] outline-none focus:border-[#FF4D1F]"
                    />
                  </label>
                  <label htmlFor="es-ref" className="block space-y-1">
                    <span className="font-mono text-[10.5px] text-[#A7A194]">Ref ID</span>
                    <input
                      id="es-ref"
                      name="requestId"
                      value={requestId}
                      onChange={(e) => setRequestId(e.target.value)}
                      className="w-full rounded-lg border border-[#2C2A27] bg-[#181715] px-2.5 py-2 font-mono text-xs text-[#ECE6D8] outline-none focus:border-[#FF4D1F]"
                    />
                  </label>
                </div>

                <label htmlFor="es-brief" className="block space-y-1">
                  <span className="font-mono text-[10.5px] text-[#A7A194]">Project Brief</span>
                  <textarea
                    id="es-brief"
                    name="brief"
                    rows={4}
                    value={brief}
                    onChange={(e) => setBrief(e.target.value)}
                    className="w-full resize-none rounded-lg border border-[#2C2A27] bg-[#181715] px-3 py-2 text-xs leading-relaxed text-[#ECE6D8] outline-none focus:border-[#FF4D1F]"
                  />
                </label>

                {template === "direct-email" ? (
                  <label htmlFor="es-alias" className="block space-y-1">
                    <span className="font-mono text-[10.5px] text-[#A7A194]">
                      Target Alias (auto-detected in GAS)
                    </span>
                    <select
                      id="es-alias"
                      name="alias"
                      value={alias}
                      onChange={(e) => setAlias(e.target.value as MonitoredEmailAlias)}
                      className="w-full rounded-lg border border-[#2C2A27] bg-[#181715] px-3 py-2 font-mono text-xs text-[#ECE6D8] outline-none focus:border-[#FF4D1F]"
                    >
                      {MONITORED_EMAIL_ALIASES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
            ) : null}

            {tab === "html" ? (
              <div className="flex h-full min-h-[260px] flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#A7A194]">
                    Live HTML Compiler
                  </span>
                  <span className="font-mono text-[10px] text-[#A7A194]">
                    {isCustomHtml ? "Custom edit" : "Generated"}
                  </span>
                </div>
                <textarea
                  value={activeHtml}
                  onChange={(e) =>
                    setHtmlOverrides((prev) => ({
                      ...prev,
                      [template]: e.target.value,
                    }))
                  }
                  spellCheck={false}
                  className="min-h-[280px] flex-1 resize-none rounded-lg border border-[#2C2A27] bg-[#0B0B0B] p-3 font-mono text-[11px] leading-relaxed text-[#ECE6D8] outline-none focus:border-[#FF4D1F]"
                />
              </div>
            ) : null}

            {tab === "text" ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#A7A194]">
                    Plain-Text Fallback
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy("text")}
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#FF4D1F] hover:underline"
                  >
                    {copiedKey === "text" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedKey === "text" ? "Copied" : "Copy Text"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-lg border border-[#2C2A27] bg-[#0B0B0B] p-3 font-mono text-[11.5px] leading-relaxed text-[#ECE6D8]">
                  {generated.text}
                </pre>
              </div>
            ) : null}

            {tab === "gas" ? (
              <div className="flex h-full min-h-[280px] flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#A7A194]">
                    Hardened Google Apps Script
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy("gas")}
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[#FF4D1F] hover:underline"
                  >
                    {copiedKey === "gas" ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedKey === "gas" ? "Copied" : "Copy Code.gs"}
                  </button>
                </div>
                <p className="rounded-lg border border-[#2C2A27] bg-[#181715] px-2.5 py-1.5 text-[11px] leading-snug text-[#A7A194]">
                  Paste into <strong className="text-[#ECE6D8]">script.google.com</strong> → Trigger every <strong className="text-[#ECE6D8]">5 min</strong>. Includes <span className="font-mono text-[#ECE6D8]">LockService</span>, per-thread <span className="font-mono text-[#ECE6D8]">try/catch</span>, bot/bounce skip &amp; quota guard.
                </p>
                <textarea
                  readOnly
                  aria-label="Hardened Google Apps Script Code.gs"
                  value={gasCode}
                  spellCheck={false}
                  className="min-h-[260px] flex-1 resize-none rounded-lg border border-[#2C2A27] bg-[#0B0B0B] p-3 font-mono text-[10.5px] leading-relaxed text-[#ECE6D8] outline-none focus:border-[#FF4D1F]"
                />
              </div>
            ) : null}
          </div>

          {/* Gmail Rules Linter Footer */}
          <div className="flex-none border-t border-[#2C2A27] bg-[#111111] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#A7A194]">
                Gmail Compatibility Lint
              </span>
              <span className="font-mono text-[10.5px] text-emerald-300">
                {passCount}/{lint.checks.length}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {lint.checks.map((rule) => (
                <div
                  key={rule.id}
                  title={rule.detail}
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] ${
                    rule.passed
                      ? "border-emerald-500/25 bg-emerald-500/8 text-emerald-200"
                      : "border-amber-500/35 bg-amber-500/10 text-amber-200"
                  }`}
                >
                  {rule.passed ? (
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />
                  )}
                  <span className="truncate">{rule.label}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Live Gmail Preview Stage */}
        <section className="flex min-h-0 flex-1 flex-col items-center justify-start overflow-auto bg-[#0E0E0E] p-5 sm:p-8">
          <div
            className={`flex w-full items-start justify-center gap-6 ${
              viewport === "both" ? "flex-col xl:flex-row" : "flex-col items-center"
            }`}
          >
            {viewport === "desktop" || viewport === "both" ? (
              <GmailFrame
                mode="desktop"
                subject={generated.subject}
                fromName={frameMeta.fromName}
                fromEmail={frameMeta.fromEmail}
                toLabel={frameMeta.toLabel}
                timestamp={frameMeta.timestamp}
                html={activeHtml}
                avatarBg={frameMeta.avatarBg}
              />
            ) : null}

            {viewport === "mobile" || viewport === "both" ? (
              <GmailFrame
                mode="mobile"
                subject={generated.subject}
                fromName={frameMeta.fromName}
                fromEmail={frameMeta.fromEmail}
                toLabel={frameMeta.toLabel}
                timestamp={frameMeta.timestamp}
                html={activeHtml}
                avatarBg={frameMeta.avatarBg}
              />
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
