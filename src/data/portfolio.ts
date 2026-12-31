export interface FeaturedSystem {
  id: string;
  slug: string;
  eyebrow: string;
  title: string;
  summary: string;
  image: string;
  imageAlt: string;
  tags: string[];
  liveUrl: string;
  githubUrl?: string;
}

export interface EcosystemAppItem {
  id: string;
  indexLabel: string; // "01" .. "08"
  slug: string;
  name: string;
  platform: string;
  summary: string;
  image: string;
  imageAlt: string;
  downloadUrl: string;
  docsUrl: string;
}

export interface EngineeringPrinciple {
  id: string;
  headline: string;
  charLen: number; // exact --len value
  detail: string;
}

export interface CatalogEntry {
  id: string;
  name: string;
  category: string;
  stack: string;
  year: string;
  liveUrl: string;
}

export interface ExperienceRow {
  id: string;
  firstHalf: string;
  secondHalf: string;
  roleMeta: string;
  summary: string;
  icon: string;
  iconAlt: string;
}

export interface ProcessStep {
  step: number;
  title: string;
  summary: string;
}

export interface ClientVoice {
  id: string;
  quote: string;
  author: string;
  role: string;
  avatar: string;
}

export interface EngagementTier {
  id: string;
  label: string;
  headline: string;
  unit: string;
  points: string[];
}

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export interface NavLinkItem {
  label: string;
  href: string;
  external?: boolean;
}

export interface DriftingRow {
  id: string;
  text: string;
  charLen: number;
}

export interface FooterColumn {
  heading: string;
  links: NavLinkItem[];
}

export interface SubViewLink {
  label: string;
  view: "steps" | "terms" | "privacy" | "security" | "aup";
}

export const SITE_META = {
  name: "Gaurav Patil",
  role: "Full Stack Software Engineer & Systems Developer",
  tagline: "Gaurav Patil · Full Stack & Systems Engineer · NeoSOFT & Independent",
  domain: "https://gauravpatil.site",
  email: "hello@gauravpatil.site",
  directEmail: "gaurav@gauravpatil.site",
  githubUrl: "https://github.com/AspiringWebGaurav",
  linkedinUrl: "https://linkedin.com/in/gaurav-patil-profile",
  appsDirectoryUrl: "https://gpops.eu.cc/apps",
  resumePortalUrl: "https://resume.services.gauravpatil.site",
  contactPortalUrl: "https://contact.services.gauravpatil.site",
  supportCoffeeUrl: "https://coffee.patilgaurav.cv",
  ogImage: "/og-image.png",
  logo: "/brand/gp-logo.svg",
  version: "V0.0.1",
  copyright: "© 2026 Gaurav Patil. All rights reserved.",
} as const;

export const NAV_LINKS: NavLinkItem[] = [
  { label: "Projects", href: "#projects" },
  { label: "Apps", href: "#apps" },
  { label: "Experience", href: "#experience" },
  { label: "Resume", href: "https://resume.services.gauravpatil.site", external: true },
  { label: "Live Chat", href: "#live-chat" },
];

