import { PROCESS_HEADING, PROCESS_STEPS } from "@/data/portfolio";

export function ProcessSection() {
  return (
    <section id="process" data-8b-section="process" aria-labelledby="process-title">
      <div className="process__head">
        <h2 className="m-text-2" id="process-title" data-8b-motion="shift">
          <span className="line">{PROCESS_HEADING.line1}</span>{" "}
          <span className="line">{PROCESS_HEADING.line2}</span>
        </h2>
        <p className="m-text process__intro">{PROCESS_HEADING.intro}</p>
      </div>

      <ol className="process__steps">
        {PROCESS_STEPS.map((item) => (
          <li key={item.step} className="process__step">
            <p className="process__num">{item.step}</p>
            <h3 className="m-text-3 process__title">{item.title}</h3>
            <p className="m-text process__text">{item.summary}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
