"use client";

// Clean slide-over sheet and reusable fit card showing an automatic "Why it fits" / "Why it doesn't fit"
// summary with an immediate shimmer skeleton while loading and a smooth ChatGPT-style word reveal when ready.
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { getArtistMeta } from "@/data/artists-meta";
import { getCreator } from "@/data/creators";
import type { FitSummary } from "@/lib/ai";
import { euro, formatFollowers } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import { useLooks } from "@/lib/looks";
import { usePhrases } from "@/lib/phrases";
import { CUT_LINE, WEIGHTS, matchCreators } from "@/lib/scoring";
import { post, useStore } from "@/lib/store";
import type { Brief, Creator, Match } from "@/lib/types";
import { Figure } from "./Portrait";
import { CloseIcon, StarRating, VerifiedBadge, button } from "./ui";

const PART_KEYS = ["audience", "content", "engagement", "budget", "brand"] as const;

export type FitSummaryResult = {
  summary: FitSummary;
  match: Match;
  source: "ai" | "fallback";
};

const fitCache = new Map<string, FitSummaryResult>();
const inFlightCache = new Map<string, Promise<FitSummaryResult>>();
const revealedCache = new Set<string>();

export function fitCacheKey(brief: Brief, creatorId: string, lang: Lang): string {
  return [
    creatorId,
    brief.brand,
    brief.product,
    brief.budget,
    brief.audienceAge.join("-"),
    brief.interests.join(","),
    brief.vibe.join(","),
    lang,
  ].join("|");
}

export function fetchFitSummary(brief: Brief, creatorId: string, lang: Lang): Promise<FitSummaryResult> {
  const key = fitCacheKey(brief, creatorId, lang);
  const cached = fitCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightCache.get(key);
  if (pending) return pending;

  const promise = post<FitSummaryResult>("/api/fit-summary", { brief, creatorId, lang })
    .then((result) => {
      fitCache.set(key, result);
      return result;
    })
    .finally(() => {
      inFlightCache.delete(key);
    });

  inFlightCache.set(key, promise);
  return promise;
}

function splitWords(text: string): string[] {
  return text.trim() ? text.trim().split(/\s+/) : [];
}

/** Smooth ChatGPT-style word-by-word streaming reveal with a subtle fade and live cursor. */
function StreamedWords({
  words,
  visibleCount,
  animate,
  showCursor,
}: {
  words: string[];
  visibleCount: number;
  animate: boolean;
  showCursor: boolean;
}) {
  const count = Math.max(0, Math.min(words.length, visibleCount));
  if (count === 0 && !showCursor) return null;
  return (
    <>
      {words.slice(0, count).map((word, idx) => (
        <span key={idx} className={animate ? "ai-token" : undefined}>
          {idx > 0 ? " " : ""}
          {word}
        </span>
      ))}
      {showCursor && <span className="ai-cursor" aria-hidden="true" />}
    </>
  );
}

function computeSlices(
  segments: { headline: string[]; summary: string[]; highlights: string[][]; watchOut: string[]; total: number } | null,
  visibleWords: number,
  isStreaming: boolean,
) {
  if (!segments) {
    return {
      headlineCount: 0,
      summaryCount: 0,
      highlightCounts: [] as number[],
      watchOutCount: 0,
      headlineActive: false,
      summaryActive: false,
      activeHighlightIdx: -1,
      watchOutActive: false,
    };
  }

  let rem = visibleWords;
  const headlineCount = Math.min(segments.headline.length, rem);
  rem = Math.max(0, rem - segments.headline.length);

  const summaryCount = Math.min(segments.summary.length, rem);
  rem = Math.max(0, rem - segments.summary.length);

  const highlightCounts: number[] = [];
  for (const words of segments.highlights) {
    const n = Math.min(words.length, rem);
    rem = Math.max(0, rem - words.length);
    highlightCounts.push(n);
  }

  const watchOutCount = Math.min(segments.watchOut.length, rem);

  const headlineActive = isStreaming && visibleWords <= segments.headline.length;
  const summaryActive =
    isStreaming && !headlineActive && visibleWords <= segments.headline.length + segments.summary.length;

  let activeHighlightIdx = -1;
  if (isStreaming && !headlineActive && !summaryActive) {
    let running = segments.headline.length + segments.summary.length;
    for (let i = 0; i < segments.highlights.length; i++) {
      running += segments.highlights[i].length;
      if (visibleWords <= running) {
        activeHighlightIdx = i;
        break;
      }
    }
  }
  const watchOutActive = isStreaming && !headlineActive && !summaryActive && activeHighlightIdx === -1;

  return {
    headlineCount,
    summaryCount,
    highlightCounts,
    watchOutCount,
    headlineActive,
    summaryActive,
    activeHighlightIdx,
    watchOutActive,
  };
}

/**
 * Reusable "Why it fits" / "Why it doesn't fit" panel:
 * - Shows immediately with a crisp shimmer skeleton while the summary generates
 * - Streams the finished summary smoothly word-by-word like ChatGPT
 */
