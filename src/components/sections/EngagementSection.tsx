import {
  ENGAGEMENT_HEADING,
  ENGAGEMENT_PORTAL_STRIP,
  ENGAGEMENT_TIERS,
} from "@/data/portfolio";
import { BeamsBackground } from "@/components/ui/beams-background";
import { NewTabLink } from "@/components/ui/new-tab-link";

export function EngagementSection() {
  return (
    <section
      id="engagement"
      data-8b-section="engagement"
      aria-labelledby="engagement-title"
    >
      <BeamsBackground intensity="subtle" palette="brand" className="z-0" />
      <div className="engagement__head">
        <h2 className="m-text-2" id="engagement-title" data-8b-motion="shift">
          <span className="line">{ENGAGEMENT_HEADING.line1}</span>{" "}
          <span className="line">{ENGAGEMENT_HEADING.line2}</span>
        </h2>
        <p className="m-text engagement__intro">{ENGAGEMENT_HEADING.intro}</p>
      </div>

      <div className="engagement__stage">
        <div className="engagement__field engagement__field--1" aria-hidden="true" />
        <div className="engagement__field engagement__field--2" aria-hidden="true" />
        <div className="engagement__field engagement__field--3" aria-hidden="true" />

        {ENGAGEMENT_TIERS.map((tier, idx) => (
          <div
            key={tier.id}
            className={`engagement__col engagement__col--${idx + 1}`}
          >
            <p className="m-text-4">{tier.label}</p>
            <div className="engagement__headline-wrap">
              <h3 className="engagement__headline">{tier.headline}</h3>
              <p className="m-text-6">{tier.unit}</p>
            </div>
            <ul className="engagement__list m-text">
              {tier.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="engagement__portal" data-8b-motion="rise">
        <p className="m-text-5">{ENGAGEMENT_PORTAL_STRIP.statement}</p>
        <NewTabLink className="m-btn" href={ENGAGEMENT_PORTAL_STRIP.ctaUrl}>
          <span className="m-btn__label">{ENGAGEMENT_PORTAL_STRIP.ctaLabel}</span>
          <span className="m-btn__mark" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <path d="M4 12 12 4M5.5 4H12v6.5" />
            </svg>
          </span>
        </NewTabLink>
      </div>
    </section>
  );
}
