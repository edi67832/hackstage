"use client";

// The casting: everyone on one stage, then the same people as a list you can compare line by line.
// Best fit leads. Switch to followers and both the stage and the list show how different that looks.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { CreatorSheet } from "@/components/CreatorSheet";
import { Lineup } from "@/components/Lineup";
import { Shell } from "@/components/Shell";
import { CheckIcon, PlusIcon, Switch, Thumb, button, wrap } from "@/components/ui";
import { sizeByFit, sizeByFollowers } from "@/data/launches";
import { euro, formatFollowers } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { CUT_LINE } from "@/lib/scoring";
import { post, useStore } from "@/lib/store";
import { offerFee } from "@/lib/templates";
import type { Match, MatchResult } from "@/lib/types";

const MAX_PICKS = 5;
type Sort = "fit" | "followers";

export default function CastingPage() {
  const { tr, say } = usePhrases();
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

  // The stage holds nine: the best six and the three big names that were left out. They keep their
  // places when the view changes, so you can see who grows and who shrinks.
  const stage = [...(matches?.lineup.slice(0, 9 - (matches?.cut.length ?? 0)) ?? []), ...(matches?.cut ?? [])].sort((a, b) =>
    a.creator.id.localeCompare(b.creator.id),
  );
  const onPhone = new Set([...(matches?.lineup.slice(0, 3) ?? []), ...(matches?.cut.slice(0, 2) ?? [])].map((m) => m.creator.id));
  const most = Math.max(1, ...stage.map((m) => m.creator.followers));

  const row = (m: Match) => (
    <Row
      key={m.creator.id}
      match={m}
      lang={lang}
      picked={picked.includes(m.creator.id)}
      blocked={full}
      onOpen={() => setOpenId(m.creator.id)}
      onPick={() => toggle(m.creator.id)}
    />
  );

  return (
    <Shell current="casting">
      <div className="flex-1 pb-40">
        <section className="overflow-x-clip bg-stage" aria-labelledby="casting">
          <div className={`${wrap} flex flex-col gap-6 pt-8 md:pt-10 lg:flex-row lg:items-end lg:justify-between`}>
            <div>
              <h1 id="casting" className="display t1">
                {copy.title(say(brief.product))}
              </h1>
              <p className="mt-3 max-w-[60ch] text-lg leading-relaxed">{sort === "fit" ? copy.fitSubtitle : copy.followersSubtitle}</p>
            </div>
            {matches && matches.lineup.length > 0 && (
              <Switch
                label={copy.sortLabel}
                value={sort}
                onChange={changeSort}
                options={[
                  ["followers", copy.mostFollowers],
                  ["fit", copy.bestFit],
                ]}
                className="shrink-0 max-lg:w-full max-lg:max-w-md"
              />
            )}
          </div>

          {stage.length > 0 ? (
            <div className="mx-auto mt-2 max-w-[1320px] md:px-10">
              <Lineup
                label={sort === "fit" ? tr("Creators, sized by how well they fit") : tr("Creators, sized by followers")}
                height="clamp(14rem, 36vh, 22rem)"
                phoneHeight="13rem"
                onSelect={setOpenId}
                people={stage.map((m) => ({
                  id: m.creator.id,
                  name: m.creator.name,
                  size: sort === "fit" ? sizeByFit(m.fit) : sizeByFollowers(m.creator.followers, most),
                  value: sort === "fit" ? String(m.fit) : formatFollowers(m.creator.followers),
                  say: `${copy.fitSr}${m.fit}, ${formatFollowers(m.creator.followers)} ${copy.followers}`,
                  good: sort === "fit" && m.fit >= CUT_LINE,
                  picked: picked.includes(m.creator.id),
                  wideOnly: !onPhone.has(m.creator.id),
                }))}
              />
            </div>
          ) : (
            <div className="h-56 md:h-80" role={!matches && !error ? "status" : undefined}>
              {!matches && !error && <p className={`${wrap} display t3 animate-pulse pt-10`}>{copy.finding}…</p>}
            </div>
          )}
        </section>

        <div className={`${wrap} pt-8 md:pt-12`}>
          {error && (
            <div role="alert">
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

          {matches && matches.lineup.length === 0 && (
            <div className="max-w-[54ch]">
              <h2 className="display t2">{copy.emptyTitle}</h2>
              <p className="mt-4 text-lg leading-relaxed text-soft">{copy.emptyBody}</p>
              <button className={`${button.primary} mt-6`} onClick={() => router.push("/studio/brief")}>
                {copy.changeBrief}
              </button>
            </div>
          )}

          {wall.length > 0 && (
            <div>
              <div className={`${COLUMNS} hidden border-b-[1.5px] border-ink pb-2.5 text-soft md:grid`} aria-hidden="true">
                <span />
                <span>{tr("Creator")}</span>
                <span>{tr("Why")}</span>
                <span className="text-right">{t(lang).sheet.followers}</span>
                <span className="text-right">{t(lang).sheet.usualFee}</span>
                <span className="text-right">{tr("Fit")}</span>
                <span />
              </div>
              <ul className="divide-y divide-line">{wall.map(row)}</ul>
            </div>
          )}

          {sort === "fit" && matches && matches.cut.length > 0 && (
            <section aria-labelledby="cut" className="mt-14">
              <h2 id="cut" className="display t2">
                {copy.cutTitle}
              </h2>
              <p className="mt-3 max-w-[60ch] text-lg leading-relaxed text-soft">{copy.cutBody(CUT_LINE)}</p>
              <ul className="mt-5 divide-y divide-line border-t-[1.5px] border-ink">{matches.cut.map(row)}</ul>
            </section>
          )}
        </div>
      </div>

      {matches && matches.lineup.length > 0 && (
        <div
          style={{ viewTransitionName: "tray" }}
          className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 bg-ink text-white md:bottom-0"
        >
          {/* How much of the budget is spoken for. */}
          <div className="h-1.5 bg-white/25" aria-hidden="true">
            <div className={`h-full origin-left transition-transform duration-500 ${over ? "bg-[#ff8fa6]" : "bg-key"}`} style={{ transform: `scaleX(${Math.min(1, spent / brief.budget)})` }} />
          </div>
          <div className={`${wrap} flex items-center gap-5 py-3 md:py-4`}>
            <div className="hidden gap-1.5 sm:flex">
              {pickedMatches.map((m) => (
                <button key={m.creator.id} type="button" onClick={() => toggle(m.creator.id)} aria-label={copy.removeCreator(m.creator.name)} title={copy.removeCreator(m.creator.name)}>
                  <Thumb id={m.creator.id} className="size-12" />
                </button>
              ))}
            </div>
            <p className="min-w-0 flex-1 leading-tight" aria-live="polite">
              <span className="text-lg font-bold">{picked.length === 0 ? copy.nobodyPicked : copy.pickedCount(picked.length)}</span>
              <span className={`block ${over ? "font-semibold text-[#ffb3c4]" : "text-white/80"}`}>
                {over ? copy.overBudget(euro(spent - brief.budget)) : copy.ofBudget(euro(spent), euro(brief.budget))}
              </span>
            </p>
            <button className={`${button.light} !px-5 md:!px-7`} disabled={picked.length === 0} onClick={() => router.push("/campaign")}>
              {copy.planCampaign}
            </button>
          </div>
        </div>
      )}

      {openMatch && (
        <CreatorSheet
          key={openMatch.creator.id}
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

const COLUMNS = "md:grid-cols-[4rem_minmax(0,1.2fr)_minmax(0,1.5fr)_5.5rem_6.5rem_4rem_7.5rem] md:gap-x-5";

/** One creator as a line in the list. The whole line opens their page; the button picks them. */
function Row({
  match,
  lang,
  picked,
  blocked,
  onOpen,
  onPick,
}: {
  match: Match;
  lang: Lang;
  picked: boolean;
  blocked: boolean;
  onOpen: () => void;
  onPick: () => void;
}) {
  const { say } = usePhrases();
  const c = match.creator;
  const copy = t(lang).casting;
  const fits = match.fit >= CUT_LINE;
  const pickText = t(lang).sheet;
  return (
    <li
      className={`${COLUMNS} group relative grid grid-cols-[4rem_1fr_auto] items-center gap-x-4 py-4 hover:bg-floor`}
      style={{ viewTransitionName: `row-${c.id}` }}
    >
      <Thumb id={c.id} className="size-16" />
      <div className="min-w-0">
        <h3 className="text-lg leading-tight font-bold">
          <button onClick={onOpen} className="text-left after:absolute after:inset-0 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
            {c.name}
          </button>
        </h3>
        <p className="text-soft">{say(c.niche)}</p>
        <p className="text-soft md:hidden">
          {formatFollowers(c.followers)} {copy.followers}, {euro(c.fee)}
        </p>
      </div>
      <p className="leading-snug max-md:hidden">{say(match.headline)}</p>
      <p className="text-right tabular-nums max-md:hidden">{formatFollowers(c.followers)}</p>
      <p className="text-right tabular-nums max-md:hidden">{euro(c.fee)}</p>
      <p className="text-right">
        <span className="sr-only">{copy.fitSr}</span>
        <span className={`display t3 px-1.5 py-0.5 tabular-nums ${fits ? "bg-key" : ""}`}>{match.fit}</span>
      </p>
      <div className="relative z-10 max-md:col-span-2 max-md:col-start-2 max-md:mt-2.5">
        <button
          onClick={onPick}
          aria-pressed={picked}
          disabled={blocked && !picked}
          title={blocked && !picked ? copy.maxPicksTitle(MAX_PICKS) : undefined}
          aria-label={picked ? copy.removeCreator(c.name) : copy.pickCreator(c.name)}
          className={`${picked ? button.yes : `${button.quiet} bg-wall`} ${button.small} w-full max-md:!px-4`}
        >
          {picked ? <CheckIcon /> : <PlusIcon />}
          {picked ? pickText.picked : pickText.pick}
        </button>
      </div>
    </li>
  );
}