export function AiFitCard({
  brief,
  creatorId,
  initialFits,
  showHighlights = true,
  className = "",
}: {
  brief: Brief;
  creatorId: string;
  initialFits: boolean;
  showHighlights?: boolean;
  className?: string;
}) {
  const { tr, say } = usePhrases();
  const { lang } = useStore();
  const cacheKey = fitCacheKey(brief, creatorId, lang);

  const [reqState, setReqState] = useState<{
    key: string;
    result: FitSummaryResult | null;
    error: string;
  }>({ key: "", result: null, error: "" });
  const [attempt, setAttempt] = useState(0);

  const cachedData = fitCache.get(cacheKey) ?? null;
  const data = cachedData ?? (reqState.key === cacheKey ? reqState.result : null);
  const error = cachedData ? "" : reqState.key === cacheKey ? reqState.error : "";

  useEffect(() => {
    if (fitCache.has(cacheKey)) return;
    let cancelled = false;
    fetchFitSummary(brief, creatorId, lang)
      .then((res) => {
        if (!cancelled) setReqState({ key: cacheKey, result: res, error: "" });
      })
      .catch((e) => {
        if (!cancelled) {
          setReqState({
            key: cacheKey,
            result: null,
            error: e instanceof Error ? e.message : tr("Could not generate fit summary."),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cacheKey, brief, creatorId, lang, attempt, tr]);

  const segments = useMemo(() => {
    if (!data) return null;
    const headline = splitWords(data.summary.headline);
    const summary = splitWords(data.summary.summary);
    const highlights = showHighlights ? data.summary.highlights.map((h) => splitWords(say(h))) : [];
    const watchOut = data.summary.watchOut ? splitWords(data.summary.watchOut) : [];
    const total =
      headline.length +
      summary.length +
      highlights.reduce((acc, item) => acc + item.length, 0) +
      watchOut.length;
    return { headline, summary, highlights, watchOut, total };
  }, [data, showHighlights, say]);

  const alreadyRevealed = Boolean(segments && revealedCache.has(cacheKey));
  const [streamState, setStreamState] = useState<{ key: string; count: number }>({
    key: "",
    count: 0,
  });

  useEffect(() => {
    if (!segments) return;
    if (revealedCache.has(cacheKey)) return;
    let rafId = 0;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      revealedCache.add(cacheKey);
      rafId = requestAnimationFrame(() => setStreamState({ key: cacheKey, count: segments.total }));
      return () => cancelAnimationFrame(rafId);
    }

    const msPerWord = 24;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const next = Math.min(segments.total, Math.max(1, Math.floor(elapsed / msPerWord) + 1));
      setStreamState({ key: cacheKey, count: next });
      if (next < segments.total) {
        rafId = requestAnimationFrame(tick);
      } else {
        revealedCache.add(cacheKey);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [cacheKey, segments]);

  const fits = data ? data.summary.verdict === "fits" : initialFits;
  const visibleWords = !segments
    ? 0
    : alreadyRevealed
      ? segments.total
      : streamState.key === cacheKey
        ? streamState.count
        : 0;
  const isStreaming = Boolean(segments && !alreadyRevealed && visibleWords < segments.total);
  const animateTokens = !alreadyRevealed;

  const {
    headlineCount,
    summaryCount,
    highlightCounts,
    watchOutCount,
    headlineActive,
    summaryActive,
    activeHighlightIdx,
    watchOutActive,
  } = computeSlices(segments, visibleWords, isStreaming);

  return (
    <div className={`rounded-2xl border border-line bg-floor/75 p-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${
            fits ? "bg-key text-ink" : "bg-alert/15 text-alert"
          }`}
        >
          {fits ? tr("Why it fits") : tr("Why it doesn't fit")}
        </span>
      </div>

      {!data && !error && (
        <div role="status" aria-label={tr("Summarizing fit…")} className="mt-4 space-y-3.5">
          <div className="ai-skeleton h-5 w-4/5 rounded-md" />
          <div className="space-y-2">
            <div className="ai-skeleton h-3.5 w-full rounded-full" />
            <div className="ai-skeleton h-3.5 w-11/12 rounded-full" />
            <div className="ai-skeleton h-3.5 w-2/3 rounded-full" />
          </div>
          {showHighlights && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2.5">
                <div className="ai-skeleton size-2 shrink-0 rounded-full" />
                <div className="ai-skeleton h-3 w-5/6 rounded-full" />
              </div>
              <div className="flex items-center gap-2.5">
                <div className="ai-skeleton size-2 shrink-0 rounded-full" />
                <div className="ai-skeleton h-3 w-4/5 rounded-full" />
              </div>
              <div className="flex items-center gap-2.5">
                <div className="ai-skeleton size-2 shrink-0 rounded-full" />
                <div className="ai-skeleton h-3 w-3/4 rounded-full" />
              </div>
            </div>
          )}
          <div className="ai-skeleton h-11 w-full rounded-xl" />
          <span className="sr-only">{tr("Summarizing fit…")}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-3 space-y-2">
          <p className="text-sm font-semibold text-alert">{say(error)}</p>
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className={`${button.quiet} min-h-9 bg-wall px-3 text-xs`}
          >
            {tr("Try again")}
          </button>
        </div>
      )}

      {data && segments && (
        <div className="mt-3.5 space-y-3">
          <h3 className="text-lg font-bold leading-snug">
            <StreamedWords
              words={segments.headline}
              visibleCount={headlineCount}
              animate={animateTokens}
              showCursor={headlineActive}
            />
          </h3>

          {(summaryCount > 0 || summaryActive) && (
            <p className="text-sm leading-relaxed text-ink/90">
              <StreamedWords
                words={segments.summary}
                visibleCount={summaryCount}
                animate={animateTokens}
                showCursor={summaryActive}
              />
            </p>
          )}

          {showHighlights && highlightCounts.some((n) => n > 0) && (
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-snug marker:text-soft">
              {segments.highlights.map((words, idx) =>
                highlightCounts[idx] > 0 || activeHighlightIdx === idx ? (
                  <li key={idx}>
                    <StreamedWords
                      words={words}
                      visibleCount={highlightCounts[idx]}
                      animate={animateTokens}
                      showCursor={activeHighlightIdx === idx}
                    />
                  </li>
                ) : null,
              )}
            </ul>
          )}

          {segments.watchOut.length > 0 && (watchOutCount > 0 || watchOutActive) && (
            <p className="ai-token rounded-xl bg-wall px-3.5 py-2.5 text-xs leading-relaxed text-soft">
              <strong className="text-ink">{tr("Keep in mind")}:</strong>{" "}
              <StreamedWords
                words={segments.watchOut}
                visibleCount={watchOutCount}
                animate={animateTokens}
                showCursor={watchOutActive}
              />
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function FitSummarySheet({
  brief,
  creator,
  initialMatch,
  onClose,
}: {
  brief: Brief;
  creator: Creator;
  initialMatch?: Match;
  onClose: () => void;
}) {
  const { paperOf } = useLooks();
  const { tr, say } = usePhrases();
  const { lang } = useStore();
  const copy = t(lang).sheet;
  const partLabels = t(lang).home.parts;

  const match = useMemo(() => {
    if (initialMatch) return initialMatch;
    const scored = matchCreators(brief, [creator]);
    return scored.lineup[0] ?? scored.cut[0];
  }, [brief, creator, initialMatch]);

  const fits = match.fit >= CUT_LINE;
  const meta = getArtistMeta(creator);
  const rated = Boolean(getCreator(creator.id));

  // Close on Escape and lock background scroll while drawer is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const drawer = (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-ink/55 backdrop-blur-[4px] md:items-stretch"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fit-sheet-name"
        className="flex max-h-[92dvh] w-full flex-col overflow-y-auto overscroll-contain rounded-t-[20px] bg-wall text-ink shadow-2xl md:h-dvh md:max-h-dvh md:w-[490px] md:rounded-none md:border-l md:border-line"
        style={{ animation: "sheet-in 280ms cubic-bezier(0.22, 1, 0.36, 1) both" }}
      >
        <div
          className="relative h-48 shrink-0 overflow-hidden md:h-56"
          style={{ background: fits ? paperOf(creator.id) : "#d9d3d9" }}
        >
          <Figure
            id={creator.id}
            className={`absolute inset-x-0 bottom-0 h-[96%] w-full ${fits ? "" : "grayscale"}`}
          />
          <button
            type="button"
            data-no-bounce="true"
            onClick={onClose}
            aria-label={copy.close}
            className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-wall shadow-sm transition-colors hover:bg-floor"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 px-5 pt-6 pb-8 md:px-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              {rated && (
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {meta.verified && <VerifiedBadge label={tr("Verified")} />}
                  <StarRating rating={meta.rating} count={meta.reviewCount} />
                </div>
              )}
              <h2 id="fit-sheet-name" className="display text-4xl md:text-5xl">
                {creator.name}
              </h2>
              <p className="mt-2 text-sm text-soft">
                {say(creator.city)} · {creator.handle} · {formatFollowers(creator.followers)} · {euro(creator.fee)}
              </p>
            </div>
            <p className="text-right">
              <span className="display block text-5xl md:text-6xl tabular-nums">{match.fit}</span>
              <span className="mt-1 block text-xs whitespace-nowrap text-soft">{copy.fitOutOf100}</span>
            </p>
          </div>

          <AiFitCard brief={brief} creatorId={creator.id} initialFits={fits} className="mt-6" />

          {/* Compact Score Breakdown */}
          <h3 className="mt-7 text-base font-bold">{copy.scoreBreakdown}</h3>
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
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(drawer, document.body);
}
