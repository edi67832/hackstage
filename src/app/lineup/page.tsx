"use client";

// Screen 2: the matches, set like a festival lineup poster.
// Best fit is the headliner. Big accounts that don't fit "didn't make the cut".
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, FitRing, Screen, Wordmark, button, euro, formatFollowers } from "@/components/ui";
import { post, useStore } from "@/lib/store";
import { offerFee } from "@/lib/templates";
import type { Match, MatchResult } from "@/lib/types";

const MAX_PICKS = 4;

export default function LineupScreen() {
  const store = useStore();
  const router = useRouter();
  const { brief, matches, picked } = store;
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!store.ready) return;
    if (!brief) {
      router.replace("/");
      return;
    }
    if (matches) return;
    let cancelled = false;
    post<MatchResult>("/api/match", { brief })
      .then((result) => {
        if (cancelled) return;
        store.update({ matches: result, picked: result.lineup.slice(0, brief.creatorsWanted).map((m) => m.creator.id) });
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Couldn't build the lineup."));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once the brief is known
  }, [store.ready, brief, matches]);

  if (!brief) return null;

  function toggle(id: string) {
    const next = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id].slice(-MAX_PICKS);
    store.update({ picked: next, campaign: null });
  }

  const pickedMatches = matches?.lineup.filter((m) => picked.includes(m.creator.id)) ?? [];
  const spent = pickedMatches.reduce((sum, m) => sum + offerFee(brief, m.creator), 0);

  return (
    <Screen className="pb-36">
      <header className="flex items-center justify-between pt-6">
        <Wordmark />
        <Link href="/" className="text-sm text-haze underline-offset-4 hover:underline">
          Edit brief
        </Link>
      </header>

      <p className="mt-10 text-center text-haze">{brief.brand} presents</p>
      <h1 className="font-display text-center text-[4.2rem] leading-[0.85] font-black uppercase">
        Your lineup
      </h1>
      <p className="mx-auto mt-3 max-w-[30ch] text-center text-sm text-haze">
        Ranked by how well each creator&apos;s fans match {brief.product}, not by follower count.
      </p>

      {!matches && !error && (
        <p className="mt-16 text-center text-haze" role="status">
          Booking your lineup…
        </p>
      )}
      {error && (
        <p className="mt-16 text-center text-pink" role="alert">
          {error}
        </p>
      )}

      {matches && (
        <>
          <ol className="mt-8 flex flex-col items-center gap-1 text-center">
            {matches.lineup.map((m, i) => (
              <li key={m.creator.id} className="billing w-full" style={{ animationDelay: `${120 + i * 90}ms` }}>
                <Act
                  match={m}
                  tier={i === 0 ? "headliner" : i < 3 ? "main" : "support"}
                  picked={picked.includes(m.creator.id)}
                  open={open === m.creator.id}
                  onOpen={() => setOpen(open === m.creator.id ? null : m.creator.id)}
                  onPick={() => toggle(m.creator.id)}
                />
              </li>
            ))}
          </ol>

          {matches.cut.length > 0 && (
            <section className="mt-14 border-t border-line pt-8" aria-labelledby="cut-title">
              <h2 id="cut-title" className="font-display text-center text-3xl font-extrabold uppercase text-haze">
                Didn&apos;t make the cut
              </h2>
              <ul className="mt-5 flex flex-col gap-4">
                {matches.cut.map((m) => (
                  <li key={m.creator.id}>
                    <button
                      onClick={() => setOpen(open === m.creator.id ? null : m.creator.id)}
                      aria-expanded={open === m.creator.id}
                      className="w-full text-center"
                    >
                      <span className="font-display block text-4xl leading-none font-extrabold uppercase text-low line-through decoration-pink/80 decoration-2">
                        {m.creator.name}
                      </span>
                      <span className="mt-1 block text-sm text-haze">
                        {formatFollowers(m.creator.followers)} followers. {m.headline}.
                      </span>
                    </button>
                    {open === m.creator.id && <Details match={m} muted />}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {matches && (
        <div className="fixed inset-x-0 bottom-0 border-t border-line bg-night/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[440px] items-center gap-4 px-5 py-4">
            <p className="min-w-0 flex-1 text-sm leading-tight">
              <span className="font-semibold">
                {picked.length} {picked.length === 1 ? "creator" : "creators"} picked
              </span>
              <br />
              <span className="text-haze">
                {euro(spent)} of {euro(brief.budget)}
              </span>
            </p>
            <button
              className={button.primary}
              disabled={picked.length === 0}
              onClick={() => router.push("/campaign")}
            >
              Make the campaign
            </button>
          </div>
        </div>
      )}
    </Screen>
  );
}

const TIER_STYLE = {
  headliner: "text-[3.6rem] text-sun",
  main: "text-[2.6rem] text-paper",
  support: "text-[1.9rem] text-haze",
};

function Act({
  match,
  tier,
  picked,
  open,
  onOpen,
  onPick,
}: {
  match: Match;
  tier: keyof typeof TIER_STYLE;
  picked: boolean;
  open: boolean;
  onOpen: () => void;
  onPick: () => void;
}) {
  return (
    <div className={tier === "headliner" ? "pb-2" : ""}>
      <button onClick={onOpen} aria-expanded={open} className="group w-full">
        <span
          className={`font-display block leading-[0.95] font-black uppercase ${TIER_STYLE[tier]} decoration-pink decoration-[5px] underline-offset-[6px] ${picked ? "underline" : "group-hover:underline group-hover:decoration-line"}`}
        >
          {match.creator.name}
        </span>
        {tier !== "support" && (
          <span className="mt-1 block text-sm text-haze">
            {match.creator.niche}, fit {match.fit}
          </span>
        )}
      </button>
      {open && <Details match={match} picked={picked} onPick={onPick} />}
    </div>
  );
}

function Details({
  match,
  picked,
  onPick,
  muted = false,
}: {
  match: Match;
  picked?: boolean;
  onPick?: () => void;
  muted?: boolean;
}) {
  const c = match.creator;
  return (
    <div className="mt-3 mb-4 rounded-3xl bg-stage p-5 text-left">
      <div className="flex items-center gap-4">
        <Avatar creator={c} size={52} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{c.name}</p>
          <p className="truncate text-sm text-haze">
            {c.handle}, {c.city}
          </p>
        </div>
        <FitRing fit={match.fit} muted={muted} />
      </div>
      <p className="font-display mt-4 text-2xl leading-tight font-extrabold">{match.headline}</p>
      <ul className="mt-2 flex flex-col gap-1.5 text-sm text-paper">
        {match.reasons.map((r) => (
          <li key={r} className="flex gap-2">
            <span aria-hidden="true" className={muted ? "text-low" : "text-pink"}>
              ●
            </span>
            {r}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-haze">
        {formatFollowers(c.followers)} followers, usually {euro(c.fee)} for a video and two stories
      </p>
      {onPick && (
        <div className="mt-4 flex gap-3">
          <button
            className={`${picked ? button.quiet : button.primary} flex-1 px-3 text-sm`}
            onClick={onPick}
            aria-pressed={picked}
          >
            {picked ? "Remove" : "Pick them"}
          </button>
          <Link href={`/offer/${c.id}`} className={`${button.quiet} flex-1 px-3 text-sm`}>
            See their side
          </Link>
        </div>
      )}
    </div>
  );
}
