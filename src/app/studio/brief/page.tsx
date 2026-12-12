"use client";

// The business side starts here: write the brief on the left, watch the cast react on the right.
// Below, the campaigns this business posted for every creator to see.
import { useMemo } from "react";
import { BriefDesk } from "@/components/BriefDesk";
import { Lineup } from "@/components/Lineup";
import { EmptySpot } from "@/components/Poster";
import { PublicAnnouncementBoard } from "@/components/PublicAnnouncementBoard";
import { Shell } from "@/components/Shell";
import { CREATORS } from "@/data/creators";
import { sizeByFit } from "@/data/launches";
import { t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { CUT_LINE, matchCreators } from "@/lib/scoring";
import { useStore } from "@/lib/store";

// How tall each empty outline stands before there is a brief, so the row reads as a group.
const WAITING = [0.72, 0.9, 1, 0.82];

export default function BriefPage() {
  const { tr, say } = usePhrases();
  const { brief, lang } = useStore();
  const copy = t(lang);

  // A preview on the demo cast, re-scored on every edit. The casting page has the full list.
  const cast = useMemo(() => {
    if (!brief) return [];
    const { lineup, cut } = matchCreators(brief, CREATORS);
    return [...lineup, ...cut].slice(0, 5).sort((a, b) => a.creator.id.localeCompare(b.creator.id));
  }, [brief]);

  return (
    <Shell current="brief">
      <div className="grid flex-1 lg:min-h-[calc(100dvh-7rem)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="px-5 py-8 md:px-10 md:py-12 lg:pl-[max(2.5rem,calc((100vw-1320px)/2+2.5rem))] lg:pr-14">
          <BriefDesk />
        </div>

        <aside className="relative flex flex-col justify-end overflow-x-clip bg-stage max-lg:hidden">
          <div className="lg:sticky lg:bottom-0">
            <p className="display t3 max-w-[24ch] px-8 pt-10 pb-8" aria-live="polite">
              {!brief
                ? tr("Tell us about the launch and your cast steps in here.")
                : cast.length > 0
                  ? tr("Change anything on the left and watch who grows.")
                  : copy.casting.emptyTitle}
            </p>
            {cast.length > 0 ? (
              <Lineup
                label={tr("Creators, sized by how well they fit")}
                height="clamp(15rem, 46vh, 24rem)"
                people={cast.map((m) => ({
                  id: m.creator.id,
                  name: m.creator.name,
                  size: sizeByFit(m.fit),
                  value: String(m.fit),
                  say: `${copy.casting.fitSr}${m.fit}. ${say(m.headline)}`,
                  good: m.fit >= CUT_LINE,
                }))}
              />
            ) : (
              <div className="flex items-end justify-center px-6" aria-hidden="true">
                {WAITING.map((size, i) => (
                  <EmptySpot key={i} className={`min-w-0 ${i ? "-ml-[6%]" : ""}`} style={{ width: `${size * 30}%` }} />
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <PublicAnnouncementBoard />
    </Shell>
  );
}
