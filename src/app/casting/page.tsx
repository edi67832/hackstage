"use client";

// The casting wall: every match as a comp card. Best fit leads.
// Sorting by followers instead shows how different the wall would look.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { CreatorSheet } from "@/components/CreatorSheet";
import { Figure } from "@/components/Portrait";
import { Shell } from "@/components/Shell";
import { CheckIcon, PlusIcon, Thumb, button, wrap } from "@/components/ui";
import { PAPERS } from "@/data/looks";
import { euro, formatFollowers } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { CUT_LINE } from "@/lib/scoring";
import { post, useStore } from "@/lib/store";
import { offerFee } from "@/lib/templates";
import type { Match, MatchResult } from "@/lib/types";
import { useLooks } from "@/lib/looks";
import { useTilt } from "@/lib/use-tilt";

const MAX_PICKS = 5;
type Sort = "fit" | "followers";

export default function CastingPage() {
  const { say } = usePhrases();
  const store = useStore();
  const router = useRouter();
  const { brief, matches, matchesLang, picked, lang } = store;
  const copy = t(lang).casting;
  const [openId, setOpenId] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("fit");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!store.ready) return;
    if (!brief) {
      router.replace("/studio/brief");
      return;
    }
    // Text the AI wrote in the other language is written again. The picks stay.
    if (matches && (!matchesLang || matchesLang === lang)) return;
    let cancelled = false;
    post<MatchResult & { source: "ai" | "fallback" }>("/api/match", { brief, lang })
      .then(({ source, ...result }) => {
        if (cancelled) return;
        store.update({
          matches: result,
          matchesLang: source === "ai" ? lang : null,
          ...(matches ? {} : { picked: result.lineup.slice(0, brief.creatorsWanted).map((m) => m.creator.id) }),
        });
      })
      .catch((e) => !cancelled && !matches && setError(e instanceof Error ? e.message : copy.loadError));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once the brief is known
  }, [store.ready, brief, matches, matchesLang, lang, attempt]);

  if (!brief) return <Shell current="casting">{null}</Shell>;

  const full = picked.length >= MAX_PICKS;
  function toggle(id: string) {
    if (!picked.includes(id) && full) return;
    store.update({ picked: picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id], campaign: null });
  }

  function changeSort(next: Sort) {
    if (next === sort) return;
    if (!document.startViewTransition) return setSort(next);
    document.startViewTransition(() => flushSync(() => setSort(next)));
  }

  const all = matches ? [...matches.lineup, ...matches.cut] : [];
  const wall = sort === "fit" ? (matches?.lineup ?? []) : [...all].sort((a, b) => b.creator.followers - a.creator.followers);
  const openMatch = all.find((m) => m.creator.id === openId);
  const pickedMatches = all.filter((m) => picked.includes(m.creator.id));
  const spent = pickedMatches.reduce((sum, m) => sum + offerFee(brief, m.creator), 0);
  const over = spent > brief.budget;

  const card = (m: Match, lead = false) => (
    <CompCard
      key={m.creator.id}
      match={m}
      lang={lang}
      lead={lead}
      picked={picked.includes(m.creator.id)}
      blocked={full}
      onOpen={() => setOpenId(m.creator.id)}
      onPick={() => toggle(m.creator.id)}
    />
  );

  return (
    <Shell current="casting">
      <div className={`${wrap} flex-1 pt-6 pb-40 md:pt-10`}>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="display text-[clamp(3.4rem,7vw,6.5rem)]">{copy.title(say(brief.product))}</h1>
            <p className="mt-5 max-w-[58ch] leading-relaxed text-soft md:mt-7">
              {sort === "fit" ? copy.fitSubtitle : copy.followersSubtitle}
            </p>
          </div>
          {matches && matches.lineup.length > 0 && (
            <div role="group" aria-label={copy.sortLabel} className="flex shrink-0 rounded-full bg-floor p-1 max-md:w-full">
              {(
                [
                  ["fit", copy.bestFit],
                  ["followers", copy.mostFollowers],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  aria-pressed={sort === id}
                  onClick={() => changeSort(id)}
                  className="min-h-11 rounded-full px-5 text-sm font-semibold text-soft transition-colors duration-200 ease-out hover:text-ink aria-pressed:bg-ink aria-pressed:text-white max-md:flex-1"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div role="alert" className="mt-12">
            <p className="text-lg font-semibold text-alert">{say(error)}</p>
            <button
              className={`${button.quiet} mt-4`}
              onClick={() => {
                setError("");
                setAttempt((a) => a + 1);
              }}
            >
              {copy.tryAgain}
            </button>
          </div>
        )}

        {!matches && !error && (
          <div role="status" className="mt-8">
            <span className="sr-only">{copy.finding}</span>
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-5" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <div
                  key={i}
                  className={`animate-pulse rounded-md ${i === 0 ? "col-span-2 aspect-[4/5] md:row-span-2 md:aspect-auto" : "aspect-[4/5]"}`}
                  style={{ background: Object.values(PAPERS)[i], animationDelay: `${i * 120}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {matches && matches.lineup.length === 0 && (
          <div className="mt-12 max-w-[50ch]">
            <p className="display text-4xl">{copy.emptyTitle}</p>
            <p className="mt-4 leading-relaxed text-soft">{copy.emptyBody}</p>
            <button className={`${button.primary} mt-6`} onClick={() => router.push("/studio/brief")}>
              {copy.changeBrief}
            </button>
          </div>
        )}

        {wall.length > 0 && (
          <div className="stagger-grid mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-5 md:gap-y-10">
            {wall.map((m, i) => card(m, i === 0))}
          </div>
        )}

        {sort === "fit" && matches && matches.cut.length > 0 && (
          <section aria-labelledby="cut" className="mt-16 grid grid-cols-2 gap-x-4 gap-y-8 border-t-2 border-ink pt-8 md:mt-24 md:grid-cols-4 md:gap-x-5">
            <div className="max-md:col-span-2">
              <h2 id="cut" className="display text-5xl">
                {copy.cutTitle}
              </h2>
              <p className="mt-4 max-w-[34ch] leading-relaxed text-soft">{copy.cutBody(CUT_LINE)}</p>
            </div>
            {matches.cut.map((m) => card(m))}
          </section>
        )}
      </div>

      {matches && matches.lineup.length > 0 && (
        <div
          style={{ viewTransitionName: "tray" }}
          className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 bg-ink text-white md:bottom-0"
        >
          <div className={`${wrap} flex items-center gap-4 py-3 md:py-4`}>
            <div className="hidden gap-1.5 sm:flex">
              {pickedMatches.map((m) => (
                <Thumb key={m.creator.id} id={m.creator.id} className="size-11" />
              ))}
            </div>
            <p className="min-w-0 flex-1 leading-tight" aria-live="polite">
              <span className="font-bold">{picked.length === 0 ? copy.nobodyPicked : copy.pickedCount(picked.length)}</span>
              <span className={`block text-sm ${over ? "font-semibold text-[#ffb3c4]" : "text-white/75"}`}>
                {over ? copy.overBudget(euro(spent - brief.budget)) : copy.ofBudget(euro(spent), euro(brief.budget))}
              </span>
            </p>
            <button className={`${button.primary} px-5 md:px-7`} disabled={picked.length === 0} onClick={() => router.push("/campaign")}>
              {copy.planCampaign}
            </button>
          </div>
        </div>
      )}

      {openMatch && (
        <CreatorSheet
          key={openMatch.creator.id}
          brief={brief}
          match={openMatch}
          picked={picked.includes(openMatch.creator.id)}
          blocked={full}
          onPick={() => toggle(openMatch.creator.id)}
          onClose={() => setOpenId(null)}
        />
      )}
    </Shell>
  );
}

function CompCard({
  match,
  lang,
  lead,
  picked,
  blocked,
  onOpen,
  onPick,
}: {
  match: Match;
  lang: Lang;
  lead: boolean;
  picked: boolean;
  blocked: boolean;
  onOpen: () => void;
  onPick: () => void;
}) {
  const { paperOf } = useLooks();
  const { say } = usePhrases();
  const c = match.creator;
  const copy = t(lang).casting;
  const low = match.fit < CUT_LINE;
  const { ref: tiltRef, handlers: tiltHandlers } = useTilt<HTMLDivElement>(lead ? 4 : 7);
  return (
    <article
      {...tiltHandlers}
      className={`group relative flex flex-col ${lead ? "col-span-2 md:row-span-2" : ""}`}
      style={{ viewTransitionName: `card-${c.id}` }}
    >
      <div
        ref={tiltRef}
        className={`tilt overflow-hidden rounded-md ${lead ? "min-h-[min(112vw,26rem)] flex-1" : "aspect-[4/5]"} ${
          picked ? "outline-[5px] outline-key" : ""
        }`}
        style={{ background: low ? "#d9d3d9" : paperOf(c.id) }}
      >
        <Figure id={c.id} className={`absolute inset-x-0 bottom-0 h-[97%] w-full transition-transform duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-[1.04] ${low ? "grayscale" : ""}`} />
      </div>

      <div className="mt-3 flex items-start justify-between gap-2">
        <h3 className={`font-display leading-[0.9] font-extrabold tracking-[-0.03em] ${lead ? "text-4xl md:text-6xl" : "text-[1.65rem] md:text-3xl"}`}>
          <button onClick={onOpen} className="text-left after:absolute after:inset-0 group-hover:underline group-hover:decoration-[3px] group-hover:underline-offset-4">
            {c.name}
          </button>
        </h3>
        <p className={`font-display leading-[0.9] font-extrabold tracking-[-0.03em] ${lead ? "text-4xl md:text-6xl" : "text-[1.65rem] md:text-3xl"}`}>
          <span className="sr-only">{copy.fitSr}</span>
          {match.fit}
        </p>
      </div>
      <p className="mt-1.5 text-sm leading-snug font-semibold md:text-base">{say(match.headline)}</p>
      <p className="mt-0.5 text-sm leading-snug text-soft">
        {formatFollowers(c.followers)} {copy.followers}, {euro(c.fee)}
      </p>

      <button
        onClick={onPick}
        aria-pressed={picked}
        disabled={blocked && !picked}
        title={blocked && !picked ? copy.maxPicksTitle(MAX_PICKS) : undefined}
        aria-label={picked ? copy.removeCreator(c.name) : copy.pickCreator(c.name)}
        className={`absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-full transition-[transform,background-color] duration-200 ease-out active:scale-90 disabled:opacity-40 ${
          picked ? "bg-key" : "bg-wall hover:bg-key"
        }`}
      >
        {picked ? <CheckIcon /> : <PlusIcon />}
      </button>
    </article>
  );
}
