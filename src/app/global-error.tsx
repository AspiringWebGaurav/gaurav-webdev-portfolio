"use client";

import { useEffect } from "react";
import { reportRuntimeError } from "@/lib/observability/error-reporter";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportRuntimeError("app:global-error-boundary", error);
  }, [error]);
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          background: "#141414",
          color: "#ece6d8",
          fontFamily: "system-ui, -apple-system, sans-serif",
          overflowX: "clip",
        }}
      >
        <header
          style={{
            width: "100%",
            borderBottom: "1px solid #2c2a27",
            padding: "16px clamp(16px, 4vw, 56px)",
            boxSizing: "border-box",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "#ece6d8",
              textDecoration: "none",
              fontWeight: 800,
              fontSize: "14px",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            Gaurav Patil
          </a>
          <a
            href="/projects"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "#a7a194",
              textDecoration: "none",
              fontSize: "12px",
              fontFamily: "monospace",
            }}
          >
            Projects ↗
          </a>
        </header>

        <main
          style={{
            flex: 1,
            width: "100%",
            maxWidth: "1440px",
            margin: "0 auto",
            boxSizing: "border-box",
            padding: "clamp(48px, 10vw, 120px) clamp(16px, 4vw, 56px)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "11px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#ff4d1f",
              fontFamily: "monospace",
            }}
          >
            Critical Recovery
          </p>
          <div
            style={{
              marginTop: "16px",
              borderTop: "1px solid #2c2a27",
              borderBottom: "1px solid #2c2a27",
              padding: "clamp(32px, 6vw, 72px) 0",
            }}
          >
            <h1
              style={{
                margin: 0,
                fontSize: "clamp(2rem, 6vw, 4.5rem)",
                lineHeight: 0.95,
                fontWeight: 900,
                textTransform: "uppercase",
                letterSpacing: "-0.03em",
              }}
            >
              Unable to render page
            </h1>
            <p
              style={{
                margin: "20px 0 0",
                maxWidth: "560px",
                fontSize: "15px",
                lineHeight: 1.65,
                color: "#a7a194",
              }}
            >
              A root layout error interrupted rendering. You can retry safely below or
              open the portfolio home in a new tab.
            </p>
            {error.digest ? (
              <p
                style={{
                  margin: "20px 0 0",
                  fontSize: "12px",
                  fontFamily: "monospace",
                  color: "#a7a194",
                  borderLeft: "2px solid #ff4d1f",
                  paddingLeft: "12px",
                  wordBreak: "break-all",
                }}
              >
                Digest: {error.digest}
              </p>
            ) : null}
            <div style={{ marginTop: "28px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => reset()}
                style={{
                  cursor: "pointer",
                  border: "none",
                  borderRadius: "999px",
                  background: "#ff4d1f",
                  color: "#141414",
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  minHeight: "44px",
                  padding: "0 24px",
                }}
              >
                Reload app
              </button>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  cursor: "pointer",
                  border: "1px solid #2c2a27",
                  borderRadius: "999px",
                  background: "transparent",
                  color: "#ece6d8",
                  fontSize: "12px",
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  minHeight: "44px",
                  padding: "0 24px",
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                Open home ↗
              </a>
            </div>
          </div>
        </main>

        <footer
          style={{
            width: "100%",
            borderTop: "1px solid #2c2a27",
            padding: "20px clamp(16px, 4vw, 56px)",
            boxSizing: "border-box",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            fontSize: "11px",
            color: "#a7a194",
            fontFamily: "monospace",
          }}
        >
          <span>© Gaurav Patil</span>
          <span>V0.0.1</span>
        </footer>
      </body>
    </html>
  );
}
