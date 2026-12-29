export const NEW_TAB_PROPS = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;

/**
 * Returns true strictly for same-page hash fragment anchors such as `#projects`
 * or `#opening`. Route hashes like `/#contact` return false because they
 * navigate across pages/routes.
 */
export function isSamePageHash(href: string | undefined | null): boolean {
  if (!href) return false;
  return href.trim().startsWith("#");
}

/**
 * Under the strict proto link policy, every non-hash link (routes, sub-views,
 * external URLs, and mailto:) must open in a new tab/window so the user never
 * loses their current portfolio scroll position or journey.
 */
export function isNewTabRequired(href: string | undefined | null): boolean {
  if (!href) return false;
  return !isSamePageHash(href);
}
