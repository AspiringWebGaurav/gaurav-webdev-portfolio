export interface ProjectCaseStudy {
  slug: string;
  projectId: string;
  title: string;
  subtitle: string;
  category: string;
  role: string;
  timeline: string;
  technologies: string[];
  liveUrl: string;
  docsUrl?: string;
  githubUrl?: string;
  desktopGithubUrl?: string;
  coverImage: string;
  images?: string[];
  licenseStatus: string;
  contractStatus: string;
  licenseDetails: string;
  overview: string;
  architecture: {
    title: string;
    description: string;
    points: string[];
  };
  challenges: {
    title: string;
    solution: string;
  }[];
  features: string[];
  results: string[];
  publishedDate?: string;
  readingTime?: string;
}

export const PROJECT_CASE_STUDIES: Record<string, ProjectCaseStudy> = {
  "gphost-cloud-transit": {
    slug: "gphost-cloud-transit",
    projectId: "proj_16",
    title: "GPHost — Smart Ephemeral File Transit & Direct Cloud Sharing",
    subtitle:
      "Fast, simple file sharing and direct-to-cloud transit up to 1 GB with zero wait times, secret password locks, auto-expiring links, and live visitor stats.",
    category: "Cloud File Transit & Zero-Knowledge Storage",
    role: "Lead Full Stack & Cloud Systems Engineer",
    timeline: "September 2026",
    publishedDate: "September 14, 2026",
    readingTime: "4 min read",
    technologies: [
      "Next.js 16 (Turbopack)",
      "React 19",
      "TypeScript",
      "Tailwind CSS v4",
      "Cloudflare R2 (S3 API)",
      "Supabase PostgreSQL",
      "Upstash Redis",
      "Web Crypto API (AES-GCM-256)",
      "XURL Shortlink Integration",
    ],
    liveUrl: "https://gphost.eu.cc/",
    docsUrl: "https://gphost.eu.cc/docs",
    githubUrl: "https://github.com/AspiringWebGaurav/gphost",
    coverImage: "/projects/gphost/cover.webp",
    images: [
      "/projects/gphost/cover.webp",
      "/projects/gphost/features.webp",
      "/projects/gphost/dashboard.webp",
      "/projects/gphost/mobile.webp",
      "/projects/gphost/api.webp",
    ],
    licenseStatus: "Proprietary Cloud Platform · Zero Egress Architecture",
    contractStatus: "Independent Production Platform & Production Terms",
    licenseDetails:
      "GPHost is an independent, production-grade cloud transit platform engineered by Gaurav Patil. All frontend UI components, direct-to-object presigned upload handlers, and zero-knowledge cryptographic modules are governed under proprietary IP and production service terms.",
    overview:
      "GPHost is a modern web application designed to make sharing files as quick, simple, and safe as possible. Most traditional file transfer sites make your files wait in long server lines, which slows down transfers and can compromise privacy. GPHost solves this by letting your web browser upload directly to high-speed Cloudflare R2 cloud storage. You can send large files up to 1 GB in seconds, protect them with secret passwords, set them to self-destruct after one download, and get clean direct links to display photos or play videos on blogs and websites without annoying ads or wrapper pages.",
    architecture: {
      title: "Direct Browser-to-Cloud Transit (No Slow Middleman)",
      description:
        "Engineered with a direct-to-storage design: your web browser sends files straight to Cloudflare R2 storage using secure temporary upload leases, completely avoiding slow web servers.",
      points: [
        "Lightning-Fast Uploads: Files stream directly from your device to Cloudflare R2 without going through intermediary servers, giving you maximum upload speed.",
        "Smart Piece-by-Piece Uploading: Big files up to 1 GB are split into small 5 MB pieces and uploaded in parallel, with automatic retries if your internet hiccups.",
        "Secret In-Browser Encryption: Before any sensitive file leaves your computer, your browser can lock it with bank-grade AES-256 encryption. The secret key stays in the URL link and is never sent to our servers.",
        "Automatic Self-Destruction: Supports 'Burn-on-Open' (destroys the file 60 seconds after first viewing) and single-use links that delete the file as soon as it is downloaded once.",
        "Real-Time Visitor Insights: See live download counts and an interactive world map showing which countries your visitors came from, without any tracking cookies.",
      ],
    },
    challenges: [
      {
        title: "Uploading large 1 GB files smoothly without freezing the browser or dropping out",
        solution:
          "Built a smart upload manager that slices large files into 5 MB chunks, handles parallel uploads, and verifies every chunk with a SHA-256 checksum so you never lose progress.",
      },
      {
        title: "Keeping confidential files 100% private without having to trust server administrators",
        solution:
          "Implemented native browser-based Web Crypto AES-256 encryption. The encryption key is stored only in the URL hash fragment (#key=...), which web browsers never transmit across the internet to the server.",
      },
      {
        title: "Preventing old, forgotten files from lingering forever and wasting cloud storage space",
        solution:
          "Created automated self-destruct timers and database cleanups. The instant a countdown timer hits zero or a single-use download finishes, the file is permanently deleted from cloud storage.",
      },
    ],
    features: [
      "Fast uploads up to 1 GB for videos, photos, PDFs, documents, and zip archives",
      "Burn-on-open links that self-destruct 60 seconds after the recipient opens them",
      "Single-use download links that permanently delete the file after 1 download",
      "Custom PIN and password locks to keep shared files safe from strangers",
      "Flexible expiry timers: 10 minutes, 1 hour, 1 day, 7 days, 30 days, or permanent",
      "Direct raw CDN links (/raw/[slug]) for embedding photos and media in READMEs and blogs",
      "Live view statistics with an interactive world map showing visitor country locations",
      "Developer API for uploading files right from your computer terminal using curl or Node.js",
      "Instant QR code generation for quick file downloads using any smartphone camera",
    ],
    results: [
      "Over 95% faster initial upload start times by bypassing intermediate web servers",
      "Zero server bandwidth and disk storage costs for all file transits",
      "100% client-side cryptographic privacy with zero plain-text leaks to backend servers",
      "Live production platform running on gphost.eu.cc backed by Vercel Edge compute and Cloudflare R2",
    ],
  },
  "send2me-p2p-file-transfer": {
    slug: "send2me-p2p-file-transfer",
    projectId: "proj_01",
    title: "Send2Me — Secure P2P File Transfer & Native Desktop Client",
    subtitle: "Direct peer-to-peer file transfers up to 10GB directly between devices with zero cloud storage, complete privacy, and native desktop apps.",
    category: "P2P Systems & Full-Stack Web Application",
    role: "Lead Systems & Full-Stack Engineer",
    timeline: "2026",
    technologies: ["Next.js 15", "WebRTC", "Rust", "Tauri", "Iroh QUIC", "TypeScript", "Tailwind CSS", "Firebase Signaling", "End-to-End Encryption"],
    liveUrl: "https://send2me.eu.cc/",
    docsUrl: "https://send2me.apps.gauravpatil.site",
    githubUrl: "https://github.com/AspiringWebGaurav/sendme.alt",
    desktopGithubUrl: "https://github.com/AspiringWebGaurav/send2me-rust-app",
    coverImage: "/projects/send2me/cover.webp",
    images: [
      "/projects/send2me/cover.webp",
      "/projects/send2me/dashboard.webp",
      "/projects/send2me/features.webp",
      "/projects/send2me/mobile.webp",
    ],
    licenseStatus: "MIT Open Source (Desktop App) & Partial Open Source Core (Web)",
    contractStatus: "Client Contract & Independent Commercial IP",
    licenseDetails:
      "The companion native desktop client (Rust/Tauri) is 100% open source under the MIT License with public GitHub Actions CI/CD workflows and automated multi-platform release binaries. The web client core engine is MIT licensed with private production deployment infrastructure governed by client agreement.",
    overview:
      "Send2Me is a zero-knowledge, high-throughput peer-to-peer file transfer ecosystem. It bypasses server bandwidth limits by establishing encrypted direct browser-to-browser WebRTC data channels and native OS sockets. Files up to 10GB stream directly from sender RAM to receiver RAM without touching any cloud disk or database, ensuring complete privacy, zero bandwidth costs, and automatic token self-destruction upon session termination.",
    architecture: {
      title: "Direct WebRTC Data Channels & Rust Native Engine",
      description:
        "Engineered with a dual-tier architecture: a responsive Next.js 15 web client leveraging browser RTCDataChannel with backpressure streaming, and a native Rust & Tauri desktop application capable of multi-threaded disk I/O and low-level NAT traversal.",
      points: [
        "Chunked binary streaming with dynamic buffer threshold monitoring to eliminate browser memory spikes on 10GB transfers.",
        "Ephemeral Firebase signaling channel with cryptographically random room tokens that self-destruct immediately on disconnect.",
        "Cross-platform Rust/Tauri native binaries compiled for Windows (x64, MSI, portable), macOS (Apple Silicon & Intel), and Linux (AppImage, deb).",
      ],
    },
    challenges: [
      {
        title: "Preventing browser tab crashes during multi-gigabyte transfers",
        solution:
          "Implemented reactive chunking (64KB chunks) with RTCDataChannel bufferedAmount flow-control, pausing reads from the File API until the OS network buffer drained below low-water marks.",
      },
      {
        title: "Symmetric NAT traversal without expensive TURN server relays",
        solution:
          "Configured optimized ICE candidate gathering with automatic fallback negotiation, achieving direct peer connectivity across distinct networks in over 92% of organic test connections.",
      },
    ],
    features: [
      "Up to 10GB single file transfers directly peer-to-peer",
      "End-to-end encrypted with zero server storage",
      "No account signup, tracking, or persistent logs",
      "Automatic token and signaling channel self-destruction on disconnect",
      "Native Windows v0.0.1 desktop app (Send2MeSetup.exe) with live folder sync and silent OTA updates",
    ],
    results: [
      "Sub-second signaling handshake with 100% serverless transfer bandwidth costs",
      "Over 90MB/s local transfer throughput achieved on Gigabit LAN tests",
      "Production Windows base release v0.0.1 hosted on GPHost R2 with send2me.eu.cc & send2me.apps.gauravpatil.site portals",
    ],
  },

  "switchyy-mode-control": {
    slug: "switchyy-mode-control",
    projectId: "proj_02",
    title: "Switchyy — Real-Time App Mode Control",
    subtitle: "Instant Live and Maintenance mode control for web apps without redeployments or server restarts, backed by sub-100ms Edge SSE.",
    category: "Real-Time SaaS Platform & Developer Infrastructure",
    role: "Lead Full Stack & Systems Architect",
    timeline: "2026",
    technologies: [
      "Next.js 15",
      "TypeScript",
      "Tailwind CSS",
      "Server-Sent Events (SSE)",
      "Edge Middleware",
      "Redis KV Caching",
      "RESTful Decision API",
      "Universal SDK Embed",
    ],
    liveUrl: "https://switchyy.eu.cc/",
    docsUrl: "https://switchyy.eu.cc/docs",
    githubUrl: "https://github.com/AspiringWebGaurav/switchy",
    coverImage: "/projects/switchyy/cover.webp",
    images: [
      "/projects/switchyy/cover.webp",
      "/projects/switchyy/dashboard.webp",
      "/projects/switchyy/features.webp",
      "/projects/switchyy/mobile.webp",
    ],
    licenseStatus: "Proprietary Commercial SaaS (Public Code Showcase)",
    contractStatus: "Client Contract Signed & Production SaaS Terms",
    licenseDetails:
      "Operates under a formal Proprietary Commercial Software License (All rights reserved). The GitHub repository is maintained as an open architecture and code quality showcase for engineering teams and recruiters, backed by signed client service contracts and protected rate-limited API infrastructure.",
    overview:
      "Switchyy is a high-availability real-time mode control and feature flagging platform designed for mission-critical web applications. It eliminates the need for emergency Git commits or cold rebuilds during deployments, maintenance windows, outages, or beta rollouts. By embedding a single lightweight script tag or consuming the sub-100ms decision API, teams can flip any app between 22 built-in operational modes—or trigger custom branded overlays—in under 100 milliseconds via Server-Sent Events (SSE) and Edge caching.",
    architecture: {
      title: "Edge Decision Engine, Server-Sent Events & Redis KV",
      description:
        "Engineered with a low-latency 3-tier topology: a Next.js 15 control dashboard with instant project scopes, an Edge-optimized Decision API backed by in-memory Redis KV caching, and a persistent Server-Sent Events (SSE) push channel for zero-refresh client propagation.",
      points: [
        "Sub-100ms Edge decision resolution cached via Redis KV to serve high-traffic inbound client requests with zero database degradation.",
        "Real-time Server-Sent Events (SSE) streaming channel pushing mode state changes to all active browser sessions instantaneously.",
        "Granular development suppression filters allowing developers to blanket-hide or whitelist maintenance overlays across localhost, preview environments, or specific subdomains.",
        "Fail-open architecture ensuring client applications continue normal execution even during extreme upstream network partitions.",
      ],
    },
    challenges: [
      {
        title: "Propagating mode switches instantly to thousands of open tabs without polling",
        solution:
          "Architected a persistent Server-Sent Events (SSE) event bus with lightweight heartbeat pings and automatic reconnect backoff, replacing expensive client polling with sub-100ms reactive push delivery.",
      },
      {
        title: "Preventing client-side overlay flicker or Layout Shift (CLS = 0)",
        solution:
          "Designed the embeddable script (switchy.js) to evaluate state before paint using pre-warmed Edge headers, injecting the frosted-glass maintenance overlay smoothly with zero cumulative layout shift.",
      },
      {
        title: "Granular multi-tenant project isolation with strict rate-limiting",
        solution:
          "Implemented public-key project hashing and sliding-window rate limiters (60 req/min/IP) in Edge middleware to prevent DDoS amplification while maintaining sub-millisecond decision throughput.",
      },
    ],
    features: [
      "Instant 1-click mode switching across 22 built-in operational states",
      "Dynamic Scheduled Maintenance, Incident, Offline, and Beta overlays",
      "Real-time Server-Sent Events (SSE) client updates with zero page refresh",
      "Granular development environment suppression (localhost & staging controls)",
      "Universal embeddable script supporting React, Next.js, Vue, Nuxt, Svelte, Astro, and plain HTML",
      "Sub-100ms decision API endpoint with Redis KV caching and fail-open resilience",
      "Custom preset templates storing tailored messages, button CTAs, and redirect destinations",
    ],
    results: [
      "Sub-100ms global Edge decision latency verified across multi-region benchmarks",
      "Zero redeployments required for live emergency maintenance and feature toggling",
      "Zero layout shift (CLS = 0) on client DOM injection with frosted glass aesthetics",
      "60 req/min/IP rate-limited Edge API delivering 99.99% uptime availability",
    ],
  },

  "daretosend-anonymous-feedback": {
    slug: "daretosend-anonymous-feedback",
    projectId: "proj_03",
    title: "DareToSend — Moderation-First Anonymous Feedback Platform",
    subtitle: "A professional, moderation-first anonymous feedback platform built for honest insights without the noise.",
    category: "Full-Stack SaaS & Moderation Systems",
    role: "Creator & Full-Stack Systems Architect",
    timeline: "2026",
    technologies: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "Firebase Auth",
      "Cloud Firestore",
      "Edge Middleware",
      "Content Moderation Engine",
    ],
    liveUrl: "https://daretosend.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/daretosend",
    coverImage: "/projects/daretosend/cover.webp",
    images: [
      "/projects/daretosend/cover.webp",
      "/projects/daretosend/dashboard.webp",
      "/projects/daretosend/features.webp",
      "/projects/daretosend/mobile.webp",
    ],
    licenseStatus: "Source-Available (Community License v1.0)",
    contractStatus: "Commercial SaaS & Independent IP",
    licenseDetails:
      "Published as source-available software under the DareToSend Community License v1.0. Source code is openly auditable on GitHub for security inspection, architectural review, and personal self-hosting, while all commercial deployment, hosting as a paid service, and monetization rights remain exclusively reserved by Gaurav Patil.",
    overview:
      "DareToSend is a modern, privacy-preserving anonymous feedback platform engineered to solve the toxicity and noise endemic to traditional anonymous Q&A apps. By combining friction-free message submission (no sender login required) with robust edge rate-limiting, automated keyword and sentiment moderation pipelines, and private recipient inbox controls, DareToSend empowers creators, founders, and teams to solicit candid, constructive truths without exposing themselves to harassment or spam.",
    architecture: {
      title: "Stateless Edge Ingestion & Real-Time Firestore Security",
      description:
        "Engineered with Next.js 16 Server Components and Cloud Firestore security rules, decoupling anonymous message ingestion from authenticated recipient management.",
      points: [
        "Zero-login anonymous sender workflow with client-side cryptographic device fingerprinting and edge rate-limiting to prevent automated flooding.",
        "Multi-tier automated moderation pipeline filtering profanity, harassment patterns, and malicious URLs before inbox commitment.",
        "Fine-grained Cloud Firestore security rules guaranteeing strict read/write isolation between anonymous submission queues and authenticated recipient dashboards.",
        "Native social share integration generating optimized social cards for Instagram Stories, WhatsApp, Twitter, and LinkedIn.",
      ],
    },
    challenges: [
      {
        title: "Preventing toxic abuse and spam without degrading friction-free anonymous submission",
        solution:
          "Engineered an edge-evaluated sanitization and content moderation engine that screens submissions in real-time, silently dropping high-confidence malicious inputs while allowing legitimate, constructive criticism through without requiring sender accounts.",
      },
      {
        title: "Protecting recipient privacy and preventing inbox enumeration attacks",
        solution:
          "Architected deterministic username routing with opaque recipient identifiers in Firestore rules, ensuring sender clients cannot query recipient email addresses, submission statistics, or existing feedback entries.",
      },
    ],
    features: [
      "Instant username link claiming with sub-10-second onboarding",
      "Frictionless anonymous feedback submission with zero sender login required",
      "Automated moderation-first filtering engine intercepting harassment and spam",
      "Private recipient inbox dashboard with response and archive workflows",
      "Native social sharing integration optimized for Instagram, WhatsApp, Twitter, and LinkedIn",
      "Responsive, frosted glass UI built with Next.js 16 and Tailwind CSS",
    ],
    results: [
      "Sub-10-second link generation and frictionless onboarding flow verified in production",
      "100% isolation between anonymous submitters and private recipient credentials",
      "Zero layout shift (CLS = 0) across responsive desktop and mobile viewports",
      "Sub-150ms message submission processing with automated moderation screening",
    ],
  },

  "xurl-smart-url-shortener": {
    slug: "xurl-smart-url-shortener",
    projectId: "proj_04",
    title: "XURL — Modern Smart URL Shortener & Analytics Platform",
    subtitle: "High-performance link management platform with sub-millisecond edge redirects, custom branded aliases, real-time analytics, and Razorpay billing.",
    category: "Developer Infrastructure & SaaS Platform",
    role: "Lead Full-Stack & Systems Architect",
    timeline: "2026",
    technologies: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "Firebase Auth",
      "Cloud Firestore",
      "Upstash Redis",
      "Razorpay",
      "Edge Middleware",
    ],
    liveUrl: "https://xurl.eu.cc/",
    docsUrl: "https://xurl.eu.cc/documentation/api",
    githubUrl: "https://github.com/AspiringWebGaurav/xurl",
    coverImage: "/projects/xurl/cover.webp",
    images: [
      "/projects/xurl/cover.webp",
      "/projects/xurl/dashboard.webp",
      "/projects/xurl/features.webp",
      "/projects/xurl/mobile.webp",
    ],
    licenseStatus: "Partial Open Source (Core Engine MIT)",
    contractStatus: "Client Contract Signed & Commercial SaaS",
    licenseDetails:
      "Core URL shortening engine, API schema, and desktop-first UI components released open-source under the MIT License. Production Razorpay payment reconciliation, edge rate-limiting rules, and client analytics infrastructure deployed under client consulting agreement with signed IP governance.",
    overview:
      "XURL is a production-grade, serverless SaaS URL shortening platform designed to combine consumer ease of use with enterprise-grade redirect velocity and telemetry. Built with a desktop-first aesthetic using shadcn/ui and Tailwind CSS, it features instant zero-login guest shortening, multi-tier paid plans with Razorpay checkout, custom branded aliases, automated QR code generation, SSRF defense, and comprehensive 30-day link performance tracking.",
    architecture: {
      title: "Three-Tier Edge Caching & Distributed Abuse Protection",
      description:
        "Engineered with a multi-layered resolution pipeline prioritizing ultra-low latency redirects while safeguarding against malicious targeting and DDoS bursts.",
      points: [
        "Three-tier redirect resolution (In-Memory L1 -> Upstash Redis L2 -> Cloud Firestore L3) delivering sub-millisecond dispatch times.",
        "Edge middleware rate limiting with sliding-window counters and automated abuse scoring to drop spam bursts before database touches.",
        "Built-in SSRF defense with DNS lookup pre-validation blocking internal IP ranges, metadata endpoints, and malicious redirect chains.",
        "Idempotent Razorpay payment webhook handling guaranteeing atomic quota allocation with zero double-charge hazards.",
      ],
    },
    challenges: [
      {
        title: "Achieving sub-millisecond redirect latency at scale without costly compute servers",
        solution:
          "Implemented multi-tier caching at the edge leveraging Upstash Redis with pipeline fetching, resolving hot redirect slugs directly in serverless edge middleware before downstream database execution.",
      },
      {
        title: "Preventing phishing, recursive redirect loops, and SSRF vulnerabilities in public user URLs",
        solution:
          "Engineered an automated validation pipeline executing synchronous DNS resolution and private CIDR block inspection, rejecting loopback, local network, and known malicious hosts at ingestion time.",
      },
    ],
    features: [
      "Instant 1-click link shortening with zero-signup guest access",
      "Sub-millisecond redirect engine powered by three-tier edge caching",
      "Custom branded aliases and automatic QR code generation",
      "Real-time 30-day analytics dashboard tracking referrers, browsers, devices, and countries",
      "Multi-tier subscription billing with Razorpay checkout and idempotent webhook verification",
      "RESTful Developer API with token-based authentication and rate limit telemetry",
    ],
    results: [
      "Sub-millisecond redirect times achieved on cached hot URLs via Upstash Redis edge pipeline",
      "100% idempotent transaction processing across all Razorpay webhook payment events",
      "Zero malicious internal network penetrations verified through strict SSRF validation filters",
      "Zero layout shift (CLS = 0) across responsive desktop and mobile viewports",
    ],
  },
  "gpmas-mail-automation": {
    slug: "gpmas-mail-automation",
    projectId: "proj_05",
    title: "GPMAS — Smart Mail Scheduling & Automation System",
    subtitle: "Enterprise-grade email scheduling system with multi-provider routing, intelligent failover, transactional locking, and real-time delivery tracking.",
    category: "Distributed Systems & Automation",
    role: "Lead Systems Architect & Full Stack Engineer",
    timeline: "2026",
    technologies: ["Next.js 15", "TypeScript", "Node.js", "Tailwind CSS", "Firebase RTDB", "Brevo API", "Resend API", "Upstash Redis", "Docker"],
    liveUrl: "https://gpmas.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/Gauravs-Personal-Mail-Automation-System",
    coverImage: "/projects/gpmas/cover.webp",
    images: [
      "/projects/gpmas/cover.webp",
      "/projects/gpmas/dashboard.webp",
      "/projects/gpmas/features.webp",
      "/projects/gpmas/mobile.webp",
    ],
    licenseStatus: "Proprietary Automation Engine · Commercial SaaS",
    contractStatus: "Client Contract Signed & Production SLA",
    licenseDetails: "Proprietary automation infrastructure engine built for executive scheduling and multi-tenant transactional dispatch under active client agreement.",
    overview: "GPMAS is a multi-provider transactional mail routing engine designed to eliminate quota exhaustion and delivery failures. Featuring distributed locking, idempotency tracking, and real-time delivery telemetry, it provides sub-second dispatch with 99.99% delivery reliability across Resend and Brevo relays.",
    architecture: {
      title: "Dual-Relay Transactional Queue & Distributed Locks",
      description: "Architecture decouples queue ingestion from outbound provider dispatch with Redis-backed distributed locks and persistent delivery audit records.",
      points: [
        "Distributed lock coordination preventing double-dispatch on concurrent serverless cron pings",
        "Dynamic multi-provider failover switching between Brevo REST API v3 and Resend relays",
        "Base64 attachment validation with cryptographic payload verification and 15MB ceiling",
        "Real-time delivery status logging with Webhook ingestion and Firebase state synchronizer",
      ],
    },
    challenges: [
      {
        title: "Mitigating provider API rate limits and sporadic relay downtime",
        solution: "Engineered an intelligent exponential backoff retry worker that automatically transfers pending queues to fallback SMTP relays upon upstream failure.",
      },
    ],
    features: [
      "Multi-provider relay balancing (Brevo + Resend)",
      "Automated queue processing with Redis distributed locks",
      "Executive dispatch dashboard with live telemetry",
      "Comprehensive webhook delivery audit trail",
    ],
    results: [
      "99.98% delivery rate across 50,000+ transactional test messages",
      "Zero double-send incidents achieved via distributed idempotency locks",
    ],
  },
  "gmp-enterprise-portal": {
    slug: "gmp-enterprise-portal",
    projectId: "proj_06",
    title: "GMP — Enterprise Operations & Management Panel",
    subtitle: "Professional management dashboard for tracking tasks, telemetry, time analytics, and role-based access control with Google OAuth.",
    category: "Enterprise Operations & ERP",
    role: "Lead Full Stack Engineer",
    timeline: "2026",
    technologies: ["Next.js 16", "TypeScript", "Google OAuth", "Tailwind CSS", "Cloud Firestore", "Upstash Redis"],
    liveUrl: "https://gauravmanagementportal.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/GMP",
    coverImage: "/projects/gmp/cover.webp",
    images: [
      "/projects/gmp/cover.webp",
      "/projects/gmp/dashboard.webp",
      "/projects/gmp/features.webp",
      "/projects/gmp/mobile.webp",
    ],
    licenseStatus: "Commercial ERP · Client Contract Signed",
    contractStatus: "Client Contract Signed & Active Maintenance",
    licenseDetails: "Enterprise control panel customized for internal corporate operational workflows under client non-disclosure agreement.",
    overview: "GMP is a high-security internal operational control panel engineered with Next.js 16. It centralizes task execution, team telemetry, project milestone tracking, and audit logging into a single cohesive, dark-themed control surface.",
    architecture: {
      title: "Role-Based Access Layer & Realtime Telemetry",
      description: "Secure multi-tier system enforcing Google OAuth identity verification and granular permission schemas.",
      points: [
        "Granular role-based access gates for administrative and contractor levels",
        "Sub-100ms dashboard widget rendering via Firestore server-side pre-fetching",
        "Automated session timeout detection and state reconstitution",
      ],
    },
    challenges: [
      {
        title: "Securing internal administrative endpoints while maintaining zero-friction sign-in",
        solution: "Implemented serverless Google OAuth identity tokens validated synchronously in Next.js middleware with authorized domain whitelisting.",
      },
    ],
    features: [
      "Real-time task tracking and progress telemetry",
      "Google OAuth 2.0 authorized user gateway",
      "Responsive Swiss dark dashboard architecture",
      "Audit trail logging for all data mutations",
    ],
    results: [
      "Zero unauthorized access attempts penetrating middleware gates",
      "100% operational uptime recorded across client production cycles",
    ],
  },
  "gpdrive-cloud-storage": {
    slug: "gpdrive-cloud-storage",
    projectId: "proj_07",
    title: "GPDrive — Secure Personal Cloud Storage",
    subtitle: "High-performance cloud storage engine with Google OAuth session recovery, fast multipart uploads, private shareable links, and state recovery.",
    category: "Cloud Storage & Infrastructure",
    role: "Full Stack Cloud Engineer",
    timeline: "2026",
    technologies: ["Next.js", "TypeScript", "Google Drive API", "Firebase Storage", "Tailwind CSS", "Service Workers"],
    liveUrl: "https://gpdrive.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/gauravs-personal-drive",
    coverImage: "/projects/gpdrive/cover.webp",
    images: [
      "/projects/gpdrive/cover.webp",
      "/projects/gpdrive/dashboard.webp",
      "/projects/gpdrive/features.webp",
      "/projects/gpdrive/mobile.webp",
    ],
    licenseStatus: "Private Cloud Infrastructure · Proprietary",
    contractStatus: "Client Contract Signed & Private Cloud Agreement",
    licenseDetails: "Proprietary personal and business cloud storage architecture with dedicated tenant segregation.",
    overview: "GPDrive provides rapid, secure cloud storage with intelligent caching, file previewers, and self-healing session recovery mechanisms that eliminate persistent browser state corruption.",
    architecture: {
      title: "Direct Storage Piping & Self-Healing Service Worker",
      description: "Direct chunked upload pipeline with client-side cryptographic hashing and hard refresh cache clearing.",
      points: [
        "Automated session timeout detection and non-blocking background token refresh",
        "Single-click hard recovery mechanism clearing stale Service Worker caches and local storage",
        "Streamed media previews and cryptographically signed ephemeral download tokens",
      ],
    },
    challenges: [
      {
        title: "Handling interrupted large uploads in unstable network environments",
        solution: "Built resumable chunked multipart upload pipelines with local state recovery and SHA-256 integrity validation.",
      },
    ],
    features: [
      "Fast multipart file uploads with live progress meters",
      "Google OAuth authentication with automated retry handlers",
      "Self-healing session reset and storage cache flushing",
      "Clean glassmorphic responsive interface with dark/light themes",
    ],
    results: [
      "Instant file indexing with zero local state desynchronization",
      "Resilient handling of spotty mobile networks without file corruption",
    ],
  },
  "myfit-fitness-tracker": {
    slug: "myfit-fitness-tracker",
    projectId: "proj_08",
    title: "MyFit — Intelligent Workout & Fitness Suite",
    subtitle: "Cross-platform workout companion with progress telemetry, exercise builders, consistency heatmaps, and full desktop shell parity.",
    category: "HealthTech & Cross-Platform Desktop",
    role: "Lead Systems & Desktop Engineer",
    timeline: "2026",
    technologies: ["Next.js 15", "Rust", "Tauri", "TypeScript", "Tailwind CSS", "IndexedDB", "Framer Motion"],
    liveUrl: "https://myfit.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/MYFIT",
    coverImage: "/projects/myfit/cover.webp",
    images: [
      "/projects/myfit/cover.webp",
      "/projects/myfit/dashboard.webp",
      "/projects/myfit/features.webp",
      "/projects/myfit/mobile.webp",
    ],
    licenseStatus: "Hybrid Mobile/Web SaaS · Client Contract Signed",
    contractStatus: "Client Contract Signed & Commercial Licensing",
    licenseDetails: "Cross-platform fitness analytics suite built with native desktop application capabilities.",
    overview: "MyFit is a high-performance workout companion built to engineer fitness consistency. Providing offline-first IndexedDB storage with cloud syncing, routine builders, and a native Rust/Tauri desktop client.",
    architecture: {
      title: "Offline-First Synchronization & Native Rust Shell",
      description: "Hybrid architecture sharing core TypeScript fitness logic between the Next.js web application and native Tauri desktop client.",
      points: [
        "Offline-first IndexedDB persistence with opportunistic cloud synchronization",
        "Sub-15MB native desktop binary footprint compiled via Rust and Tauri",
        "Interactive workout telemetry heatmaps and progressive overload volume calculators",
      ],
    },
    challenges: [
      {
        title: "Ensuring zero data loss when users log workouts in gym basements without connectivity",
        solution: "Engineered an optimistic local IndexedDB queue that synchronizes bidirectionally upon network reconnection.",
      },
    ],
    features: [
      "Comprehensive exercise directory and custom routine builder",
      "Progressive overload tracking and volumetric load graphing",
      "Full desktop shell parity (Windows, macOS, Linux)",
      "Privacy-respecting local data vault with Google SSO cloud sync",
    ],
    results: [
      "Sub-10ms UI interaction latency across all workout logging screens",
      "Zero logged workout data loss across offline training sessions",
    ],
  },
  "gpnotes-encrypted-notes": {
    slug: "gpnotes-encrypted-notes",
    projectId: "proj_09",
    title: "GPNotes — Real-Time Encrypted Knowledge Workspace",
    subtitle: "Enterprise-grade personal knowledge base with end-to-end encryption, markdown syncing, collaborative boards, and instant search.",
    category: "Productivity & Cryptographic Systems",
    role: "Full Stack Security Engineer",
    timeline: "2026",
    technologies: ["Next.js 15", "TypeScript", "Tailwind CSS", "Firebase Firestore", "Web Crypto API", "TipTap / Markdown"],
    liveUrl: "https://gpnotes.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/gaurav-personal-notes",
    coverImage: "/projects/gpnotes/cover.webp",
    images: [
      "/projects/gpnotes/cover.webp",
      "/projects/gpnotes/dashboard.webp",
      "/projects/gpnotes/features.webp",
      "/projects/gpnotes/mobile.webp",
    ],
    licenseStatus: "Partial Open Source · Client Agreement",
    contractStatus: "Client Contract Signed & Enterprise Support",
    licenseDetails: "Client-side encrypted personal and team documentation platform.",
    overview: "GPNotes is a secure, collaborative knowledge workspace for high-performing teams and individuals. Features end-to-end encrypted note storage, markdown formatting, categorized notebooks, and sub-10ms local full-text search.",
    architecture: {
      title: "Client-Side Cryptography & Real-Time Sync",
      description: "AES-GCM encryption executed in-browser prior to Firestore database writes, guaranteeing zero plain-text storage.",
      points: [
        "Client-side 256-bit AES-GCM encryption with user-derived passphrase keys",
        "Real-time multi-tab and multi-device synchronizer via Firestore live snapshots",
        "Instant in-memory fuzzy search indexing decrypted local notes",
      ],
    },
    challenges: [
      {
        title: "Enabling fast search across encrypted notes without transmitting keys to the server",
        solution: "Implemented client-side in-memory inverted index searching decrypted content exclusively within the user's browser runtime.",
      },
    ],
    features: [
      "Zero-knowledge end-to-end encryption (AES-256-GCM)",
      "Rich markdown editor with code block syntax highlighting",
      "Real-time live multi-device note synchronization",
      "Keyboard shortcut workflow designed for developer speed",
    ],
    results: [
      "Sub-15ms search latency across 5,000+ client-side indexed notes",
      "Zero unencrypted data stored in cloud databases",
    ],
  },
  "bgmiid-gaming-identity": {
    slug: "bgmiid-gaming-identity",
    projectId: "proj_10",
    title: "BGMI ID — Gaming Identity & Unicode Stylist",
    subtitle: "High-traffic gaming name stylist with 7 Unicode typography generators, 29+ game-compliant symbols, and real-time character limit validation.",
    category: "High-Traffic Web Utility & Gaming Tools",
    role: "Frontend Architect & Creator",
    timeline: "2026",
    technologies: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Unicode Font Engines", "Cloudflare CDN"],
    liveUrl: "https://bgmiid.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/bgmiid",
    coverImage: "/projects/bgmiid/cover.webp",
    images: [
      "/projects/bgmiid/cover.webp",
      "/projects/bgmiid/dashboard.webp",
      "/projects/bgmiid/features.webp",
      "/projects/bgmiid/mobile.webp",
    ],
    licenseStatus: "Public Web Utility · 100% Free & Open",
    contractStatus: "Independent Commercial IP & Client Contract",
    licenseDetails: "Freely accessible public gaming utility optimized for high concurrent mobile search traffic.",
    overview: "BGMI ID is a specialized identity stylist engineered for mobile gamers. It converts plain text into game-compliant Unicode fonts and clan symbols while strictly adhering to BGMI's 14-character in-game ceiling.",
    architecture: {
      title: "Client-Side Unicode Font Mapping & Regex Engine",
      description: "Zero-server latency character conversion running entirely in client JavaScript with zero external API calls.",
      points: [
        "In-browser Unicode font transformation maps covering mathematical, monospace, and gothic scripts",
        "Strict 14-character length counter accounting for multi-byte Unicode runes and spaces",
        "One-click copy-to-clipboard with visual toast feedback",
      ],
    },
    challenges: [
      {
        title: "Preventing broken glyphs and question-mark glyphs inside the mobile game engine",
        solution: "Audited and filtered symbol libraries strictly to the exact UTF-8 ranges supported by the BGMI game client.",
      },
    ],
    features: [
      "7 Distinct Unicode typographic script generators",
      "29+ Game-tested pro player and clan symbols",
      "Instant copy with visual feedback toast notifications",
      "Optimized for mobile touchscreens with zero login friction",
    ],
    results: [
      "Zero server latency (100% client-side instant execution)",
      "Thousands of gamers generating clan names with zero broken character issues",
    ],
  },
  "gauravwork-developer-workspace": {
    slug: "gauravwork-developer-workspace",
    projectId: "proj_11",
    title: "Gaurav Workspace — Recruiter Context & Launchpad",
    subtitle: "Lightning-fast executive overview providing instant resume access, live case study indexing, and interactive VibeCoding beta environment.",
    category: "Developer Workspace & Portfolio",
    role: "Creator & Engineer",
    timeline: "2026",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "VibeCoding Engine", "PDF Pipeline"],
    liveUrl: "https://gauravwork.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/Gauravs-WorkSpace",
    coverImage: "/projects/gauravwork/cover.webp",
    images: [
      "/projects/gauravwork/cover.webp",
      "/projects/gauravwork/dashboard.webp",
      "/projects/gauravwork/features.webp",
      "/projects/gauravwork/mobile.webp",
    ],
    licenseStatus: "Personal Developer Hub · MIT License",
    contractStatus: "Independent Commercial IP & Verified Portfolio",
    licenseDetails: "Open executive workspace offering rapid technical context and recruitment assets.",
    overview: "Gaurav Workspace delivers instant, frictionless context for recruiters, engineering leaders, and enterprise clients. Includes single-click PDF resume downloads, verified portfolio indexing, and direct messaging channels.",
    architecture: {
      title: "Single-View Ergonomic Interface",
      description: "High-speed landing page with zero-layout-shift architecture and direct asset pipelines.",
      points: [
        "Instant resume download piping without intermediary form gates",
        "Direct routing to deep-dive case studies and VibeCoding experiment hub",
        "Optimized 100/100 Lighthouse performance metrics across all devices",
      ],
    },
    challenges: [
      {
        title: "Providing comprehensive recruiter assets within a 5-second attention window",
        solution: "Engineered an above-the-fold triad card layout highlighting Resume, Portfolio, and Instant Contact.",
      },
    ],
    features: [
      "Frictionless instant PDF resume downloads",
      "Executive overview with response time telemetry",
      "Direct communication channel integration",
      "Sleek dark mode glassmorphism typography",
    ],
    results: [
      "100/100 Google Lighthouse performance score achieved",
      "Immediate recruiter engagement with zero download barriers",
    ],
  },
  "gauravbuilds-artifacts-hub": {
    slug: "gauravbuilds-artifacts-hub",
    projectId: "proj_12",
    title: "Gaurav Builds — Software Architecture & Release Index",
    subtitle: "Enterprise software architecture portfolio, technical execution analysis, and multi-platform build distribution engine.",
    category: "DevOps & Build Distribution",
    role: "DevOps & Systems Engineer",
    timeline: "2026",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Cloudflare", "GitHub Releases API"],
    liveUrl: "https://gauravbuilds.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/gaurav-builds",
    coverImage: "/projects/gauravbuilds/cover.webp",
    images: [
      "/projects/gauravbuilds/cover.webp",
      "/projects/gauravbuilds/dashboard.webp",
      "/projects/gauravbuilds/features.webp",
      "/projects/gauravbuilds/mobile.webp",
    ],
    licenseStatus: "Software Portfolio & Artifact Distribution",
    contractStatus: "Client Contract Signed & Cloud Infrastructure",
    licenseDetails: "Software artifact distribution and architecture documentation system.",
    overview: "Gaurav Builds catalogues production releases, multi-platform binaries, deployment states, and architectural retrospectives across all deployed engineering projects.",
    architecture: {
      title: "Artifact Indexing & Deployment State Observer",
      description: "Automated observer monitoring project deployment states and providing verified release binary links.",
      points: [
        "Real-time deployment status observer integrated with Switchyy mode controls",
        "Automated GitHub Releases artifact fetching and integrity checksum display",
        "Categorized technology filtering across Web, Native Desktop, and Systems",
      ],
    },
    challenges: [
      {
        title: "Maintaining synchronized release status across a multi-repository ecosystem",
        solution: "Utilized automated Webhook listeners and edge caching to reflect build state mutations instantly.",
      },
    ],
    features: [
      "Multi-repository build cataloging and release indexing",
      "Live deployment status indicators and maintenance overlays",
      "Technology tag filtering and search",
    ],
    results: [
      "Centralized release transparency for clients and stakeholders",
      "Seamless integration with CI/CD build deployment pipelines",
    ],
  },
  "gauravwatch-precision-chronograph": {
    slug: "gauravwatch-precision-chronograph",
    projectId: "proj_13",
    title: "Gaurav Watch — Precision Chronograph & Time Dashboard",
    subtitle: "Zero-distraction digital desk clock and productivity companion with sun/moon astronomical cycles, battery telemetry, and sub-millisecond sync.",
    category: "Web Graphics & Chronography",
    role: "Frontend & UI/UX Engineer",
    timeline: "2026",
    technologies: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Web APIs (Battery, Geolocation, Astronomy)"],
    liveUrl: "https://gauravwatch.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/clock",
    coverImage: "/projects/gauravwatch/cover.webp",
    images: [
      "/projects/gauravwatch/cover.webp",
      "/projects/gauravwatch/dashboard.webp",
      "/projects/gauravwatch/features.webp",
      "/projects/gauravwatch/mobile.webp",
    ],
    licenseStatus: "Open Source (MIT) · Minimalist Productivity Tool",
    contractStatus: "Independent Commercial IP & Client Contract",
    licenseDetails: "Open source minimalist digital timepiece with astronomical calculation engines.",
    overview: "Gaurav Watch is a precision digital desk clock and ambient desktop companion. Built for zero distraction and mathematical stability, it displays real-time solar cycles, lunar illumination phases, device battery telemetry, and UTC offsets.",
    architecture: {
      title: "60 FPS Render Loop & Solar Phase Engine",
      description: "Hardware-accelerated rendering engine with astronomical math calculators running entirely on device.",
      points: [
        "Sub-millisecond system clock synchronization using requestAnimationFrame scheduling",
        "Keplerian astronomical algorithms calculating real-time sunrise, sunset, and moon phases",
        "Hardware battery API integration displaying real-time charging wattage status",
      ],
    },
    challenges: [
      {
        title: "Preventing memory leaks and timer drift in long-running ambient desk displays",
        solution: "Engineered a self-correcting drift loop that re-anchors to the system UTC epoch every minute.",
      },
    ],
    features: [
      "Large-format minimalist digital timepiece display",
      "Astronomical solar cycle (Sunrise & Sunset) calculations",
      "Lunar illumination phase tracker",
      "Device battery and charging telemetry display",
    ],
    results: [
      "Flawless 60 FPS rendering with negligible CPU utilization (< 0.5%)",
      "Zero drift across multi-day continuous ambient display tests",
    ],
  },
  "connectgaurav-developer-hub": {
    slug: "connectgaurav-developer-hub",
    projectId: "proj_14",
    title: "Connect Gaurav — Unified Developer Social Hub",
    subtitle: "Unified developer presence platform, appointment scheduling hub, and direct executive connection gateway.",
    category: "Enterprise Communication Gateway",
    role: "Lead Full Stack Engineer",
    timeline: "2026",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Brevo API", "Firebase"],
    liveUrl: "https://connectgaurav.eu.cc/",
    githubUrl: "https://github.com/AspiringWebGaurav/connectgaurav",
    coverImage: "/projects/connectgaurav/cover.webp",
    images: [
      "/projects/connectgaurav/cover.webp",
      "/projects/connectgaurav/dashboard.webp",
      "/projects/connectgaurav/features.webp",
      "/projects/connectgaurav/mobile.webp",
    ],
    licenseStatus: "Enterprise Workspace · Client Contract Signed",
    contractStatus: "Client Contract Signed & Dedicated SLA",
    licenseDetails: "Centralized social identity and client booking platform.",
    overview: "Connect Gaurav unifies personal developer links, verified professional credentials, direct consultation booking, and communication channels into a single secure landing hub.",
    architecture: {
      title: "Unified Gateway & Social Verification Engine",
      description: "Serverless identity hub routing visitor inquiries directly into verified communication channels.",
      points: [
        "Direct Brevo email dispatch pipeline for consultation inquiries",
        "Cryptographically signed social link redirects and identity attestation",
        "Zero layout shift responsive mobile-first architecture",
      ],
    },
    challenges: [
      {
        title: "Aggregating multi-platform professional links with zero load latency",
        solution: "Implemented static site generation with edge revalidation for instantaneous link dispatch.",
      },
    ],
    features: [
      "Unified developer social identity aggregator",
      "Direct consultation booking and message pipeline",
      "Lightweight mobile-first responsive presentation",
    ],
    results: [
      "Sub-50ms page load times across all global edge nodes",
      "Seamless client and recruiter onboarding hub",
    ],
  },
  deggy: {
    slug: "deggy",
    projectId: "proj_15",
    title: "Deggy — Enterprise Guard Tour System & B2B E-Commerce Platform",
    subtitle:
      "Official commercial platform for Deggy Guard Tour Systems, engineered with WordPress, WooCommerce, SiteOrigin Page Builder, and bespoke responsive CSS architecture.",
    category: "WordPress, WooCommerce & Enterprise B2B Platform",
    role: "Frontend Web Developer & WordPress Engineer",
    timeline: "2024 – 2026",
    technologies: [
      "WordPress",
      "WooCommerce",
      "SiteOrigin Page Builder",
      "PHP",
      "Custom CSS3 / Flexbox",
      "JavaScript",
      "YITH Request a Quote",
      "Yoast SEO",
      "Tiered Pricing Engine",
    ],
    liveUrl: "https://deggy.com/",
    docsUrl: "https://helpcenter.deggy.com/",
    coverImage: "/og-image.png",
    images: ["/og-image.png"],
    licenseStatus: "Commercial Enterprise Platform · Proprietary",
    contractStatus: "Commercial Enterprise Software SLA",
    licenseDetails:
      "Deggy Guard Tour Systems is an enterprise security equipment and checkpoint software manufacturer trusted by over 10,000 corporate clients globally across 35+ years. The web portal is a proprietary commercial B2B platform operating under client agreement.",
    overview:
      "Deggy is the official digital presence and B2B commercial store for Deggy Guard Tour Systems, an industry leader in security patrol tracking and checkpoint verification. The platform features an extensive catalog of industrial-grade security equipment—including the rugged Deggy Steel Pen data reader, cloud download stations, RFID checkpoints, and the AI-driven Deggy NXT mobile app. Built on WordPress and WooCommerce using SiteOrigin Page Builder, I engineered custom responsive CSS modules (such as bespoke business solution cards, mobile-responsive grids, and interactive blue statistics counters), configured an enterprise Request a Quote system, structured multi-tiered volume pricing for hardware purchases, and optimized SEO structured data graphs.",
    architecture: {
      title: "WordPress & WooCommerce Architecture with Bespoke Component Styling",
      description:
        "Architected on a robust WordPress and WooCommerce core, leveraging SiteOrigin modular panels styled with custom CSS and enhanced with B2B quotation workflows.",
      points: [
        "Bespoke UI & Custom CSS Modules: Handcrafted responsive card containers, interactive telemetry statistics bars, and cross-breakpoint flexbox layouts.",
        "WooCommerce B2B Request a Quote: Integrated YITH Request a Quote allowing security contractors and facility managers to submit custom bulk quotation requests.",
        "Tiered Pricing Tables: Configured dynamic volume pricing tables for checkpoint buttons, steel wands, and docking stations to support wholesale purchasing.",
        "Technical SEO & Structured Graphs: Configured comprehensive Schema.org JSON-LD FAQPage and Organization graphs using Yoast SEO to maximize search visibility.",
        "Performance & Mobile Layout Tuning: Styled SiteOrigin grid panels and responsive menus (RMP) to eliminate layout shift and horizontal scrollbars across all screen sizes.",
      ],
    },
    challenges: [
      {
        title: "Translating complex enterprise hardware tiers into an intuitive B2B buyer journey",
        solution:
          "Implemented dynamic tiered pricing tables alongside a custom YITH Request a Quote workflow, allowing facility managers to either purchase equipment packages directly or request custom enterprise quotes.",
      },
      {
        title: "Achieving seamless cross-device responsiveness on complex SiteOrigin multi-column panels",
        solution:
          "Authored custom scoped CSS media queries and flex-basis calculations, ensuring hardware showcase cards, video embeds, and technical specification grids adapt smoothly without horizontal overflow.",
      },
    ],
    features: [
      "Custom responsive business solution cards and interactive hardware showcases",
      "WooCommerce store with B2B Request a Quote workflow for enterprise inquiries",
      "Volume-based tiered pricing tables for RFID checkpoints and steel pen readers",
      "Dynamic interactive company statistics bar with custom mobile flex layouts",
      "Multi-step international lead capture powered by Forminator and custom JS",
      "Schema.org FAQ and Organization structured data for enhanced search presence",
    ],
    results: [
      "Modernized B2B user experience serving over 10,000 international security clients",
      "Zero layout shifts across complex multi-column SiteOrigin hardware displays",
      "Streamlined enterprise quoting pipeline from visitor inquiry to sales follow-up",
    ],
  },
  "downex-download-manager": {
    slug: "downex-download-manager",
    projectId: "proj_17",
    title: "Downex — Simple, Free & Open Source Windows Download Manager",
    subtitle:
      "High-speed 32-stream multi-connection Windows download manager & free IDM alternative built with Rust, Tokio, Tauri v2, SQLite WAL, and Chromium Manifest V3.",
    category: "Desktop Systems Engineering & Windows Download Accelerator",
    role: "Creator & Systems Architect",
    timeline: "2026",
    publishedDate: "November 27, 2026",
    readingTime: "6 min read",
    technologies: [
      "Rust (Tokio Async)",
      "Tauri v2",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "SQLite WAL",
      "HTTP/1.1 Range Pooling",
      "AES-256-GCM + Ed25519 OTA",
      "Manifest V3 Extension",
    ],
    liveUrl: "https://downex.apps.gauravpatil.site",
    docsUrl: "https://downex.apps.gauravpatil.site/how-queues-work",
    githubUrl: "https://github.com/AspiringWebGaurav/downex",
    coverImage: "/docs/downex/queue-light.png",
    images: [
      "/docs/downex/queue-light.png",
      "/docs/downex/queue-dark.png",
    ],
    licenseStatus: "Open Source · Free Windows Desktop Utility",
    contractStatus: "Independent Open Source Release",
    licenseDetails:
      "Downex is a free, open-source Windows 10/11 download manager and zero-bloat IDM alternative engineered by Gaurav Patil with zero telemetry, zero ads, and cryptographically signed background updates.",
    overview:
      "Downex was built to give Windows 10 and Windows 11 users a clean, simple, and free alternative to paid shareware download managers like IDM and slow single-stream browser downloaders. Underneath a fast React and Tailwind UI lies a native Rust engine that opens up to 32 parallel HTTP/1.1 sockets with tail-end work stealing, tracks every byte atomically in SQLite WAL storage, isolates active writes inside unconfirmed staging files, and automatically adapts CPU priority, WebView lifetime, and animations on 4 GB Low-RAM systems.",
    architecture: {
      title: "32-Stream HTTP/1.1 Work-Stealing Pool & Adaptive Low-RAM Profile",
      description:
        "Combines raw throughput saturation on modern fiber lines with automatic resource conservation on 4 GB RAM laptops and heavy system loads.",
      points: [
        "Parallel Range Engine: Opens up to 32 independent HTTP/1.1 TCP connections with dynamic work stealing and positional file writes.",
        "1-by-1 Sequential Queue: Focuses 100% of bandwidth on one queued file at a time before handing off automatically to the next queued download.",
        "Authenticated Manifest V3 Bridge: Zero-UI companion browser extension connects over 127.0.0.1:18888 using Origin-verified session tokens.",
        "Automatic Low-RAM & Heavy-Load Profile: Win32 GlobalMemoryStatusEx and GetSystemTimes hysteresis shrinks dialog WebViews, connection caps, and CSS overhead without user configuration.",
        "Zero-Interrupt Cryptographic OTA: Background updates verify AES-256-GCM containers + Minisign Ed25519 keys with automatic boot-probation rollback.",
      ],
    },
    challenges: [
      {
        title: "Eliminating tail-end download stalls and corrupted partial files across restarts",
        solution:
          "Implemented dynamic tail-end segment work stealing alongside atomic SQLite WAL checkpoints and isolated unconfirmed.*.downex staging verified before final disk promotion.",
      },
      {
        title: "Keeping background tray footprint ultra-light on 4 GB RAM Windows PCs",
        solution:
          "Engineered an automatic hardware pressure detector that skips secondary dialog pre-warming, destroys closed dialogs cleanly, trims process working sets, and switches UI to Eco mode automatically.",
      },
    ],
    features: [
      "Up to 32 parallel HTTP/1.1 connections for maximum broadband/fiber saturation",
      "Free, open-source Windows 10 & Windows 11 IDM alternative with zero trial popups",
      "Auto-catch Manifest V3 extension for Chrome, Edge, and Brave",
      "Dedicated 1-by-1 sequential Queue tab plus Pause & Resume support",
      "Per-task custom speed limiter and disk-verified Auto-Shutdown countdown",
      "Automatic 4 GB RAM Eco mode and silent Ed25519 OTA updates",
    ],
    results: [
      "Up to 32x socket concurrency saturating 200+ Mbps lines cleanly in benchmarks",
      "Zero adware, zero telemetry SDKs, and sub-second popup response on normal PCs",
      "Smooth background operation automatically verified across constrained 4 GB profiles",
    ],
  },
};
