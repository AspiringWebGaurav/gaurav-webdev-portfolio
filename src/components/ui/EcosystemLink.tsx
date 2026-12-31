"use client";

import React, { useSyncExternalStore } from "react";
import { useTheme } from "@/lib/theme";
import { getSubdomainUrl } from "@/lib/theme/navigation";
import { writeThemeCookieSync } from "@/lib/theme/cookie";

const emptySubscribe = () => () => {};

type EcosystemLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
};

/**
 * Renders the clean canonical href in SSR HTML for SEO/crawlers and
 * upgrades it on mount with cross-subdomain localhost mapping and active ?theme=.
 */
export function EcosystemLink({
  href,
  onClick,
  children,
  ...rest
}: EcosystemLinkProps) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const resolvedHref = mounted ? getSubdomainUrl(href, resolvedTheme) : href;

  return (
    <a
      {...rest}
      href={resolvedHref}
      target="_blank"
      rel="noopener noreferrer"
      suppressHydrationWarning
      onClick={(e) => {
        writeThemeCookieSync(resolvedTheme);
        onClick?.(e);
      }}
    >
      {children}
    </a>
  );
}
