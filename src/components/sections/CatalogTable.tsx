import {
  CATALOG_HEADING,
  ECOSYSTEM_APPS,
  FEATURED_SYSTEMS,
  PUBLISHED_CATALOG,
  type CatalogEntry,
  type EcosystemAppItem,
  type FeaturedSystem,
} from "@/data/portfolio";
import { NewTabLink } from "@/components/ui/new-tab-link";

function CatalogArrow() {
  return (
    <span className="catalog__arrow" aria-hidden="true">
      <svg viewBox="0 0 16 16">
        <path d="M4 12 12 4M5.5 4H12v6.5" />
      </svg>
    </span>
  );
}

interface CatalogRow {
  id: string;
  name: string;
  category: string;
  stack: string;
  year: string;
  liveUrl: string;
}

export function CatalogTable({
  featuredSystems = FEATURED_SYSTEMS,
  ecosystemApps = ECOSYSTEM_APPS,
  catalogEntries = PUBLISHED_CATALOG,
}: {
  featuredSystems?: FeaturedSystem[];
  ecosystemApps?: EcosystemAppItem[];
  catalogEntries?: CatalogEntry[];
}) {
  const featuredRows: CatalogRow[] = featuredSystems.map((sys) => ({
    id: sys.id,
    name: sys.title,
    category: sys.summary,
    stack: sys.eyebrow,
    year: "2026",
    liveUrl: sys.liveUrl,
  }));

  const rows: CatalogRow[] = [
    ...featuredRows,
    ...catalogEntries,
  ];

  const totalSystems =
    featuredSystems.length + ecosystemApps.length + catalogEntries.length;

  return (
    <section id="catalog" data-8b-section="catalog" aria-labelledby="catalog-title">
      <div className="catalog__head">
        <h2 className="m-text-2" id="catalog-title" data-8b-motion="shift">
          <span className="line">{CATALOG_HEADING.line1}</span>{" "}
          <span className="line">{CATALOG_HEADING.line2}</span>
        </h2>
        <p className="m-text catalog__intro">{CATALOG_HEADING.intro}</p>
      </div>

      <div className="catalog__wrap">
        <table className="catalog__table m-text">
          <caption className="visually-hidden">
            Published production systems and web platforms built by Gaurav Patil
          </caption>
          <thead className="m-text-6">
            <tr>
              <th scope="col">Platform</th>
              <th scope="col">Focus</th>
              <th scope="col">Stack</th>
              <th scope="col">Link</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((entry) => (
              <tr key={entry.id}>
                <th scope="row" className="m-text-3">
                  <NewTabLink
                    className="catalog__link catalog__name"
                    href={entry.liveUrl}
                  >
                    <span>{entry.name}</span>
                    <CatalogArrow />
                  </NewTabLink>
                </th>
                <td>{entry.category}</td>
                <td>{entry.stack}</td>
                <td>
                  <NewTabLink
                    className="m-link-2 catalog__link catalog__visit"
                    href={entry.liveUrl}
                  >
                    <span>Visit {entry.year}</span>
                    <CatalogArrow />
                  </NewTabLink>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="catalog__actions" data-8b-motion="rise">
        <p className="m-text-6 catalog__count">
          Showing {rows.length} published platforms · {totalSystems} total systems in local archive
        </p>
        <NewTabLink className="m-btn" href="/projects">
          <span className="m-btn__label">View all projects</span>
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