export const MOBILE_MENU_LINKS: NavLinkItem[] = [
  { label: "Projects", href: "#projects" },
  { label: "Desktop Apps", href: "#apps" },
  { label: "Principles", href: "#promises" },
  { label: "Catalog", href: "#catalog" },
  { label: "Experience", href: "#experience" },
  { label: "How I Build", href: "#process" },
  { label: "Engagement", href: "#engagement" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
  { label: "Live Chat", href: "#live-chat" },
  {
    label: "Resume Portal",
    href: "https://resume.services.gauravpatil.site",
    external: true,
  },
  {
    label: "Contact Portal",
    href: "https://contact.services.gauravpatil.site",
    external: true,
  },
  {
    label: "Apps Directory",
    href: "https://gpops.eu.cc/apps",
    external: true,
  },
  {
    label: "Support open-source",
    href: "https://coffee.patilgaurav.cv",
    external: true,
  },
];

export const HERO_OPENING = {
  statement:
    "I'm Gaurav Patil — a Full Stack Software Engineer & Systems Developer building fast web platforms, native Rust & Tauri desktop tools, and reliable cloud backends with Next.js, Firebase, and Redis.",
  primaryCta: {
    label: "Explore projects",
    href: "#projects",
  },
  secondaryCta: {
    label: "Read engineering principles",
    href: "#promises",
  },
  visualImage: "/screenshots/hero-gpops.webp",
  visualAlt:
    "GPOPS Ecosystem Apps directory showing Downex, Send2Me, CP, BLE, ScheduleMe, GPN, SC, and GSI by Gaurav Patil",
} as const;

export const FEATURED_HEADING = {
  line1: "Featured",
  line2: "Systems",
  intro:
    "Production web platforms and P2P systems engineered end-to-end — from WebRTC data channels to sub-millisecond edge caching.",
} as const;

export const FEATURED_SYSTEMS: FeaturedSystem[] = [
  {
    id: "proj_01",
    slug: "send2me-p2p-file-transfer",
    eyebrow: "Next.js · WebRTC · Rust",
    title: "Send2Me",
    summary:
      "Up to 10GB direct P2P transfer & folder sync across web and native Rust/Tauri Windows apps with zero cloud storage.",
    image: "/screenshots/send2me.webp",
    imageAlt: "Send2Me peer-to-peer file transfer and live folder sync interface",
    tags: ["WebRTC", "Rust + Tauri", "Zero Cloud"],
    liveUrl: "https://send2me.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/sendme.alt",
  },
  {
    id: "proj_02",
    slug: "switchyy-mode-control",
    eyebrow: "Next.js · Redis · SSE",
    title: "Switchyy",
    summary:
      "Instant Live/Maintenance mode control for web applications without redeployments or server restarts.",
    image: "/screenshots/switchyy.webp",
    imageAlt: "Switchyy real-time application mode orchestration dashboard",
    tags: ["Edge SSE", "Sub-100ms", "22 Modes"],
    liveUrl: "https://switchyy.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/switchy",
  },
  {
    id: "proj_03",
    slug: "daretosend-anonymous-feedback",
    eyebrow: "Next.js 16 · Firestore",
    title: "DareToSend",
    summary:
      "Moderation-first anonymous feedback platform built for honest team and creator insights without the noise.",
    image: "/screenshots/daretosend.webp",
    imageAlt: "DareToSend anonymous feedback workspace and moderation panel",
    tags: ["Zero Login", "Moderation", "Edge Guard"],
    liveUrl: "https://daretosend.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/daretosend",
  },
  {
    id: "proj_04",
    slug: "xurl-smart-url-shortener",
    eyebrow: "Next.js 16 · Upstash Redis",
    title: "XURL",
    summary:
      "Sub-millisecond smart URL shortener with three-tier edge caching, SSRF defense, and real-time analytics.",
    image: "/screenshots/xurl.webp",
    imageAlt: "XURL edge URL shortener and analytics dashboard",
    tags: ["3-Tier Cache", "SSRF Guard", "Analytics"],
    liveUrl: "https://xurl.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/xurl",
  },
];

export const APPS_HEADING = {
  line1: "Desktop &",
  line2: "Edge Suite",
  intro:
    "Lightweight Windows utilities and cross-platform tools built with Rust, Tauri, and Win32 — zero bloatware, zero telemetry.",
} as const;

export const ECOSYSTEM_APPS: EcosystemAppItem[] = [
  {
    id: "app_downex",
    indexLabel: "01",
    slug: "downex",
    name: "Downex",
    platform: "Windows 10/11 x64",
    summary:
      "32-connection download manager in Rust & Tauri with sequential FIFO queues, Chromium auto-catch, and 4 GB low-RAM Eco mode.",
    image: "/screenshots/app-downex.webp",
    imageAlt: "Downex native Windows download manager preview",
    downloadUrl: "https://gphost.eu.cc/raw/downex-desktop?stream=true",
    docsUrl: "https://gpops.eu.cc/apps/downex",
  },
  {
    id: "app_send2me",
    indexLabel: "02",
    slug: "send2me",
    name: "Send2Me Desktop",
    platform: "Windows 10/11 x64",
    summary:
      "Direct peer-to-peer file transfer and live folder sync powered by Iroh QUIC transport and silent atomic OTA updates.",
    image: "/screenshots/app-send2me.webp",
    imageAlt: "Send2Me Desktop P2P transfer dashboard",
    downloadUrl: "https://gphost.eu.cc/raw/send2me-desktop",
    docsUrl: "https://gpops.eu.cc/apps/send2me",
  },
  {
    id: "app_cp",
    indexLabel: "03",
    slug: "cp",
    name: "CP Engine",
    platform: "Windows 10/11 x64",
    summary:
      "Hardware-accelerated Rust clipboard and file copy engine starting under 15 MB RAM with zero bloatware.",
    image: "/screenshots/app-cp.webp",
    imageAlt: "CP Engine Windows file and clipboard utility preview",
    downloadUrl: "https://gphost.eu.cc/raw/cp-desktop",
    docsUrl: "https://gpops.eu.cc/apps/cp",
  },
  {
    id: "app_ble",
    indexLabel: "04",
    slug: "ble",
    name: "BLE",
    platform: "Windows 10/11 x64",
    summary:
      "Battery Lock Engine talking directly to laptop hardware controllers from the Windows tray to cap charge levels.",
    image: "/screenshots/app-ble.webp",
    imageAlt: "BLE Battery Lock Engine tray utility preview",
    downloadUrl: "https://gphost.eu.cc/raw/ble-desktop",
    docsUrl: "https://gpops.eu.cc/apps/ble",
  },
  {
    id: "app_scheduleme",
    indexLabel: "05",
    slug: "sm",
    name: "ScheduleMe",
    platform: "Windows 10/11 x64",
    summary:
      "Distraction-free Windows shutdown, restart, and power scheduler in Rust & Tauri with instant pure binary handoff.",
    image: "/screenshots/app-sm.webp",
    imageAlt: "ScheduleMe Windows power scheduler preview",
    downloadUrl: "https://gphost.eu.cc/raw/scheduleme-desktop",
    docsUrl: "https://gpops.eu.cc/apps/sm",
  },
  {
    id: "app_gpn",
    indexLabel: "06",
    slug: "gpn",
    name: "GPN Notes",
    platform: "Windows, Android & Web",
    summary:
      "Private local-first personal notes across Windows, Android, and Web engineered for instant capture and clean sync.",
    image: "/screenshots/app-gpn.webp",
    imageAlt: "GPN Notes encrypted workspace preview",
    downloadUrl: "https://gphost.eu.cc/raw/gpn-desktop",
    docsUrl: "https://gpops.eu.cc/apps/gpn",
  },
  {
    id: "app_sc",
    indexLabel: "07",
    slug: "sc",
    name: "SC Capture",
    platform: "Windows 10/11 x64",
    summary:
      "Pure Rust & Win32 screen capture utility grabbing monitors 100% in RAM with Ctrl+Shift+G for zero SSD wear.",
    image: "/screenshots/app-sc.webp",
    imageAlt: "SC Capture zero-SSD-wear screen capture utility",
    downloadUrl: "https://gphost.eu.cc/raw/sc-desktop",
    docsUrl: "https://gpops.eu.cc/apps/sc",
  },
  {
    id: "app_gsi",
    indexLabel: "08",
    slug: "gsi",
    name: "GSI",
    platform: "Windows 10/11 x64",
    summary:
      "Taskbar network speed indicator and daily data tracker in Rust & Direct2D sitting cleanly beside the system tray.",
    image: "/screenshots/app-gsi.webp",
    imageAlt: "GSI Windows taskbar speed indicator interface",
    downloadUrl: "https://gphost.eu.cc/raw/gsi-desktop",
    docsUrl: "https://gpops.eu.cc/apps/gsi",
  },
];

export const PRINCIPLES_HEADING = {
  line1: "Four",
  line2: "Principles",
  intro:
    "Non-negotiable standards across every web platform, cloud API, and native Windows binary I ship.",
} as const;

export const ENGINEERING_PRINCIPLES: EngineeringPrinciple[] = [
  {
    id: "prin_01",
    headline: "Zero telemetry.",
    charLen: 15,
    detail:
      "Every desktop utility and public web tool respects user autonomy — no ad pixels, no behavioral fingerprinting, and no silent background tracking.",
  },
  {
    id: "prin_02",
    headline: "Sub-100ms edge.",
    charLen: 15,
    detail:
      "Hot paths resolve at the edge via Upstash Redis, direct-to-R2 presigned streams, and Server-Sent Events without cold server bottlenecks.",
  },
  {
    id: "prin_03",
    headline: "Cryptographic trust.",
    charLen: 20,
    detail:
      "Client-side AES-256-GCM encryption, HMAC-SHA256 verification, Cloudflare Turnstile gates, and SSRF validation guard data in transit and at rest.",
  },
  {
    id: "prin_04",
    headline: "Built to ship.",
    charLen: 14,
    detail:
      "Strict TypeScript contracts, clean Win32/Rust binaries under 15 MB idle RAM, and resilient atomic OTA updates keep production systems reliable.",
  },
];

export const CATALOG_HEADING = {
  line1: "Systems",
  line2: "Catalog",
  intro:
    "Published production platforms, cloud infrastructure, and enterprise engagements shipped across web and desktop.",
} as const;

export const PUBLISHED_CATALOG: CatalogEntry[] = [
  {
    id: "proj_16",
    name: "GPHost",
    category: "Ephemeral File Transit & Direct R2 Cloud",
    stack: "Next.js 16 · R2 · Redis",
    year: "2026",
    liveUrl: "https://gphost.eu.cc/",
  },
  {
    id: "proj_05",
    name: "GPMAS",
    category: "Enterprise Mail Scheduling & Automation",
    stack: "Next.js · Firebase · Failover",
    year: "2025",
    liveUrl: "https://gpmas.eu.cc/",
  },
  {
    id: "proj_06",
    name: "GMP",
    category: "Enterprise Operations & RBAC Portal",
    stack: "Next.js · RTDB · OAuth PKCE",
    year: "2025",
    liveUrl: "https://gauravmanagementportal.eu.cc/",
  },
  {
    id: "proj_07",
    name: "GPDrive",
    category: "Encrypted Personal Cloud Storage",
    stack: "Next.js · Firestore · OAuth",
    year: "2025",
    liveUrl: "https://gpdrive.eu.cc/",
  },
  {
    id: "proj_08",
    name: "MyFit",
    category: "Cross-Platform Workout & Fitness Suite",
    stack: "Next.js · Rust · Tauri",
    year: "2025",
    liveUrl: "https://myfit.eu.cc/",
  },
  {
    id: "proj_09",
    name: "GPNotes",
    category: "Encrypted Knowledge Workspace",
    stack: "Next.js · Firestore · E2EE",
    year: "2025",
    liveUrl: "https://gpnotes.eu.cc/",
  },
  {
    id: "proj_13",
    name: "Gaurav Watch",
    category: "Precision Chronograph & Time Dashboard",
    stack: "Next.js · React · TypeScript",
    year: "2025",
    liveUrl: "https://gauravwatch.eu.cc/",
  },
  {
    id: "proj_14",
    name: "Connect Gaurav",
    category: "Unified Developer Social & Scheduling Hub",
    stack: "Next.js · React · Tailwind",
    year: "2025",
    liveUrl: "https://connectgaurav.eu.cc/",
  },
  {
    id: "proj_15",
    name: "Deggy",
    category: "Enterprise Guard Tour B2B Platform",
    stack: "WordPress · WooCommerce",
    year: "2024",
    liveUrl: "https://deggy.com/",
  },
];

export const EXPERIENCE_HEADING = {
  line1: "Work",
  line2: "Experience",
  intro:
    "Enterprise platforms by week, independent contracting on weekends, and open-source systems architecture.",
} as const;

export const EXPERIENCE_ROWS: ExperienceRow[] = [
  {
    id: "exp_02",
    firstHalf: "NeoSOFT",
    secondHalf: "Engineer",
    roleMeta: "Software Engineer · 2022 – Present",
    summary:
      "Engineering enterprise web platforms with React, Next.js, and TypeScript — delivering 99.98% uptime, 42% faster LCP, and hardened API boundaries.",
    icon: "/exp2.svg",
    iconAlt: "Software Engineer emblem at NeoSOFT",
  },
  {
    id: "exp_03",
    firstHalf: "Weekend",
    secondHalf: "Contract",
    roleMeta: "Independent Contractor · 2023 – Present",
    summary:
      "Delivering bespoke ERPs, edge shorteners, and cloud automation portals on weekends (Sat – Sun) under strict SLAs and IP governance.",
    icon: "/exp3.svg",
    iconAlt: "Independent Weekend Contracting emblem",
  },
  {
    id: "exp_04",
    firstHalf: "Open",
    secondHalf: "Source",
    roleMeta: "Product & Systems Architect · 2024 – Present",
    summary:
      "Building production SaaS platforms and native Rust & Tauri Windows utilities including Send2Me, Switchyy, DareToSend, XURL, and Downex.",
    icon: "/exp4.svg",
    iconAlt: "Open Source Product and Systems Architecture emblem",
  },
  {
    id: "exp_01",
    firstHalf: "Masai",
    secondHalf: "School",
    roleMeta: "Full Stack Web Trainee · 2021 – 2022",
    summary:
      "Completed 1,200+ hours of intensive full-stack engineering training covering MERN architecture, data structures, and collaborative builds.",
    icon: "/exp1.svg",
    iconAlt: "Masai School Full Stack Web Training emblem",
  },
];

export const PROCESS_HEADING = {
  line1: "How I",
  line2: "Build",
  intro:
    "From system architecture and contract governance to production hardening and zero-downtime rollout.",
} as const;

export const PROCESS_STEPS: ProcessStep[] = [
  {
    step: 1,
    title: "Architecture & Docs",
    summary:
      "Every build starts with system design research, clear data models, API boundaries, and explicit IP/SLA terms before writing code.",
  },
  {
    step: 2,
    title: "Modular Engineering",
    summary:
      "Type-safe TypeScript, clean React/Next.js or Rust modules, and milestone checkpoints keep delivery predictable and maintainable.",
  },
  {
    step: 3,
    title: "Security Hardening",
    summary:
      "End-to-end type checking, Cloudflare Turnstile guards, edge rate-limiting, and cryptographic validation verify every boundary.",
  },
  {
    step: 4,
    title: "Launch & Evolution",
    summary:
      "Zero-downtime rollouts, atomic OTA binary handoffs, complete documentation, and ongoing production reliability monitoring.",
  },
];

export const VOICES_HEADING = {
  line1: "Client",
  line2: "Voices",
} as const;

export const CLIENT_VOICES: ClientVoice[] = [
  {
    id: "test_01",
    quote:
      "Gaurav engineered a robust client portal and digital workflow system for Vatvruksha Engineering. His technical precision and proactive communication made a substantial impact on our operations.",
    author: "Saurabh Patil",
    role: "Founder & Technical Director, Vatvruksha Engineering",
    avatar: "/testimonials/saurabh-patil.webp",
  },
  {
    id: "test_02",
    quote:
      "Partnering with Gaurav gave Gurudatta Group of Services a modern digital platform and automated tracking workflows. He took full architectural ownership with zero compromise on delivery timelines.",
    author: "Akash Ekshinge",
    role: "Managing Director, Gurudatta Group of Services",
    avatar: "/testimonials/akash-ekshinge.webp",
  },
  {
    id: "test_03",
    quote:
      "Gaurav modernized our presence with a fast responsive web app, digital menu architecture, and table reservation flows for Palash Resto and FineDine. Guests love the fluid UX.",
    author: "Shubham Patil",
    role: "Managing Partner, Palash Resto and FineDine",
    avatar: "/testimonials/shubham-patil.webp",
  },
  {
    id: "test_04",
    quote:
      "Gaurav built our enterprise operations portal (GMP) under strict NDA terms with granular RBAC, automated audit logs, and unified analytics. Flawless security and code quality.",
    author: "Operations Director",
    role: "Enterprise ERP Management · NDA Client",
    avatar: "/profile.webp",
  },
  {
    id: "test_05",
    quote:
      "Contracted Gaurav to deploy the XURL edge shortener for our campaign infrastructure. Handles high request volume with sub-millisecond redirects and real-time geo-analytics.",
    author: "Head of Growth & Infra",
    role: "High-Volume Marketing SaaS · NDA Client",
    avatar: "/profile.webp",
  },
  {
    id: "test_06",
    quote:
      "Integrated Switchyy into our deployment workflow. Gaurav's zero-restart maintenance toggle eliminated customer friction and kept 99.99% uptime compliance across production.",
    author: "Lead DevOps Engineer",
    role: "FinTech Web Infrastructure · NDA Client",
    avatar: "/profile.webp",
  },
  {
    id: "test_07",
    quote:
      "Commissioned an internal DareToSend deployment for our teams. End-to-end anonymity guarantees and automated moderation filters created an honest, safe feedback channel.",
    author: "People & Culture Lead",
    role: "Corporate Pulse Feedback · NDA Client",
    avatar: "/profile.webp",
  },
  {
    id: "test_08",
    quote:
      "Gaurav engineered a private, client-side encrypted cloud storage workspace with chunked uploads and signed authorization tokens. Outstanding attention to data privacy.",
    author: "Compliance & Security Officer",
    role: "Private Cloud Storage · NDA Client",
    avatar: "/profile.webp",
  },
  {
    id: "test_09",
    quote:
      "Overhauled our transactional email routing with dual-relay failover and verification webhooks, cutting delivery drop-offs to zero with instant dispatch latency.",
    author: "Marketing Operations Lead",
    role: "Transactional Messaging Relay · NDA Client",
    avatar: "/profile.webp",
  },
];

export const ENGAGEMENT_HEADING = {
  line1: "Ways to",
  line2: "Work",
  intro:
    "Clear engagement scopes for engineering teams, startups, and enterprise clients.",
} as const;

export const ENGAGEMENT_TIERS: EngagementTier[] = [
  {
    id: "tier_fullstack",
    label: "Web & Cloud Architecture",
    headline: "Full-Stack Systems",
    unit: "Next.js 16 · React 19 · Cloud",
    points: [
      "App Router, RSC & edge caching",
      "Firebase, Firestore, R2 & Upstash Redis",
      "Turnstile, OAuth PKCE & Brevo transactional mail",
    ],
  },
  {
    id: "tier_native",
    label: "Windows & Systems Tools",
    headline: "Native & Desktop",
    unit: "Rust · Tauri v2 · Win32",
    points: [
      "Under 15 MB idle RAM footprint",
      "Atomic NTFS shadow-swap OTA pipelines",
      "QUIC / WebRTC direct P2P & system tray daemons",
    ],
  },
  {
    id: "tier_weekend",
    label: "Advisory & Delivery",
    headline: "Weekend Consulting",
    unit: "Sat – Sun · Signed SLA",
    points: [
      "Architecture audits & performance tuning",
      "Milestone-based builds with written IP terms",
      "Full NDA compliance & clean code handoff",
    ],
  },
];

export const ENGAGEMENT_PORTAL_STRIP = {
  statement:
    "Looking for verified credentials, candidate status, or direct recruiter access?",
  ctaLabel: "Open Resume Portal",
  ctaUrl: "https://resume.services.gauravpatil.site",
} as const;

export const FAQ_HEADING = {
  line1: "Common",
  line2: "Questions",
} as const;

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    id: "faq_01",
    question: "What is your core stack across web and desktop?",
    answer:
      "On the web, I build with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Firebase/Firestore, PostgreSQL, Upstash Redis, and Cloudflare R2. For native Windows desktop utilities, I use Rust, Tauri v2, Tokio, Direct2D, and Win32 APIs.",
  },
  {
    id: "faq_02",
    question: "How does your weekly vs. weekend availability work?",
    answer:
      "Monday through Friday I work full-time as a Software Engineer at NeoSOFT. On weekends (Saturday and Sunday), I take on scoped independent consulting, architecture audits, and full-stack or native desktop builds under signed SLAs.",
  },
  {
    id: "faq_03",
    question: "How do your Windows apps stay under 15 MB RAM with silent updates?",
    answer:
      "Utilities like CP Engine, GSI, ScheduleMe, and Downex avoid heavy background runtimes by pairing native Rust/Win32 engines with compact UIs, zero telemetry daemons, and in-process NTFS shadow-swap OTA updates with automatic rollback protection.",
  },
  {
    id: "faq_04",
    question: "Do you work under NDAs and formal IP transfer agreements?",
    answer:
      "Yes. Enterprise and weekend client engagements — including GMP ERP, private cloud storage, and DevOps tooling — operate under mutual NDAs and explicit written contracts where client deliverables transfer cleanly at milestone completion.",
  },
  {
    id: "faq_05",
    question: "Where can recruiters access your verified resume and contact portal?",
    answer:
      "Verified hiring managers can open the isolated candidate credentials portal at resume.services.gauravpatil.site (protected by 30-minute HMAC sessions) or reach out via contact.services.gauravpatil.site.",
  },
  {
    id: "faq_06",
    question: "Can engineering teams inspect your code quality before hiring?",
    answer:
      "Yes. Public repositories and code showcases for Send2Me, Switchyy, DareToSend, XURL, Downex, CP Engine, and BLE are available on GitHub at github.com/AspiringWebGaurav.",
  },
];

