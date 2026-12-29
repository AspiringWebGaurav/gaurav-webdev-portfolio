import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { NEW_TAB_PROPS } from "@/lib/link-policy";

export interface NewTabLinkProps
  extends Omit<ComponentPropsWithoutRef<"a">, "target" | "rel"> {
  href: string;
  children: ReactNode;
  /**
   * Set true only when the link already announces its new-tab behavior via
   * an explicit `aria-label`.
   */
  suppressSrHint?: boolean;
}

/**
 * Enforces the strict proto new-tab link policy: every route, sub-view,
 * external URL, and mailto link always opens in a new tab with
 * `rel="noopener noreferrer"` and accessible screen-reader context.
 */
export function NewTabLink({
  href,
  children,
  suppressSrHint = false,
  ...rest
}: NewTabLinkProps) {
  return (
    <a href={href} {...NEW_TAB_PROPS} {...rest}>
      {children}
      {!suppressSrHint ? (
        <span className="sr-only"> (opens in a new tab)</span>
      ) : null}
    </a>
  );
}
