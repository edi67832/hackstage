"use client";

// How a fit score adds up, as one bar. Each part is as wide as it counts (audience 30, style 10),
// and fills with green as far as this person scored on it.
import { t } from "@/lib/i18n";
import { WEIGHTS } from "@/lib/scoring";
import { useStore } from "@/lib/store";
import type { ScoreParts } from "@/lib/types";

const KEYS = ["audience", "content", "engagement", "budget", "brand"] as const;

/** Wide: one row of proportional parts. On phones and in side panels: one line per part. */
export function ScoreBar({ parts, stacked = false }: { parts: ScoreParts; stacked?: boolean }) {
  const { lang } = useStore();
  const names = t(lang).home.parts;
  const copy = t(lang).sheet;
  return (
    <dl className={stacked ? "space-y-3" : "space-y-3 md:flex md:space-y-0"}>
      {KEYS.map((key) => {
        const max = Math.round(WEIGHTS[key] * 100);
        const points = Math.round(parts[key] * max);
        return (
          <div
            key={key}
            title={names[key].text}
            className={stacked ? "grid grid-cols-[5.5rem_1fr_4.2rem] items-center gap-3" : "max-md:grid max-md:grid-cols-[5.5rem_1fr_4.2rem] max-md:items-center max-md:gap-3 md:-ml-[1.5px] md:min-w-0"}
            style={stacked ? undefined : { flexGrow: max, flexBasis: 0 }}
          >
            <dt className={`font-semibold ${stacked ? "text-sm" : "max-md:text-sm md:mb-2 md:truncate"}`}>{names[key].name}</dt>
            <dd aria-hidden="true" className={`overflow-hidden border-[1.5px] border-ink bg-wall ${stacked ? "h-4" : "h-4 md:h-14"}`}>
              <div className="h-full origin-left bg-key transition-transform duration-700 ease-out" style={{ transform: `scaleX(${parts[key]})` }} />
            </dd>
            <dd className={`tabular-nums text-soft ${stacked ? "text-right text-sm" : "max-md:text-right max-md:text-sm md:mt-2"}`}>{copy.of(points, max)}</dd>
          </div>
        );
      })}
    </dl>
  );
}