export const CONTACT_DRIFT_ROWS: DriftingRow[] = [
  { id: "row_1", text: "Let's build.", charLen: 12 },
  { id: "row_2", text: "Clean systems.", charLen: 14 },
  { id: "row_3", text: "Ready to ship.", charLen: 14 },
];

export const CONTACT_TOPICS: string[] = [
  "Full-Stack Web Platform",
  "Rust & Tauri Desktop App",
  "Weekend Consulting / Audit",
  "Recruitment / Role Inquiry",
];

export const CONTACT_DETAILS = {
  formHeading: "Send an inquiry",
  emails: [
    { label: "hello@gauravpatil.site", href: "mailto:hello@gauravpatil.site" },
    { label: "gaurav@gauravpatil.site", href: "mailto:gaurav@gauravpatil.site" },
  ],
  portals: [
    {
      label: "GPOPS Apps",
      sub: "gpops.eu.cc/apps",
      href: "https://gpops.eu.cc/apps",
      external: true,
    },
    {
      label: "Resume Portal",
      sub: "resume.services.gauravpatil.site",
      href: "https://resume.services.gauravpatil.site",
      external: true,
    },
    {
      label: "Contact Portal",
      sub: "contact.services.gauravpatil.site",
      href: "https://contact.services.gauravpatil.site",
      external: true,
    },
    {
      label: "All Projects",
      sub: "21 shipped systems",
      href: "/projects",
      external: true,
    },
    {
      label: "GitHub",
      sub: "AspiringWebGaurav",
      href: "https://github.com/AspiringWebGaurav",
      external: true,
    },
    {
      label: "LinkedIn",
      sub: "gaurav-patil-profile",
      href: "https://linkedin.com/in/gaurav-patil-profile",
      external: true,
    },
  ],
  weekSchedule: [
    { day: "Mon", open: false },
    { day: "Tue", open: false },
    { day: "Wed", open: false },
    { day: "Thu", open: false },
    { day: "Fri", open: false },
    { day: "Sat", open: true },
    { day: "Sun", open: true },
  ],
  availability: [
    "Mon–Fri: NeoSOFT Full-Time",
    "Sat–Sun: Weekend Contracting (Open)",
  ],
} as const;

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    heading: "Explore",
    links: [
      { label: "Featured Systems", href: "#projects" },
      { label: "Desktop & Edge Suite", href: "#apps" },
      { label: "Systems Catalog", href: "#catalog" },
      { label: "Work Experience", href: "#experience" },
      { label: "Live Chat", href: "#live-chat" },
    ],
  },
  {
    heading: "Apps & Portals",
    links: [
      { label: "Apps Directory", href: "https://gpops.eu.cc/apps", external: true },
      {
        label: "Resume Portal",
        href: "https://resume.services.gauravpatil.site",
        external: true,
      },
      {
        label: "Contact Gateway",
        href: "https://contact.services.gauravpatil.site",
        external: true,
      },
      { label: "Send2Me Web", href: "https://send2me.eu.cc/", external: true },
      {
        label: "Support open-source",
        href: "https://coffee.patilgaurav.cv",
        external: true,
      },
    ],
  },
  {
    heading: "Profiles & Legal",
    links: [
      {
        label: "GitHub",
        href: "https://github.com/AspiringWebGaurav",
        external: true,
      },
      {
        label: "LinkedIn",
        href: "https://linkedin.com/in/gaurav-patil-profile",
        external: true,
      },
      { label: "Email Gaurav", href: "mailto:hello@gauravpatil.site", external: true },
      { label: "FAQ & Terms", href: "#faq" },
    ],
  },
];

export const FOOTER_WORDMARK = {
  text: "Gaurav Patil",
  charLen: 12,
} as const;

export const FOOTER_SUBVIEWS: SubViewLink[] = [
  { label: "Pipeline", view: "steps" },
  { label: "Terms", view: "terms" },
  { label: "Privacy", view: "privacy" },
  { label: "Security", view: "security" },
  { label: "AUP", view: "aup" },
];
