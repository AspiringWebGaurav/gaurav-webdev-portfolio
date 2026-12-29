import { FEATURED_HEADING, FEATURED_SYSTEMS, type FeaturedSystem } from "@/data/portfolio";
import { SmartMedia } from "@/components/ui/smart-media";
import { NewTabLink } from "@/components/ui/new-tab-link";

export function FeaturedSystems({
  items = FEATURED_SYSTEMS,
}: {
  items?: FeaturedSystem[];
}) {
  return (
    <section id="projects" data-8b-section="projects" aria-labelledby="projects-title">
      <div className="projects__head">
        <h2 className="m-text-2" id="projects-title" data-8b-motion="shift">
          <span className="line">{FEATURED_HEADING.line1}</span>{" "}
          <span className="line">{FEATURED_HEADING.line2}</span>
        </h2>
        <p className="m-text projects__intro">{FEATURED_HEADING.intro}</p>
      </div>

      <ol className="projects__deck">
        {items.map((sys) => (
          <li key={sys.id} className="projects__card">
            <p className="m-text-4 projects__eyebrow">{sys.eyebrow}</p>
            <h3 className="m-text-3 projects__name">{sys.title}</h3>
            <figure className="projects__photo">
              <SmartMedia
                src={sys.image}
                alt={sys.imageAlt}
                width={1200}
                height={900}
                loading="lazy"
                spinnerSize="md"
                tone="dark"
                className="object-cover object-top"
              />
            </figure>
            <p className="m-text projects__text">{sys.summary}</p>
            <div className="projects__links m-text-6">
              <NewTabLink className="m-link-2" href={sys.liveUrl}>
                Open live app
              </NewTabLink>
              {sys.githubUrl ? (
                <NewTabLink className="m-link-2" href={sys.githubUrl}>
                  Source
                </NewTabLink>
              ) : null}
            </div>
            <ul className="projects__tags">
              {(Array.isArray(sys.tags) ? sys.tags : []).map((tag) => (
                <li key={tag} className="m-tag">
                  {tag}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
