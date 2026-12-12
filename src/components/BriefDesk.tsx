"use client";

// The brief form. The brand writes in its own words, then checks what we understood.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { euro } from "@/lib/format";
import { DEMO_BRIEF_TEXT } from "@/lib/parse-local";
import { CLEAR_RESULTS, post, useStore } from "@/lib/store";
import type { Brief } from "@/lib/types";
import { INTERESTS, PLATFORMS, PLATFORM_LABEL, VIBES } from "@/lib/vocab";
import { CloseIcon, button, textLink } from "./ui";

const field = "rounded-md border-[1.5px] border-ink/25 bg-wall px-2.5 py-1.5 font-semibold hover:border-ink";

export function BriefDesk() {
  const store = useStore();
  const { brief } = store;
  const [text, setText] = useState<string | null>(null);
  const [rewriting, setRewriting] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  const draft = text ?? store.briefText;

  async function read(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (draft.trim().length < 10) {
      setError("Write a sentence or two about your launch first.");
      return;
    }
    setReading(true);
    try {
      const { brief } = await post<{ brief: Brief }>("/api/brief", { text: draft });
      store.update({ ...CLEAR_RESULTS, briefText: draft, brief });
      setRewriting(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't read that. Try again.");
    } finally {
      setReading(false);
    }
  }

  if (brief && !rewriting) return <CallSheet brief={brief} onRewrite={() => setRewriting(true)} />;

  return (
    <form onSubmit={read} className="rounded-xl bg-wall p-5 md:p-7">
      <label htmlFor="brief" className="display block text-[2rem] leading-none md:text-4xl">
        What are you launching?
      </label>
      <textarea
        id="brief"
        value={draft}
        onChange={(e) => {
          setText(e.target.value);
          setError("");
        }}
        rows={5}
        aria-describedby="brief-help"
        placeholder="We're launching a festival water bottle. €3,000, fans aged 18 to 25 who love dance music, mostly TikTok."
        className="mt-4 block w-full resize-none rounded-md border-[1.5px] border-ink/25 bg-wall p-3.5 text-base leading-relaxed placeholder:text-soft/80 hover:border-ink focus:border-ink focus:outline-none"
      />
      <p id="brief-help" className="mt-2 text-sm text-soft">
        Say what it is, who it&apos;s for and your budget.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-alert">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className={`${button.primary} max-md:w-full`} disabled={reading}>
          {reading ? "Reading your brief…" : "Read my brief"}
        </button>
        <button
          type="button"
          className={`${textLink} min-h-11 text-sm max-md:mx-auto`}
          onClick={() => {
            setText(DEMO_BRIEF_TEXT);
            setError("");
          }}
        >
          Fill in an example
        </button>
      </div>
    </form>
  );
}

/** What we understood, ready to correct. Any change clears old results. */
function CallSheet({ brief, onRewrite }: { brief: Brief; onRewrite: () => void }) {
  const store = useStore();
  const router = useRouter();
  const edit = (patch: Partial<Brief>) => store.update({ ...CLEAR_RESULTS, brief: { ...brief, ...patch } });

  const [from, to] = brief.audienceAge;
  const problem =
    brief.budget < 100 ? "Set a budget of at least €100." : from >= to ? "The first age needs to be lower than the second." : "";

  return (
    <section aria-labelledby="sheet-title" className="rounded-xl bg-wall p-5 md:p-7">
      <h2 id="sheet-title" className="display text-4xl">
        {brief.product} by {brief.brand}
      </h2>
      <p className="mt-3 text-soft">Here&apos;s what we understood. Fix anything that&apos;s off.</p>

      <dl className="mt-4 divide-y divide-line border-y border-line">
        <Row label="Budget">
          <span className="flex flex-wrap items-center gap-2">
            €
            <input
              type="number"
              inputMode="numeric"
              min={100}
              step={100}
              aria-label="Budget in euros"
              value={brief.budget || ""}
              onChange={(e) => edit({ budget: Number(e.target.value) || 0 })}
              className={`${field} w-[5.2rem]`}
            />
            <span className="sr-only">for</span>
            <select
              aria-label="Number of creators"
              value={brief.creatorsWanted}
              onChange={(e) => edit({ creatorsWanted: Number(e.target.value) })}
              className={field}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "creator" : "creators"}
                </option>
              ))}
            </select>
          </span>
        </Row>
        <Row label="Fans aged">
          <span className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={13}
              max={99}
              aria-label="Youngest age"
              value={from || ""}
              onChange={(e) => edit({ audienceAge: [Number(e.target.value) || 0, to] })}
              className={`${field} w-16`}
            />
            to
            <input
              type="number"
              inputMode="numeric"
              min={13}
              max={99}
              aria-label="Oldest age"
              value={to || ""}
              onChange={(e) => edit({ audienceAge: [from, Number(e.target.value) || 0] })}
              className={`${field} w-16`}
            />
            {brief.country && <span className="whitespace-nowrap">in {brief.country}</span>}
          </span>
        </Row>
        <Row label="Into">
          <Tags all={INTERESTS} on={brief.interests} name="interest" onChange={(interests) => edit({ interests })} />
        </Row>
        <Row label="Posting on">
          <Tags
            all={PLATFORMS}
            on={brief.platforms}
            name="platform"
            empty="Anywhere"
            label={(p) => PLATFORM_LABEL[p]}
            onChange={(platforms) => edit({ platforms })}
          />
        </Row>
        <Row label="Feels">
          <Tags all={VIBES} on={brief.vibe} name="style" empty="Any style" onChange={(vibe) => edit({ vibe })} />
        </Row>
      </dl>

      <p className="mt-3 text-sm text-soft" aria-live="polite">
        {problem ? (
          <span className="font-semibold text-alert">{problem}</span>
        ) : (
          `That's about ${euro(Math.round(brief.budget / brief.creatorsWanted))} per creator.`
        )}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className={`${button.primary} max-md:w-full`} disabled={Boolean(problem)} onClick={() => router.push("/casting")}>
          See the casting
        </button>
        <button className={`${textLink} min-h-11 text-sm max-md:mx-auto`} onClick={onRewrite}>
          Rewrite the brief
        </button>
      </div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-center gap-3 py-2.5">
      <dt className="text-sm text-soft">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function Tags<T extends string>({
  all,
  on,
  name,
  onChange,
  empty = "Anything",
  label = (x) => x,
}: {
  all: readonly T[];
  on: T[];
  name: string;
  onChange: (next: T[]) => void;
  empty?: string;
  label?: (item: T) => string;
}) {
  const rest = all.filter((x) => !on.includes(x));
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {on.length === 0 && <span className="mr-1 font-semibold">{empty}</span>}
      {on.map((item) => (
        <button
          key={item}
          onClick={() => onChange(on.filter((x) => x !== item))}
          aria-label={`Remove ${label(item)}`}
          className="inline-flex min-h-8 items-center gap-1 rounded-full bg-ink py-1 pr-2 pl-3 text-sm font-semibold text-white hover:bg-[#52203f]"
        >
          {label(item)}
          <CloseIcon className="size-3.5 opacity-70" />
        </button>
      ))}
      {rest.length > 0 && (
        <select
          aria-label={`Add ${name}`}
          value=""
          onChange={(e) => onChange([...on, e.target.value as T])}
          className="min-h-8 w-[5rem] rounded-full border-[1.5px] border-ink/25 bg-wall px-2.5 text-base font-semibold md:text-sm hover:border-ink"
        >
          <option value="">Add</option>
          {rest.map((item) => (
            <option key={item} value={item}>
              {label(item)}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
