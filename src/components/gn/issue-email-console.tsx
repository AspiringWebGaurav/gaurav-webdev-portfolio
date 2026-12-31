"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  History,
  LayoutTemplate,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  ScrollText,
  Send,
  Smartphone,
  Sun,
  Upload,
  Users,
  X,
} from "lucide-react";
import { ConfirmModal } from "@/components/gn/confirm-modal";
import { HistoryLog } from "@/components/gn/history-log";
import { SubscriberList } from "@/components/gn/subscriber-list";
import { TemplateGallery } from "@/components/gn/template-gallery";
import { fetchWithTimeout } from "@/lib/gn/resilience";
import {
  buildDeliverabilityHeaders,
  buildNewsletterHtml,
  buildNewsletterText,
  type NewsletterDraft,
} from "@/lib/gn/email-template";
import {
  BUILT_IN_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type NewsletterTemplate,
  type TemplateCategory,
} from "@/lib/gn/newsletter-templates";

type ThemeMode = "paper" | "light" | "dark";
type NavTab = "issue" | "templates" | "list" | "history";
type PreviewMode = "preview" | "html" | "payload";
type PreviewViewport = "desktop" | "mobile";
type IssueStage = "idle" | "confirming" | "staged";
type CategoryFilter = "all" | "starred" | "saved" | TemplateCategory;

const STORAGE_THEME_KEY = "gn-console-theme";
const STORAGE_CUSTOM_TEMPLATES_KEY = "gn-custom-templates";
const STORAGE_STARRED_KEY = "gn-starred-templates";
const STORAGE_UI_STATE_KEY = "gn-ui-state-v1";
const LOGIN_HANDOFF_KEY = "gn_login_handoff";
const LOGOUT_HANDOFF_KEY = "gn_logout_handoff";
const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

const DEFAULT_DRAFT: NewsletterDraft = {
  subject: "",
  previewText: "",
  body: "",
  ctaLabel: "",
  ctaUrl: "",
  audience: "all",
  testEmail: "",
};

const QUICK_INSERTS: { label: string; snippet: string }[] = [
  {
    label: "Greeting",
    snippet: "Hey there,\n\nHere is what I have been building this week.\n\n",
  },
  {
    label: "Section",
    snippet: "## What's new\n\nWrite a crisp update here.\n\n",
  },
  {
    label: "Bullets",
    snippet: "- Highlight one\n- Highlight two\n- Highlight three\n\n",
  },
  {
    label: "Sign-off",
    snippet: "Thanks for reading,\nGaurav Patil\nhttps://gauravpatil.site",
  },
];

