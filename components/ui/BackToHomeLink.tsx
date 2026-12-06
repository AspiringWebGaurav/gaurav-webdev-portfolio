"use client";

import React from "react";

export function BackToHomeLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (typeof window === "undefined") return;
    const targetUrl = new URL(href, window.location.origin);
    try {
      sessionStorage.removeItem("portfolio_scroll_y");
      if (targetUrl.hash) {
        sessionStorage.setItem("portfolio_active_section", targetUrl.hash.replace(/^#/, ""));
      } else {
        sessionStorage.removeItem("portfolio_active_section");
      }
    } catch {}
    if (window.location.pathname === targetUrl.pathname) {
      window.history.replaceState(null, "", targetUrl.pathname + targetUrl.hash);
      window.location.reload();
    } else {
      window.location.assign(targetUrl.pathname + targetUrl.hash);
    }
  };

  return (
    <a href={href} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}
