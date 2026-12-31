import { EXPERIENCE_HEADING, EXPERIENCE_ROWS, type ExperienceRow } from "@/data/portfolio";
import { BeamsBackground } from "@/components/ui/beams-background";
import { SmartMedia } from "@/components/ui/smart-media";

export function ExperienceSection({
  items = EXPERIENCE_ROWS,
}: {
  items?: ExperienceRow[];
}) {
  return (
    <section id="experience" data-8b-section="experience" aria-labelledby="experience-title">
      <BeamsBackground intensity="subtle" palette="brand" className="z-0" />
      <div className="experience__head">
        <h2 className="m-text-2" id="experience-title" data-8b-motion="shift">
          <span className="line">{EXPERIENCE_HEADING.line1}</span>{" "}
          <span className="line">{EXPERIENCE_HEADING.line2}</span>
        </h2>
        <p className="m-text experience__intro">{EXPERIENCE_HEADING.intro}</p>
      </div>

      <ul className="experience__list">
        {items.map((row) => (
          <li key={row.id} className="experience__row">
            <h3 className="experience__name">
              <span className="experience__first">{row.firstHalf}</span>{" "}
              <span className="experience__last">{row.secondHalf}</span>
            </h3>
            <figure className="experience__photo">
              <SmartMedia
                src={row.icon}
                alt={row.iconAlt}
                width={210}
                height={210}
                loading="eager"
                spinnerSize="sm"
                tone="dark"
                className="object-contain"
              />
            </figure>
            <p className="m-text-6 experience__role">{row.roleMeta}</p>
            <p className="m-text experience__summary">{row.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