function SidebarContent({
  activeTab,
  onSelectTab,
  templateCount,
  subscriberCount,
  theme,
  onThemeChange,
  onSignOut,
  onClose,
}: {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  templateCount: number;
  subscriberCount: number | null;
  theme: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  onSignOut: () => void;
  onClose?: () => void;
}) {
  const themes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: "paper", label: "Paper", icon: ScrollText },
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
  ];

  const navItems: { id: NavTab; label: string; icon: typeof Mail; badge?: string }[] = [
    { id: "issue", label: "Issue Email", icon: Mail },
    {
      id: "templates",
      label: "Templates",
      icon: LayoutTemplate,
      badge: String(templateCount),
    },
    {
      id: "list",
      label: "List",
      icon: Users,
      badge: subscriberCount !== null ? String(subscriberCount) : undefined,
    },
    {
      id: "history",
      label: "History",
      icon: History,
    },
  ];

  return (
    <div className="flex h-full flex-col justify-between bg-[var(--surface)] p-4">
      <div>
        <div className="mb-6 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] font-mono text-xs font-semibold text-[var(--accent-fg)]">
              GN
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-[var(--fg)]">
                Gaurav Newsletter
              </div>
              <div className="truncate font-mono text-[11px] text-[var(--fg-subtle)]">
                console · v0.0.1
              </div>
            </div>
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className="rounded-md p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="mb-2 px-2 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]">
          Console
        </div>

        <nav aria-label="Console navigation" className="space-y-1">
          {navItems.map(({ id, label, icon: Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectTab(id);
                  onClose?.();
                }}
                className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                  active
                    ? "text-[var(--fg)]"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)]/60 hover:text-[var(--fg)]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="gn-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  />
                ) : null}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10 truncate">{label}</span>
                {badge ? (
                  <span className="relative z-10 ml-auto rounded-full bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[var(--fg-subtle)]">
                    {badge}
                  </span>
                ) : active ? (
                  <span className="relative z-10 ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ok)]" />
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[var(--border)] pt-4">
        <div>
          <div className="mb-2 px-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]">
            Theme
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-1">
            {themes.map(({ id, label, icon: Icon }) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onThemeChange(id)}
                  className={`relative flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    active
                      ? "text-[var(--fg)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="gn-theme-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-md bg-[var(--surface-elevated)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    />
                  ) : null}
                  <Icon className="relative z-10 h-3 w-3 shrink-0" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-1 font-mono text-[11px] text-[var(--fg-subtle)]">
          <span>Sender</span>
          <span className="truncate text-[var(--fg-muted)]">
            hello@gauravpatil.site
          </span>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-[11px] font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}

export function IssueEmailConsole({
  initialTab = "issue",
  initialTheme = "paper",
}: {
  initialTab?: NavTab;
  initialTheme?: ThemeMode;
}) {
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);
  const [draft, setDraft] = useState<NewsletterDraft>(DEFAULT_DRAFT);
  const [customTemplates, setCustomTemplates] = useState<NewsletterTemplate[]>([]);
  const [subscriberCount, setSubscriberCount] = useState<number | null>(null);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [listRefreshSignal] = useState(0);
  const [historyRefreshSignal, setHistoryRefreshSignal] = useState(0);
  const [sendingIssue, setSendingIssue] = useState(false);
  const [issueFeedback, setIssueFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmIssueOpen, setConfirmIssueOpen] = useState(false);
  const [pendingDeleteTemplate, setPendingDeleteTemplate] =
    useState<NewsletterTemplate | null>(null);
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [templateSearch, setTemplateSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<NewsletterTemplate | null>(
    null,
  );
  const [previewMode, setPreviewMode] = useState<PreviewMode>("preview");
  const [previewViewport, setPreviewViewport] =
    useState<PreviewViewport>("desktop");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [stage, setStage] = useState<IssueStage>("idle");
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  // Consume one-time post-login handoff flag before first paint so only
  // the login -> dashboard transition plays the soft entrance animation.
  // Normal reloads remain instant at opacity: 1 with zero React re-render.
  useLayoutEffect(() => {
    try {
      if (window.sessionStorage.getItem(LOGIN_HANDOFF_KEY) === "1") {
        window.sessionStorage.removeItem(LOGIN_HANDOFF_KEY);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduced && rootRef.current) {
          rootRef.current.classList.add("gn-dashboard-enter");
        }
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const [uiHydrated, setUiHydrated] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    setDrawerOpen(false);
    setSigningOut(true);

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minHoldMs = reduced ? 240 : 950;
    const startedAt = Date.now();

    try {
      await fetchWithTimeout("/api/gn/auth/logout", { method: "POST" }, 5000);
    } catch {
      // Proceed even if logout request times out
    }

    const remaining = Math.max(0, minHoldMs - (Date.now() - startedAt));
    if (remaining > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, remaining));
    }

    try {
      window.sessionStorage.setItem(LOGOUT_HANDOFF_KEY, "1");
      if (window.location.hash) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }
    } catch {
      // Ignore storage/history restrictions
    }

    router.refresh();
  };
  const [editorForm, setEditorForm] = useState<{
    name: string;
    summary: string;
    category: TemplateCategory;
    subject: string;
    previewText: string;
    body: string;
    ctaLabel: string;
    ctaUrl: string;
  }>({
    name: "",
    summary: "",
    category: "personal",
    subject: "",
    previewText: "",
    body: "",
    ctaLabel: "",
    ctaUrl: "",
  });
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (savedTheme === "paper" || savedTheme === "light" || savedTheme === "dark") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTheme(savedTheme);
    }

    const savedCustom = window.localStorage.getItem(STORAGE_CUSTOM_TEMPLATES_KEY);
    if (savedCustom) {
      try {
        const parsed = JSON.parse(savedCustom) as NewsletterTemplate[];
        if (Array.isArray(parsed)) {
          setCustomTemplates(parsed);
        }
      } catch {
        // Ignore malformed local storage
      }
    }

    const savedStars = window.localStorage.getItem(STORAGE_STARRED_KEY);
    if (savedStars) {
      try {
        const parsed = JSON.parse(savedStars) as string[];
        if (Array.isArray(parsed)) {
          setStarredIds(parsed);
        }
      } catch {
        // Ignore malformed local storage
      }
    }

    const savedUi = window.localStorage.getItem(STORAGE_UI_STATE_KEY);
    if (savedUi) {
      try {
        const parsed = JSON.parse(savedUi) as {
          activeTab?: NavTab;
          draft?: Partial<NewsletterDraft>;
          selectedRecipients?: string[];
          categoryFilter?: CategoryFilter;
          templateSearch?: string;
          previewMode?: PreviewMode;
          previewViewport?: PreviewViewport;
        };
        if (
          parsed.activeTab === "issue" ||
          parsed.activeTab === "templates" ||
          parsed.activeTab === "list"
        ) {
          setActiveTab(parsed.activeTab);
        }
        if (parsed.draft && typeof parsed.draft === "object") {
          setDraft({ ...DEFAULT_DRAFT, ...parsed.draft });
        }
        if (Array.isArray(parsed.selectedRecipients)) {
          setSelectedRecipients(
            parsed.selectedRecipients.filter((e): e is string => typeof e === "string"),
          );
        }
        if (typeof parsed.categoryFilter === "string") {
          setCategoryFilter(parsed.categoryFilter as CategoryFilter);
        }
        if (typeof parsed.templateSearch === "string") {
          setTemplateSearch(parsed.templateSearch);
        }
        if (
          parsed.previewMode === "preview" ||
          parsed.previewMode === "html" ||
          parsed.previewMode === "payload"
        ) {
          setPreviewMode(parsed.previewMode);
        }
        if (
          parsed.previewViewport === "desktop" ||
          parsed.previewViewport === "mobile"
        ) {
          setPreviewViewport(parsed.previewViewport);
        }
      } catch {
        // Ignore malformed local storage
      }
    }

    const hashTab = window.location.hash.replace(/^#/, "").trim();
    if (hashTab === "issue" || hashTab === "templates" || hashTab === "list") {
      setActiveTab(hashTab);
      document.cookie = `gn_active_tab=${hashTab}; path=/; max-age=31536000; samesite=lax`;
    }

    setUiHydrated(true);
  }, []);

  useEffect(() => {
    if (!uiHydrated) return;
    window.localStorage.setItem(
      STORAGE_UI_STATE_KEY,
      JSON.stringify({
        activeTab,
        draft,
        selectedRecipients,
        categoryFilter,
        templateSearch,
        previewMode,
        previewViewport,
      }),
    );
    const nextHash = `#${activeTab}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, "", nextHash);
    }
    document.cookie = `gn_active_tab=${activeTab}; path=/; max-age=31536000; samesite=lax`;
  }, [
    uiHydrated,
    activeTab,
    draft,
    selectedRecipients,
    categoryFilter,
    templateSearch,
    previewMode,
    previewViewport,
  ]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_STARRED_KEY, JSON.stringify(starredIds));
  }, [starredIds]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    document.cookie = `gn_console_theme=${theme}; path=/; max-age=31536000; samesite=lax`;
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_CUSTOM_TEMPLATES_KEY,
      JSON.stringify(customTemplates),
    );
  }, [customTemplates]);

  const allTemplates = useMemo(
    () => [...customTemplates, ...BUILT_IN_TEMPLATES],
    [customTemplates],
  );

  const toggleStar = (id: string) => {
    setStarredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return allTemplates.filter((item) => {
      if (categoryFilter === "starred" && !starredIds.includes(item.id)) {
        return false;
      }
      if (categoryFilter === "saved" && !item.isCustom) return false;
      if (
        categoryFilter !== "all" &&
        categoryFilter !== "saved" &&
        categoryFilter !== "starred" &&
        item.category !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.draft.subject.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [allTemplates, categoryFilter, starredIds, templateSearch]);

  const canIssue =
    draft.subject.trim().length > 0 &&
    draft.body.trim().length > 0 &&
    (draft.audience === "all" || draft.testEmail.trim().includes("@"));

  const canSaveTemplate =
    draft.subject.trim().length > 0 || draft.body.trim().length > 0;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (editorOpen) {
          event.preventDefault();
          setEditorOpen(false);
          setEditingTemplateId(null);
          return;
        }
        if (previewOpen) {
          event.preventDefault();
          setPreviewOpen(false);
          setPreviewTemplate(null);
          return;
        }
      }
      if (
        activeTab === "issue" &&
        (event.metaKey || event.ctrlKey) &&
        event.key === "Enter"
      ) {
        if (canIssue && !confirmIssueOpen) {
          event.preventDefault();
          setConfirmIssueOpen(true);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTab, canIssue, confirmIssueOpen, previewOpen, editorOpen]);

  const activePreviewDraft: NewsletterDraft = useMemo(
    () =>
      previewTemplate
        ? {
            ...previewTemplate.draft,
            audience: draft.audience,
            testEmail: draft.testEmail,
          }
        : draft,
    [previewTemplate, draft],
  );

  const generatedHtml = useMemo(
    () => buildNewsletterHtml(activePreviewDraft),
    [activePreviewDraft],
  );

  const generatedText = useMemo(
    () => buildNewsletterText(activePreviewDraft),
    [activePreviewDraft],
  );

  const deliverabilityHeaders = useMemo(
    () => buildDeliverabilityHeaders("{{UNSUBSCRIBE_URL}}"),
    [],
  );

  const payload = useMemo(
    () => ({
      from: "Gaurav Patil <hello@gauravpatil.site>",
      subject: activePreviewDraft.subject.trim() || null,
      previewText: activePreviewDraft.previewText.trim() || null,
      audience:
        activePreviewDraft.audience === "test"
          ? {
              mode: "test",
              recipient: activePreviewDraft.testEmail.trim() || null,
            }
          : selectedRecipients.length > 0
            ? {
                mode: "selected",
                count: selectedRecipients.length,
                recipients: selectedRecipients,
              }
            : { mode: "all_active" },
      cta:
        activePreviewDraft.ctaLabel.trim() && activePreviewDraft.ctaUrl.trim()
          ? {
              label: activePreviewDraft.ctaLabel.trim(),
              url: activePreviewDraft.ctaUrl.trim(),
            }
          : null,
      headers: deliverabilityHeaders,
      multipart: {
        htmlBytes: generatedHtml.length,
        textBytes: generatedText.length,
      },
      unsubscribe: { mode: "one_time_signed_token" },
      bodyLength: activePreviewDraft.body.length,
    }),
    [
      activePreviewDraft,
      deliverabilityHeaders,
      generatedHtml.length,
      generatedText.length,
      selectedRecipients,
    ],
  );

  const wordCount = useMemo(() => {
    const trimmed = draft.body.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [draft.body]);

  const updateField = <K extends keyof NewsletterDraft>(
    key: K,
    value: NewsletterDraft[K],
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (stage === "staged") setStage("idle");
  };

  const handleInsert = (snippet: string) => {
    setDraft((prev) => ({
      ...prev,
      body: prev.body
        ? `${prev.body.replace(/\s*$/, "")}\n\n${snippet}`
        : snippet,
    }));
    if (stage === "staged") setStage("idle");
  };

  const handleUseTemplate = (template: NewsletterTemplate) => {
    setDraft((prev) => ({
      ...prev,
      subject: template.draft.subject,
      previewText: template.draft.previewText,
      body: template.draft.body,
      ctaLabel: template.draft.ctaLabel,
      ctaUrl: template.draft.ctaUrl,
    }));
    setStage("idle");
    setPreviewOpen(false);
    setPreviewTemplate(null);
    setActiveTab("issue");
  };

  const handleSaveAsTemplate = () => {
    if (!canSaveTemplate) return;
    const baseName = draft.subject.trim() || "Saved Template";
    const newTemplate: NewsletterTemplate = {
      id: `custom-${Date.now()}`,
      name: baseName.slice(0, 40),
      summary: draft.previewText.trim() || "Reusable custom draft saved locally.",
      category: "personal",
      isCustom: true,
      draft: {
        subject: draft.subject,
        previewText: draft.previewText,
        body: draft.body,
        ctaLabel: draft.ctaLabel,
        ctaUrl: draft.ctaUrl,
      },
    };
    setCustomTemplates((prev) => [newTemplate, ...prev]);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleDeleteTemplate = (id: string) => {
    setCustomTemplates((prev) => prev.filter((item) => item.id !== id));
    if (previewTemplate?.id === id) {
      setPreviewOpen(false);
      setPreviewTemplate(null);
    }
  };

  const openNewTemplateEditor = () => {
    setEditingTemplateId(null);
    setEditorForm({
      name: "",
      summary: "",
      category: "personal",
      subject: "",
      previewText: "",
      body: "",
      ctaLabel: "",
      ctaUrl: "",
    });
    setPreviewOpen(false);
    setPreviewTemplate(null);
    setEditorOpen(true);
  };

  const openEditTemplateEditor = (template: NewsletterTemplate) => {
    setEditingTemplateId(template.id);
    setEditorForm({
      name: template.name,
      summary: template.summary,
      category: template.category,
      subject: template.draft.subject,
      previewText: template.draft.previewText,
      body: template.draft.body,
      ctaLabel: template.draft.ctaLabel,
      ctaUrl: template.draft.ctaUrl,
    });
    setPreviewOpen(false);
    setPreviewTemplate(null);
    setEditorOpen(true);
  };

  const handleDuplicateTemplate = (template: NewsletterTemplate) => {
    const copy: NewsletterTemplate = {
      id: `custom-${Date.now()}`,
      name: `${template.name} (Copy)`,
      summary: template.summary,
      category: template.category,
      isCustom: true,
      draft: { ...template.draft },
    };
    setCustomTemplates((prev) => [copy, ...prev]);
    setCategoryFilter("saved");
  };

  const handleSaveEditorForm = () => {
    const cleanName = editorForm.name.trim() || editorForm.subject.trim();
    if (!cleanName || !editorForm.body.trim()) return;

    const payloadTemplate: NewsletterTemplate = {
      id: editingTemplateId ?? `custom-${Date.now()}`,
      name: cleanName.slice(0, 60),
      summary:
        editorForm.summary.trim() || "Custom reusable newsletter template.",
      category: editorForm.category,
      isCustom: true,
      draft: {
        subject: editorForm.subject.trim(),
        previewText: editorForm.previewText.trim(),
        body: editorForm.body,
        ctaLabel: editorForm.ctaLabel.trim(),
        ctaUrl: editorForm.ctaUrl.trim(),
      },
    };

    if (editingTemplateId) {
      setCustomTemplates((prev) =>
        prev.map((item) =>
          item.id === editingTemplateId ? payloadTemplate : item,
        ),
      );
    } else {
      setCustomTemplates((prev) => [payloadTemplate, ...prev]);
    }
    setEditorOpen(false);
    setEditingTemplateId(null);
    setCategoryFilter("saved");
  };

  const handleExportTemplates = () => {
    const blob = new Blob([JSON.stringify(customTemplates, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "gn-custom-templates.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportTemplates = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as NewsletterTemplate[];
      if (!Array.isArray(parsed)) return;
      const valid = parsed
        .filter((item) => item && typeof item.name === "string" && item.draft)
        .map((item, idx) => ({
          id: `custom-import-${Date.now()}-${idx}`,
          name: item.name.slice(0, 60),
          summary:
            typeof item.summary === "string"
              ? item.summary
              : "Imported template.",
          category: item.category || "personal",
          isCustom: true,
          draft: {
            subject: item.draft.subject ?? "",
            previewText: item.draft.previewText ?? "",
            body: item.draft.body ?? "",
            ctaLabel: item.draft.ctaLabel ?? "",
            ctaUrl: item.draft.ctaUrl ?? "",
          },
        }));
      if (valid.length > 0) {
        setCustomTemplates((prev) => [...valid, ...prev]);
        setCategoryFilter("saved");
      }
    } catch {
      // Ignore invalid JSON file
    }
  };

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(generatedHtml);
      setCopiedHtml(true);
      window.setTimeout(() => setCopiedHtml(false), 2000);
    } catch {
      setCopiedHtml(false);
    }
  };

  const handleReset = () => {
    setConfirmResetOpen(true);
  };

  const executeReset = () => {
    setDraft(DEFAULT_DRAFT);
    setStage("idle");
    setIssueFeedback(null);
    setConfirmResetOpen(false);
  };

  const executeIssueAndOpenList = async () => {
    setConfirmIssueOpen(false);
    setSendingIssue(true);
    setIssueFeedback(null);

    try {
      const res = await fetchWithTimeout(
        "/api/gn/issue",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draft,
            selectedEmails: draft.audience === "all" ? selectedRecipients : [],
          }),
        },
        15000,
      );
      const json = (await res.json()) as {
        ok?: boolean;
        provider?: string;
        sent?: number;
        failed?: number;
        recipients?: string[];
        error?: string;
      };

      setHistoryRefreshSignal((prev) => prev + 1);

      if (!res.ok || !json.ok) {
        setStage("idle");
        setIssueFeedback({
          ok: false,
          message: json.error || "Could not send email. Check History logs.",
        });
        return;
      }

      const providerLabel = json.provider ? ` via ${json.provider}` : "";
      const targetLabel =
        draft.audience === "test"
          ? draft.testEmail
          : `${json.sent ?? 0} active recipient${json.sent === 1 ? "" : "s"}`;

      setDraft((prev) => ({
        ...DEFAULT_DRAFT,
        audience: prev.audience,
        testEmail: prev.audience === "test" ? prev.testEmail : "",
      }));
      setSelectedRecipients([]);
      setStage("staged");
      setPreviewOpen(false);
      setPreviewTemplate(null);
      setIssueFeedback({
        ok: true,
        message: `Delivered to ${targetLabel}${providerLabel}. Composer cleared for a fresh draft.`,
      });
    } catch {
      setStage("idle");
      setIssueFeedback({
        ok: false,
        message: "Network error sending email. Check History logs.",
      });
    } finally {
      setSendingIssue(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className="flex h-dvh w-full overflow-hidden bg-[var(--bg)] text-[var(--fg)]"
    >
      {/* Column 1: Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-[var(--border)] lg:block">
        <SidebarContent
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setPreviewOpen(false);
            setPreviewTemplate(null);
          }}
          templateCount={allTemplates.length}
          subscriberCount={subscriberCount}
          theme={theme}
          onThemeChange={setTheme}
          onSignOut={() => void handleSignOut()}
        />
      </aside>

      {/* Mobile Slide-Out Drawer */}
      <AnimatePresence>
        {drawerOpen ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 360 }}
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-[var(--border)] shadow-xl lg:hidden"
            >
              <SidebarContent
                activeTab={activeTab}
                onSelectTab={(tab) => {
                  setActiveTab(tab);
                  setPreviewOpen(false);
                  setPreviewTemplate(null);
                }}
                templateCount={allTemplates.length}
                subscriberCount={subscriberCount}
                theme={theme}
                onThemeChange={setTheme}
                onSignOut={() => void handleSignOut()}
                onClose={() => setDrawerOpen(false)}
              />
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      {/* Column 2: Single-View Workspace */}
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-1.5 text-[var(--fg-muted)] hover:text-[var(--fg)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            {activeTab === "issue" ? (
              <Mail className="hidden h-4 w-4 shrink-0 text-[var(--fg-muted)] sm:block" />
            ) : activeTab === "templates" ? (
              <LayoutTemplate className="hidden h-4 w-4 shrink-0 text-[var(--fg-muted)] sm:block" />
            ) : activeTab === "list" ? (
              <Users className="hidden h-4 w-4 shrink-0 text-[var(--fg-muted)] sm:block" />
            ) : (
              <History className="hidden h-4 w-4 shrink-0 text-[var(--fg-muted)] sm:block" />
            )}
            <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--fg)]">
              {activeTab === "issue"
                ? "Issue Email"
                : activeTab === "templates"
                  ? "Templates"
                  : activeTab === "list"
                    ? "List"
                    : "History"}
            </h1>
            {activeTab === "issue" ? (
              <span className="hidden shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--fg-muted)] sm:inline-flex">
                {sendingIssue
                  ? "Sending…"
                  : stage === "staged"
                    ? "Sent"
                    : stage === "confirming"
                      ? "Awaiting approval"
                      : "Draft"}
              </span>
            ) : activeTab === "templates" ? (
              <span className="hidden shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[var(--fg-muted)] sm:inline-flex">
                {filteredTemplates.length} reusable
              </span>
            ) : activeTab === "list" ? (
              <span className="hidden shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[var(--fg-muted)] sm:inline-flex">
                Admin · Event-driven
              </span>
            ) : (
              <span className="hidden shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[var(--fg-muted)] sm:inline-flex">
                Audit Logs
              </span>
            )}
          </div>

          {activeTab === "issue" ? (
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                type="button"
                disabled={!canSaveTemplate}
                onClick={handleSaveAsTemplate}
                title="Save current draft as reusable template"
                aria-label="Save template"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--ok)]" />
                    <span className="hidden sm:inline">Saved</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Save Template</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreviewTemplate(null);
                  setPreviewOpen((prev) => !prev);
                }}
                aria-pressed={previewOpen && !previewTemplate}
                aria-label="Toggle preview"
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors sm:px-2.5 ${
                  previewOpen && !previewTemplate
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Preview</span>
              </button>

              <button
                type="button"
                onClick={handleCopyHtml}
                aria-label="Copy HTML"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] sm:px-2.5"
              >
                {copiedHtml ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--ok)]" />
                    <span className="hidden sm:inline">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Copy HTML</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                title="Reset draft"
                aria-label="Reset draft"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)] sm:px-2.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          ) : activeTab === "templates" ? (
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <input
                ref={importInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportTemplates}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                title="Import saved templates JSON"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Import</span>
              </button>
              {customTemplates.length > 0 ? (
                <button
                  type="button"
                  onClick={handleExportTemplates}
                  title="Export saved templates JSON"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Export</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={openNewTemplateEditor}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Template</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab("issue")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Issue Email</span>
            </button>
          )}
        </header>

        {/* Main Content */}
        <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden pb-14 lg:pb-0">
          {activeTab === "issue" ? (
            <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-4 pb-6 sm:p-5 lg:overflow-hidden lg:px-7 lg:py-4">
              {/* Row 1: Audience + quick link to Templates */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
                    {(
                      [
                        { id: "all", label: "All Active" },
                        { id: "test", label: "Test Recipient" },
                      ] as const
                    ).map((option) => {
                      const active = draft.audience === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => updateField("audience", option.id)}
                          className={`relative rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                            active
                              ? "text-[var(--accent-fg)]"
                              : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          }`}
                        >
                          {active ? (
                            <motion.span
                              layoutId="gn-audience-pill"
                              transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 34,
                              }}
                              className="absolute inset-0 rounded-md bg-[var(--accent)]"
                            />
                          ) : null}
                          <span className="relative z-10">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {draft.audience === "test" ? (
                    <input
                      type="email"
                      value={draft.testEmail}
                      onChange={(event) =>
                        updateField("testEmail", event.target.value)
                      }
                      placeholder="you@example.com"
                      className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none sm:w-56"
                    />
                  ) : selectedRecipients.length > 0 ? (
                    <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 text-[11px] font-medium tabular-nums text-[var(--fg)]">
                      <span>Selected ({selectedRecipients.length})</span>
                      <button
                        type="button"
                        onClick={() => setSelectedRecipients([])}
                        aria-label="Clear selected recipients"
                        className="rounded p-0.5 text-[var(--fg-subtle)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("templates")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-[11px] font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                >
                  <LayoutTemplate className="h-3 w-3" />
                  <span>Browse Templates</span>
                </button>
              </div>

              {/* Row 2: Subject + Preview Text side-by-side */}
              <div className="grid shrink-0 grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="gn-subject"
                    className="block font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]"
                  >
                    Subject Line
                  </label>
                  <input
                    id="gn-subject"
                    type="text"
                    value={draft.subject}
                    onChange={(event) =>
                      updateField("subject", event.target.value)
                    }
                    placeholder="Write a clear, honest subject line..."
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="gn-preview"
                    className="block font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]"
                  >
                    Preview Text
                  </label>
                  <input
                    id="gn-preview"
                    type="text"
                    value={draft.previewText}
                    onChange={(event) =>
                      updateField("previewText", event.target.value)
                    }
                    placeholder="Short summary shown beside the subject..."
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 3: Flexible Email Body */}
              <div className="flex min-h-[200px] flex-1 flex-col gap-1.5 lg:min-h-0">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="gn-body"
                    className="font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]"
                  >
                    Email Body
                  </label>
                  <div className="flex flex-wrap items-center gap-1">
                    {QUICK_INSERTS.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => handleInsert(chip.snippet)}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px] text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                      >
                        + {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  id="gn-body"
                  value={draft.body}
                  onChange={(event) => updateField("body", event.target.value)}
                  placeholder={"Write your issue here...\n\nUse ## for headings and - for bullets."}
                  className="min-h-0 w-full flex-1 resize-none rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
                />
              </div>

              {/* Row 4: Optional CTA */}
              <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="gn-cta-label"
                    className="block font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]"
                  >
                    Button Label (Optional)
                  </label>
                  <input
                    id="gn-cta-label"
                    type="text"
                    value={draft.ctaLabel}
                    onChange={(event) =>
                      updateField("ctaLabel", event.target.value)
                    }
                    placeholder="Read more"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="gn-cta-url"
                    className="block font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--fg-subtle)]"
                  >
                    Button URL (Optional)
                  </label>
                  <input
                    id="gn-cta-url"
                    type="url"
                    value={draft.ctaUrl}
                    onChange={(event) =>
                      updateField("ctaUrl", event.target.value)
                    }
                    placeholder="https://gauravpatil.site"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 5: Action / Approval Bar */}
              <div className="shrink-0 border-t border-[var(--border)] pt-3">
                <AnimatePresence mode="wait">
                  {sendingIssue ? (
                    <motion.div
                      key="sending"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14 }}
                      className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs text-[var(--fg-muted)]"
                    >
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--fg)]" />
                      <span>Sending email via REST provider…</span>
                    </motion.div>
                  ) : issueFeedback && !issueFeedback.ok ? (
                    <motion.div
                      key="issue-error"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14 }}
                      role="alert"
                      className="flex flex-col gap-2 rounded-lg border border-red-400/40 bg-red-950/15 px-3.5 py-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <p className="min-w-0 truncate text-xs text-red-500">
                        {issueFeedback.message}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("history")}
                        className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--fg)] hover:border-[var(--border-strong)]"
                      >
                        View History
                      </button>
                    </motion.div>
                  ) : stage === "staged" ? (
                    <motion.div
                      key="staged"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14 }}
                      className="flex flex-col gap-2 rounded-lg border border-[var(--border)] bg-[var(--ok-soft)] px-3.5 py-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <p className="flex min-w-0 items-center gap-1.5 truncate text-xs text-[var(--fg-muted)]">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" />
                        <span className="font-semibold text-[var(--ok)]">
                          Sent.
                        </span>
                        <span className="truncate">
                          {issueFeedback?.message || "Email dispatched to provider."}
                        </span>
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab("history")}
                          className="rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--fg)] hover:border-[var(--border-strong)]"
                        >
                          History
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStage("idle");
                            setIssueFeedback(null);
                          }}
                          className="rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--fg)] hover:border-[var(--border-strong)]"
                        >
                          Dismiss
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14 }}
                      className="flex flex-wrap items-center justify-between gap-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--fg-subtle)]">
                        <span>
                          Terms, Privacy &amp; one-time unsubscribe appended automatically
                        </span>
                        <span className="tabular-nums text-[var(--fg-muted)]">
                          {wordCount} words
                        </span>
                      </div>
                      <div className="flex w-full items-center gap-3 sm:w-auto">
                        <span className="hidden text-[11px] text-[var(--fg-subtle)] sm:inline">
                          <kbd className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[10px]">
                            Ctrl+Enter
                          </kbd>
                        </span>
                        <button
                          type="button"
                          disabled={!canIssue}
                          onClick={() => setConfirmIssueOpen(true)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Issue Email</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ) : activeTab === "templates" ? (
            <TemplateGallery
              allTemplates={allTemplates}
              filteredTemplates={filteredTemplates}
              customTemplatesCount={customTemplates.length}
              categoryFilter={categoryFilter}
              onCategoryChange={setCategoryFilter}
              templateSearch={templateSearch}
              onSearchChange={setTemplateSearch}
              starredIds={starredIds}
              onToggleStar={toggleStar}
              onUseTemplate={handleUseTemplate}
              onDuplicateTemplate={handleDuplicateTemplate}
              onPreviewTemplate={(template) => {
                setPreviewTemplate(template);
                setPreviewMode("preview");
                setPreviewOpen(true);
              }}
              onEditTemplate={openEditTemplateEditor}
              onDeleteTemplate={(template) => setPendingDeleteTemplate(template)}
            />
          ) : activeTab === "list" ? (
            /* List Tab — Event-driven admin subscriber manager */
            <SubscriberList
              refreshSignal={listRefreshSignal}
              selectedEmails={selectedRecipients}
              onSelectionChange={setSelectedRecipients}
              onIssueSelected={(emails) => {
                setSelectedRecipients(emails);
                setDraft((prev) => ({ ...prev, audience: "all" }));
                setStage("idle");
                setActiveTab("issue");
              }}
              onCountChange={setSubscriberCount}
              onSendTest={(email) => {
                setDraft((prev) => ({
                  ...prev,
                  audience: "test",
                  testEmail: email,
                }));
                setStage("idle");
                setActiveTab("issue");
              }}
            />
          ) : (
            /* History Tab — Persistent RTDB audit log viewer */
            <HistoryLog refreshSignal={historyRefreshSignal} />
          )}

          {/* Slide-over Custom Template Editor Drawer */}
          <AnimatePresence>
            {editorOpen ? (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => {
                    setEditorOpen(false);
                    setEditingTemplateId(null);
                  }}
                  className="absolute inset-0 z-20 bg-black/20 backdrop-blur-[1px]"
                />
                <motion.div
                  initial={{ x: "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "100%" }}
                  transition={{ type: "spring", stiffness: 380, damping: 36 }}
                  className="absolute inset-y-0 right-0 z-30 flex w-full max-w-lg flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl"
                >
                  <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-3">
                    <h2 className="text-sm font-semibold tracking-tight text-[var(--fg)]">
                      {editingTemplateId ? "Edit Template" : "New Template"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setEditorOpen(false);
                        setEditingTemplateId(null);
                      }}
                      aria-label="Close editor"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Close</span>
                    </button>
                  </div>

                  <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                          Template Name
                        </label>
                        <input
                          type="text"
                          value={editorForm.name}
                          onChange={(e) =>
                            setEditorForm((prev) => ({
                              ...prev,
                              name: e.target.value,
                            }))
                          }
                          placeholder="e.g. Friday Ship Note"
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                          Category
                        </label>
                        <select
                          value={editorForm.category}
                          onChange={(e) =>
                            setEditorForm((prev) => ({
                              ...prev,
                              category: e.target.value as TemplateCategory,
                            }))
                          }
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                        >
                          {TEMPLATE_CATEGORIES.filter((c) => c.id !== "all").map(
                            (cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.label}
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                        Short Summary
                      </label>
                      <input
                        type="text"
                        value={editorForm.summary}
                        onChange={(e) =>
                          setEditorForm((prev) => ({
                            ...prev,
                            summary: e.target.value,
                          }))
                        }
                        placeholder="When should you reuse this template?"
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                        Default Subject
                      </label>
                      <input
                        type="text"
                        value={editorForm.subject}
                        onChange={(e) =>
                          setEditorForm((prev) => ({
                            ...prev,
                            subject: e.target.value,
                          }))
                        }
                        placeholder="Subject line..."
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                        Preview Text
                      </label>
                      <input
                        type="text"
                        value={editorForm.previewText}
                        onChange={(e) =>
                          setEditorForm((prev) => ({
                            ...prev,
                            previewText: e.target.value,
                          }))
                        }
                        placeholder="Short inbox summary..."
                        className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                        Body
                      </label>
                      <textarea
                        rows={8}
                        value={editorForm.body}
                        onChange={(e) =>
                          setEditorForm((prev) => ({
                            ...prev,
                            body: e.target.value,
                          }))
                        }
                        placeholder="Use ## for headings and - for bullets."
                        className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs leading-relaxed text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                          Button Label (Optional)
                        </label>
                        <input
                          type="text"
                          value={editorForm.ctaLabel}
                          onChange={(e) =>
                            setEditorForm((prev) => ({
                              ...prev,
                              ctaLabel: e.target.value,
                            }))
                          }
                          placeholder="Read more"
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                          Button URL (Optional)
                        </label>
                        <input
                          type="url"
                          value={editorForm.ctaUrl}
                          onChange={(e) =>
                            setEditorForm((prev) => ({
                              ...prev,
                              ctaUrl: e.target.value,
                            }))
                          }
                          placeholder="https://gauravpatil.site"
                          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border)] px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditorOpen(false);
                        setEditingTemplateId(null);
                      }}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={
                        (!editorForm.name.trim() && !editorForm.subject.trim()) ||
                        !editorForm.body.trim()
                      }
                      onClick={handleSaveEditorForm}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-fg)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {editingTemplateId ? "Save Changes" : "Create Template"}
                      </span>
                    </button>
                  </div>
                </motion.div>
              </>
            ) : null}
          </AnimatePresence>

          {/* Slide-over Preview Drawer (OFF by default — zero 3rd column) */}
          <AnimatePresence>
            {previewOpen ? (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => {
                    setPreviewOpen(false);
                    setPreviewTemplate(null);
                  }}
                  className="absolute inset-0 z-20 bg-black/20 backdrop-blur-[1px]"
                />
                <motion.div
                  initial={{ x: "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "100%" }}
                  transition={{ type: "spring", stiffness: 380, damping: 36 }}
                  className="absolute inset-y-0 right-0 z-30 flex w-full max-w-3xl flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-2xl"
                >
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
                        {(
                          [
                            { id: "preview", label: "Preview", icon: Eye },
                            { id: "html", label: "HTML", icon: FileCode2 },
                            { id: "payload", label: "Payload", icon: Code2 },
                          ] as const
                        ).map(({ id, label, icon: Icon }) => {
                          const active = previewMode === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setPreviewMode(id)}
                              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                active
                                  ? "bg-[var(--surface-elevated)] text-[var(--fg)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {previewMode === "preview" ? (
                        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
                          {(
                            [
                              { id: "desktop", label: "Desktop", icon: Monitor },
                              { id: "mobile", label: "Mobile", icon: Smartphone },
                            ] as const
                          ).map(({ id, label, icon: Icon }) => {
                            const active = previewViewport === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => setPreviewViewport(id)}
                                title={`${label} preview`}
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                                  active
                                    ? "bg-[var(--surface-elevated)] text-[var(--fg)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {previewTemplate ? (
                        <button
                          type="button"
                          onClick={() => handleUseTemplate(previewTemplate)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-[var(--accent-fg)] hover:opacity-90"
                        >
                          <span>Use</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewOpen(false);
                          setPreviewTemplate(null);
                        }}
                        aria-label="Close preview"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Close</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] p-3 sm:p-4">
                    {previewMode === "preview" ? (
                      <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-2.5">
                        {/* Realistic Inbox List Row Preview */}
                        <div className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                          <div className="flex items-center gap-3">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] font-mono text-[10px] font-semibold text-[var(--accent-fg)]">
                              GP
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="truncate text-xs font-semibold text-[var(--fg)]">
                                  Gaurav Patil{" "}
                                  <span className="font-normal text-[var(--fg-subtle)]">
                                    &lt;hello@gauravpatil.site&gt;
                                  </span>
                                </span>
                                <span className="shrink-0 font-mono text-[10px] text-[var(--fg-subtle)]">
                                  now
                                </span>
                              </div>
                              <div className="truncate text-xs text-[var(--fg-muted)]">
                                <span className="font-medium text-[var(--fg)]">
                                  {activePreviewDraft.subject.trim() ||
                                    "Untitled issue"}
                                </span>
                                {activePreviewDraft.previewText.trim()
                                  ? ` — ${activePreviewDraft.previewText.trim()}`
                                  : ""}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Exact Sandboxed HTML Email Frame */}
                        <div
                          className={`mx-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[#f4f4f5] shadow-md transition-[max-width] duration-200 ${
                            previewViewport === "mobile"
                              ? "max-w-[375px] ring-4 ring-black/10"
                              : "max-w-[680px]"
                          }`}
                        >
                          <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-3.5 py-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-zinc-300" />
                              <span className="h-2 w-2 rounded-full bg-zinc-300" />
                              <span className="h-2 w-2 rounded-full bg-zinc-300" />
                            </div>
                            <span className="font-mono text-[10px] text-zinc-500">
                              {previewViewport === "mobile"
                                ? "Mobile · 375px"
                                : "Desktop · Exact HTML"}
                            </span>
                            <span className="font-mono text-[10px] text-zinc-400">
                              {previewViewport === "mobile" ? "iOS/Android" : "Mail"}
                            </span>
                          </div>
                          <iframe
                            title="Email HTML preview"
                            srcDoc={generatedHtml}
                            sandbox=""
                            className="min-h-0 w-full flex-1 border-0 bg-white"
                          />
                        </div>
                      </div>
                    ) : previewMode === "html" ? (
                      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
                        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-4 py-2.5 font-mono text-[11px] text-[var(--fg-subtle)]">
                          <span>Exact generated email HTML</span>
                          <button
                            type="button"
                            onClick={handleCopyHtml}
                            className="inline-flex items-center gap-1 text-[var(--fg)] hover:underline"
                          >
                            <Copy className="h-3 w-3" />
                            <span>{copiedHtml ? "Copied" : "Copy"}</span>
                          </button>
                        </div>
                        <pre className="min-h-0 flex-1 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-[var(--fg-muted)]">
                          {generatedHtml}
                        </pre>
                      </div>
                    ) : (
                      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]">
                        <div className="shrink-0 border-b border-[var(--border)] px-4 py-2.5 font-mono text-[11px] text-[var(--fg-subtle)]">
                          POST /api/issues/send (planned)
                        </div>
                        <pre className="min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-[var(--fg-muted)]">
                          {JSON.stringify(payload, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </motion.div>
              </>
            ) : null}
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Tab Dock (thumb-friendly 1-tap switching below lg) */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--border)] bg-[var(--surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
          {(
            [
              { id: "issue", label: "Issue", icon: Mail },
              {
                id: "templates",
                label: "Templates",
                icon: LayoutTemplate,
              },
              {
                id: "list",
                label: "List",
                icon: Users,
              },
              {
                id: "history",
                label: "History",
                icon: History,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setPreviewOpen(false);
                  setPreviewTemplate(null);
                }}
                className={`relative flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active ? "text-[var(--fg)]" : "text-[var(--fg-subtle)]"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="gn-mobile-tab-bar"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-[var(--accent)]"
                  />
                ) : null}
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Global Confirmation Modals for Costing & Destructive Operations */}
      <ConfirmModal
        open={confirmIssueOpen}
        tone="warn"
        title="Confirm Issue Email & Open List?"
        description="Issuing emails consumes your sending quota and reaches real subscribers. Review the target and subject below before continuing to the latest live List."
        detail={`${
          draft.audience === "test"
            ? `Test: ${draft.testEmail.trim()}`
            : selectedRecipients.length > 0
              ? `Selected (${selectedRecipients.length}): ${selectedRecipients.slice(0, 3).join(", ")}${selectedRecipients.length > 3 ? "…" : ""}`
              : `All Active (${subscriberCount ?? "live"} subscribers)`
        } · ${draft.subject.trim()}`}
        confirmLabel="Confirm & Open List"
        onCancel={() => setConfirmIssueOpen(false)}
        onConfirm={executeIssueAndOpenList}
      />

      <ConfirmModal
        open={confirmResetOpen}
        tone="danger"
        title="Reset current draft?"
        description="This clears your subject, preview text, body, and button fields. Unsaved changes cannot be recovered."
        confirmLabel="Reset Draft"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={executeReset}
      />

      <ConfirmModal
        open={pendingDeleteTemplate !== null}
        tone="danger"
        title="Delete saved template?"
        description="This removes the custom template permanently from your local library."
        detail={pendingDeleteTemplate?.name}
        confirmLabel="Delete Template"
        onCancel={() => setPendingDeleteTemplate(null)}
        onConfirm={() => {
          if (pendingDeleteTemplate) {
            handleDeleteTemplate(pendingDeleteTemplate.id);
          }
          setPendingDeleteTemplate(null);
        }}
      />

      {/* Calm full-viewport frosted sign-out stage matching the login handoff */}
      <AnimatePresence>
        {signingOut ? (
          <motion.div
            key="signout-handoff"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[var(--bg)]/88 p-4 text-center backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
              className="flex flex-col items-center"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--accent)] text-sm font-semibold text-[var(--accent-fg)] shadow-sm">
                GN
              </div>

              <p className="mt-5 text-sm font-medium tracking-tight text-[var(--fg)]">
                Signing out…
              </p>

              <div className="mt-4 h-[2px] w-44 overflow-hidden rounded-full bg-[var(--border)]">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.88, ease: EASE_OUT_EXPO }}
                  className="h-full w-full origin-left rounded-full bg-[var(--accent)]"
                />
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
