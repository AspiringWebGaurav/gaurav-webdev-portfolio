import type { CSSProperties } from "react";
import { UpdateControl } from "@/components/update-control";
import { NewTabLink } from "@/components/ui/new-tab-link";
import { isNewTabRequired } from "@/lib/link-policy";
import {
  FOOTER_COLUMNS,
  FOOTER_SUBVIEWS,
  FOOTER_WORDMARK,
  SITE_META,
} from "@/data/portfolio";

export function PortfolioFooter({
  otaConfigured,
  crossPageLinks = false,
}: {
  otaConfigured: boolean;
  crossPageLinks?: boolean;
}) {
  return (
    <footer id="footer" data-8b-section="footer">
      <div className="footer__top-row">
        <a className="footer__top" href="#opening" aria-label="Back to top">
          <span className="footer__top-label">Back to top</span>
          <span className="footer__top-mark" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
            </svg>
          </span>
        </a>
      </div>

      <div className="footer__cols">
        {FOOTER_COLUMNS.map((col) => (
          <div key={col.heading} data-8b-motion="rise">
            <p className="m-text-4 footer__head">{col.heading}</p>
            <ul className="footer__list m-text">
              {col.links.map((link) => {
                const isHash = link.href.startsWith("#");
                const resolvedHref =
                  crossPageLinks && isHash ? `/${link.href}` : link.href;
                const opensNewTab =
                  Boolean(link.external) ||
                  isNewTabRequired(resolvedHref) ||
                  (crossPageLinks && isHash);
                return (
                  <li key={link.label}>
                    {opensNewTab ? (
                      <NewTabLink className="m-link-2" href={resolvedHref}>
                        {link.label}
                      </NewTabLink>
                    ) : (
                      <a className="m-link-2" href={resolvedHref}>
                        {link.label}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <a
        className="footer__mark footer__mark--link"
        href="#opening"
        aria-label={`${FOOTER_WORDMARK.text} — back to top`}
        style={{ "--len": FOOTER_WORDMARK.charLen } as CSSProperties}
      >
        {FOOTER_WORDMARK.text}
      </a>

      <div className="footer__legal m-text-6">
        <p className="footer__legal-copy">{SITE_META.copyright}</p>

        <div className="footer__legal-ota">
          <UpdateControl otaConfigured={otaConfigured} compact />
        </div>

        <ul>
          {FOOTER_SUBVIEWS.map((sub) => (
            <li key={sub.view}>
              <NewTabLink className="m-link-2" href={`/?view=${sub.view}`}>
                {sub.label}
              </NewTabLink>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
