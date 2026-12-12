"use client";

// Screen 1: the brand describes its launch in its own words,
// and the AI turns it into a brief it can adjust.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Screen, Wordmark, button, euro } from "@/components/ui";
import { DEMO_BRIEF_TEXT } from "@/lib/parse-local";
import { post, useStore } from "@/lib/store";
import type { Brief } from "@/lib/types";
import { PLATFORM_LABEL, type Interest, type Platform, type Vibe } from "@/lib/vocab";

export default function BriefScreen() {
  const store = useStore();
  const router = useRouter();
  const [text, setText] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  const draft = text ?? store.briefText;
  const brief = store.brief;

  async function read() {
    setError("");
    if (draft.trim().length < 10) {
      setError("Write a sentence or two about your launch first.");
      return;
    }
    setReading(true);
    try {
      const { brief } = await post<{ brief: Brief }>("/api/brief", { text: draft });
      store.update({ briefText: draft, brief, matches: null, picked: [], offers: {}, answers: {}, campaign: null });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that. Try again.");
    } finally {
      setReading(false);
    }
  }

  function edit(patch: Partial<Brief>) {
    if (!brief) return;
    store.update({ brief: { ...brief, ...patch }, matches: null, picked: [], campaign: null });
  }

  return (
    <Screen>
      <header className="flex items-center justify-between pt-6">
        <Wordmark />
        {brief && (
          <button
            className="text-sm text-haze underline-offset-4 hover:underline"
            onClick={() => {
              store.reset();
              setText("");
            }}
          >
            Start over
          </button>
        )}
      </header>

      <h1 className="font-display mt-10 text-[3.4rem] leading-[0.9] font-black uppercase">
        What are you launching?
      </h1>
      <p className="mt-4 max-w-[34ch] text-haze">
        Say it the way you&apos;d tell a friend: what it is, who it&apos;s for, and your budget.
      </p>

      <label htmlFor="brief" className="sr-only">
        Your brief
      </label>
      <textarea
        id="brief"
        value={draft}
        onChange={(e) => {
          setText(e.target.value);
          setError("");
        }}
        rows={6}
        placeholder="We're launching a festival water bottle. €3,000, fans aged 18 to 25 who love dance music, mostly TikTok."
        className="mt-6 w-full resize-none rounded-3xl bg-stage p-5 text-lg leading-snug text-paper placeholder:text-low focus:outline-2 focus:outline-sun"
      />
      <div className="mt-3 flex items-center justify-between gap-4">
        <button
          className="text-sm font-medium text-sun underline-offset-4 hover:underline"
          onClick={() => {
            setText(DEMO_BRIEF_TEXT);
            setError("");
          }}
        >
          Use the demo brief
        </button>
        {error && (
          <p role="alert" className="text-right text-sm text-pink">
            {error}
          </p>
        )}
      </div>

      {!brief && (
        <button className={`${button.primary} mt-8 w-full`} onClick={read} disabled={reading}>
          {reading ? "Reading your brief…" : "Read my brief"}
        </button>
      )}

      {brief && (
        <section aria-label="What we understood" className="mt-10">
          <p className="font-display text-3xl leading-none font-extrabold text-sun">
            {brief.brand} presents {brief.product}
          </p>
          <p className="mt-3 text-haze">{brief.summary}</p>

          <dl className="mt-6 divide-y divide-line border-y border-line">
            <Row label="Budget">
              <label className="flex items-center gap-1">
                <span className="sr-only">Budget in euros</span>€
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={brief.budget}
                  onChange={(e) => edit({ budget: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-24 bg-transparent font-semibold text-paper"
                />
              </label>
            </Row>
            <Row label="Fans aged">
              <span className="font-semibold">
                {brief.audienceAge[0]} to {brief.audienceAge[1]}
              </span>
            </Row>
            {brief.country && (
              <Row label="Where">
                <span className="font-semibold">{brief.country}</span>
              </Row>
            )}
            <Row label="Into">
              <Chips<Interest> items={brief.interests} onRemove={(i) => edit({ interests: brief.interests.filter((x) => x !== i) })} />
            </Row>
            {brief.platforms.length > 0 && (
              <Row label="Posting on">
                <Chips<Platform>
                  items={brief.platforms}
                  label={(p) => PLATFORM_LABEL[p]}
                  onRemove={(p) => edit({ platforms: brief.platforms.filter((x) => x !== p) })}
                />
              </Row>
            )}
            {brief.vibe.length > 0 && (
              <Row label="Feels">
                <Chips<Vibe> items={brief.vibe} onRemove={(v) => edit({ vibe: brief.vibe.filter((x) => x !== v) })} />
              </Row>
            )}
          </dl>
          <p className="mt-3 text-sm text-low">Tap a tag to drop it. Budget split across {brief.creatorsWanted} creators, about {euro(Math.round(brief.budget / brief.creatorsWanted))} each.</p>

          <div className="mt-8 flex flex-col gap-3">
            <button className={`${button.primary} w-full`} onClick={() => router.push("/lineup")}>
              Build my lineup
            </button>
            <button className={`${button.quiet} w-full`} onClick={read} disabled={reading}>
              {reading ? "Reading again…" : "Read my brief again"}
            </button>
          </div>
        </section>
      )}
    </Screen>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 py-3">
      <dt className="w-24 shrink-0 pt-1 text-sm text-haze">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

function Chips<T extends string>({
  items,
  onRemove,
  label = (x) => x,
}: {
  items: T[];
  onRemove: (item: T) => void;
  label?: (item: T) => string;
}) {
  if (!items.length) return <span className="text-low">Nothing picked</span>;
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item}>
          <button
            onClick={() => onRemove(item)}
            className="rounded-full bg-lilac px-3 py-1 text-sm font-semibold text-ink transition hover:bg-pink"
            aria-label={`Remove ${label(item)}`}
          >
            {label(item)}
          </button>
        </li>
      ))}
    </ul>
  );
}
