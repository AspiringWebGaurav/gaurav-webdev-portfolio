import type { CSSProperties } from "react";
import { ENGINEERING_PRINCIPLES, PRINCIPLES_HEADING } from "@/data/portfolio";

export function PrinciplesSection() {
  return (
    <section id="promises" data-8b-section="promises" aria-labelledby="promises-title">
      <div className="promises__head">
        <h2 className="m-text-2" id="promises-title" data-8b-motion="shift">
          <span className="line">{PRINCIPLES_HEADING.line1}</span>{" "}
          <span className="line">{PRINCIPLES_HEADING.line2}</span>
        </h2>
        <p className="m-text promises__intro">{PRINCIPLES_HEADING.intro}</p>
      </div>

      <ol className="promises__list">
        {ENGINEERING_PRINCIPLES.map((item) => (
          <li key={item.id} className="promises__item">
            <div className="promises__band">
              <span className="promises__field" aria-hidden="true" />
              <p
                className="promises__line"
                style={{ "--len": item.charLen } as CSSProperties}
              >
                {item.headline}
              </p>
            </div>
            <p className="m-text promises__text">{item.detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
