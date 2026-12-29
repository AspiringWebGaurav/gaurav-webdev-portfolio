import { CLIENT_VOICES, VOICES_HEADING, type ClientVoice } from "@/data/portfolio";
import { SmartMedia } from "@/components/ui/smart-media";

function VoiceCard({
  item,
  duplicate = false,
}: {
  item: ClientVoice;
  duplicate?: boolean;
}) {
  return (
    <li
      className={duplicate ? "voices__card voices__card--dup" : "voices__card"}
      aria-hidden={duplicate ? true : undefined}
    >
      <blockquote className="m-text-7 voices__quote">
        <p>“{item.quote}”</p>
      </blockquote>
      <div className="voices__author">
        <span className="voices__avatar shrink-0 overflow-hidden rounded-full">
          <SmartMedia
            src={item.avatar}
            alt={duplicate ? "" : `${item.author} avatar`}
            width={40}
            height={40}
            loading="eager"
            spinnerSize="sm"
            tone="dark"
            ariaHidden={duplicate ? true : undefined}
            className="h-full w-full rounded-full object-cover"
          />
        </span>
        <div>
          <p className="m-text-4 voices__who">{item.author}</p>
          <p className="m-text-6 voices__role">{item.role}</p>
        </div>
      </div>
    </li>
  );
}

export function VoicesMarquee({
  items = CLIENT_VOICES,
}: {
  items?: ClientVoice[];
}) {
  return (
    <section id="voices" data-8b-section="voices" aria-labelledby="voices-title">
      <div className="voices__head">
        <h2 className="m-text-2" id="voices-title" data-8b-motion="shift">
          <span className="line">{VOICES_HEADING.line1}</span>{" "}
          <span className="line">{VOICES_HEADING.line2}</span>
        </h2>
      </div>

      <div className="voices__row">
        <ul className="voices__track" data-8b-motion="marquee">
          {items.map((voice) => (
            <VoiceCard key={voice.id} item={voice} />
          ))}
          {items.map((voice) => (
            <VoiceCard key={`dup-${voice.id}`} item={voice} duplicate />
          ))}
        </ul>
      </div>
    </section>
  );
}
