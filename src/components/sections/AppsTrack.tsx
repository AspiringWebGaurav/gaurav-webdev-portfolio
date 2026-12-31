import { APPS_HEADING, ECOSYSTEM_APPS, type EcosystemAppItem } from "@/data/portfolio";
import { BeamsBackground } from "@/components/ui/beams-background";
import { SmartMedia } from "@/components/ui/smart-media";
import { NewTabLink } from "@/components/ui/new-tab-link";

export function AppsTrack({
  items = ECOSYSTEM_APPS,
}: {
  items?: EcosystemAppItem[];
}) {
  return (
    <section id="apps" className="is-tracking" data-8b-section="apps" aria-labelledby="apps-title">
      <BeamsBackground intensity="subtle" palette="brand" className="z-0" />
      <div className="apps__stage">
        <div className="apps__rail">
          <div className="apps__head">
            <h2 className="m-text-2" id="apps-title">
              <span className="line">{APPS_HEADING.line1}</span>{" "}
              <span className="line">{APPS_HEADING.line2}</span>
            </h2>
            <p className="m-text apps__intro">{APPS_HEADING.intro}</p>
          </div>

          <ol className="apps__track">
            {items.map((app) => {
              const imageSrc = typeof app.image === "string" ? app.image : "/brand/logo.png";
              const isContainFrame = imageSrc.startsWith("/brand/");
              return (
                <li key={app.id} className="apps__item">
                  <p className="apps__big" aria-hidden="true">
                    {app.indexLabel}
                  </p>
                  <figure
                    className={
                      isContainFrame ? "apps__photo apps__photo--contain" : "apps__photo"
                    }
                  >
                    <SmartMedia
                      src={imageSrc}
                      alt={app.imageAlt}
                      width={1000}
                      height={800}
                      loading="lazy"
                      spinnerSize="md"
                      tone="dark"
                      className={isContainFrame ? "object-contain p-6" : "object-cover object-top"}
                    />
                  </figure>
                  <p className="m-text-4 apps__label">{app.platform}</p>
                  <h3 className="m-text-3 apps__title">{app.name}</h3>
                  <p className="m-text apps__text">{app.summary}</p>
                  <div className="apps__links m-text-6">
                    <NewTabLink className="m-link-2" href={app.downloadUrl}>
                      Download
                    </NewTabLink>
                    <NewTabLink className="m-link-2" href={app.docsUrl}>
                      Docs
                    </NewTabLink>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
