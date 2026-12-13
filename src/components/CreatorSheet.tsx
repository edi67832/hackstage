"use client";

// One creator up close. A native <dialog>, so focus and Escape work for free:
// side panel on desktop, bottom sheet on phones.
import { useEffect, useRef } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { getCreator } from "@/data/creators";
import { euro, formatFollowers, list } from "@/lib/format";
import { INTEREST_LABEL, t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { CUT_LINE, WEIGHTS } from "@/lib/scoring";
import { useStore } from "@/lib/store";
import type { Brief, Match } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/vocab";
import { AiFitCard } from "./FitSummarySheet";
import { Figure } from "./Portrait";
import { CloseIcon, StarRating, VerifiedBadge, button } from "./ui";
import { useLooks } from "@/lib/looks";

const PART_KEYS = ["audience", "content", "engagement", "budget", "brand"] as const;

export function CreatorSheet({
  brief,
  match,
  picked,
  blocked,
  onPick,
  onClose,
}: {
  brief?: Brief;
  match: Match;
  picked: boolean;
  blocked: boolean;
  onPick: () => void;
  onClose: () => void;
}) {
  const { paperOf } = useLooks();
  const { tr, say } = usePhrases();
  const { lang } = useStore();
  const copy = t(lang).sheet;
  const partLabels = t(lang).home.parts;
  const ref = useRef<HTMLDialogElement>(null);
  const c = match.creator;
  const meta = getArtistMeta(c);
  // Ratings exist for the demo cast only. A creator who just signed up has none yet.
  const rated = Boolean(getCreator(c.id));
  const fits = match.fit >= CUT_LINE;

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-name"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="flex min-h-full flex-col">
        <div
          className="relative h-56 shrink-0 overflow-hidden md:h-72"
          style={{ background: match.fit < CUT_LINE ? "#d9d3d9" : paperOf(c.id) }}
        >
          <Figure id={c.id} className={`absolute inset-x-0 bottom-0 h-[96%] w-full ${match.fit < CUT_LINE ? "grayscale" : ""}`} />
          <button
            onClick={() => ref.current?.close()}
            aria-label={copy.close}
            className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-wall"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 px-5 pt-6 pb-6 md:px-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              {rated && (
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {meta.verified && <VerifiedBadge label={tr("Verified")} />}
                  <StarRating rating={meta.rating} count={meta.reviewCount} />
                </div>
              )}
              <h2 id="sheet-name" className="display text-5xl">
                {c.name}
              </h2>
              <p className="mt-3 text-soft">
                {rated ? `${say(meta.specialization)} · ${say(meta.setup)}` : say(c.niche)}
              </p>
              <p className="text-soft">
                {say(c.city)} · {c.handle}
              </p>
            </div>
            <p className="text-right">
              <span className="display block text-6xl">{match.fit}</span>
              <span className="mt-1.5 block text-sm whitespace-nowrap text-soft">{copy.fitOutOf100}</span>
            </p>
          </div>

          <p className="mt-5 leading-relaxed">{say(c.bio)}</p>

          {brief && (
            <AiFitCard
              brief={brief}
              creatorId={c.id}
              initialFits={fits}
              showHighlights={false}
              className="mt-6"
            />
          )}

          <h3 className="mt-7 text-lg font-bold">{say(match.headline)}</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-snug marker:text-soft">
            {match.reasons.map((r) => (
              <li key={r}>{say(r)}</li>
            ))}
          </ul>

          <h3 className="mt-7 text-lg font-bold">{copy.scoreBreakdown}</h3>
          <dl className="mt-3 space-y-2.5">
            {PART_KEYS.map((key) => {
              const points = Math.round(match.parts[key] * WEIGHTS[key] * 100);
              const max = Math.round(WEIGHTS[key] * 100);
              return (
                <div key={key} className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-3 text-sm">
                  <dt>{partLabels[key].name}</dt>
                  <dd className="h-2.5 overflow-hidden rounded-full bg-floor" aria-hidden="true">
                    <div className="fill h-full rounded-full bg-ink" style={{ width: `${match.parts[key] * 100}%` }} />
                  </dd>
                  <dd className="text-right text-soft tabular-nums">{copy.of(points, max)}</dd>
                </div>
              );
            })}
          </dl>

          <dl className="mt-7 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-line pt-5">
            <Fact label={copy.followers}>{formatFollowers(c.followers)}</Fact>
            <Fact label={copy.reactions}>{c.engagement}%</Fact>
            <Fact label={copy.fansAged}>{copy.ageRange(c.audienceAge[0], c.audienceAge[1])}</Fact>
            <Fact label={copy.usualFee}>{euro(c.fee)}</Fact>
            <Fact label={copy.postsOn}>{list(c.platforms.map((p) => PLATFORM_LABEL[p]), lang)}</Fact>
            <Fact label={copy.fansInto}>
              {list(
                c.audienceInterests.slice(0, 3).map((i) => INTEREST_LABEL[lang][i]),
                lang,
              )}
            </Fact>
          </dl>
        </div>

        <div className="sticky bottom-0 flex gap-3 border-t border-line bg-wall px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-8 md:py-4">
          <button className={`${picked ? button.quiet : button.primary} flex-1 px-3`} onClick={onPick} disabled={blocked && !picked}>
            {picked ? copy.remove : blocked ? copy.maxPicked : copy.pickFirst(c.name.split(" ")[0])}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-soft">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}
