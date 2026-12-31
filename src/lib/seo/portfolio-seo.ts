import type { Metadata } from "next";

export const SITE_URL = "https://gauravpatil.site";
export const SITE_NAME = "Gaurav Patil";
export const DEFAULT_OG_IMAGE = "/og-image.png";
export const DEFAULT_AVATAR = "/brand/gp-avatar-512.png";

export interface RouteSeoInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  ogImage?: string;
  ogAlt?: string;
  noIndex?: boolean;
}

/**
 * Single source of truth for Cloudflare-friendly, canonical-clean route metadata.
 * Generates consistent OpenGraph (1200×630), Twitter summary_large_image, and robots tags.
 */
export function buildRouteMetadata({
  title,
  description,
  path,
  keywords = [],
  ogImage = DEFAULT_OG_IMAGE,
  ogAlt = "Gaurav Patil — Full Stack & Systems Engineer",
  noIndex = false,
}: RouteSeoInput): Metadata {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl =
    normalizedPath === "/" ? SITE_URL : `${SITE_URL}${normalizedPath}`;

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    keywords: [
      "Gaurav Patil",
      "Full Stack Engineer",
      "Systems Engineer",
      "Next.js",
      "React",
      "Rust",
      "Tauri",
      "Cloudflare Workers",
      ...keywords,
    ],
    authors: [{ name: SITE_NAME, url: SITE_URL }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: SITE_NAME,
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export function buildHomeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: SITE_NAME,
        url: SITE_URL,
        image: `${SITE_URL}${DEFAULT_AVATAR}`,
        jobTitle: "Full Stack & Systems Engineer",
        sameAs: ["https://github.com/AspiringWebGaurav"],
        knowsAbout: [
          "Next.js",
          "React",
          "TypeScript",
          "Rust",
          "Tauri",
          "Cloudflare Workers",
          "WebRTC",
          "Systems Architecture",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: `${SITE_NAME} — Full Stack & Systems Engineer`,
        publisher: { "@id": `${SITE_URL}/#person` },
        inLanguage: "en-US",
      },
    ],
  };
}

export function buildProjectsJsonLd(
  items: Array<{ title: string; description?: string; url?: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "All Projects — Gaurav Patil",
    url: `${SITE_URL}/projects`,
    description:
      "Complete archive of web platforms, P2P transfer systems, and native Rust & Tauri utilities engineered by Gaurav Patil.",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.slice(0, 25).map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.title,
        ...(item.description ? { description: item.description } : {}),
        ...(item.url ? { url: item.url } : {}),
      })),
    },
  };
}

export function buildGnJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "GN Console — Gaurav Newsletter",
    url: `${SITE_URL}/gn`,
    applicationCategory: "CommunicationApplication",
    operatingSystem: "Any",
    description:
      "Quiet, single-owner newsletter dispatch console crafted by Gaurav Patil with zero ads, zero trackers, and adaptive 3G/4G/Wi-Fi edge rendering.",
    author: { "@id": `${SITE_URL}/#person` },
    image: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
  };
}
