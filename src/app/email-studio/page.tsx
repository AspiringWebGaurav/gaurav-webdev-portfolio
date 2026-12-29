import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmailStudioClient } from "@/components/email-studio/email-studio-client";

export function generateMetadata(): Metadata {
  if (process.env.NODE_ENV === "production") {
    return {
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return {
    title: "Email Studio (Dev) — Gaurav Patil",
    description:
      "Development-only HTML email compiler, Gmail rules linter, and live desktop/mobile Gmail preview.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default function EmailStudioPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <EmailStudioClient />;
}
