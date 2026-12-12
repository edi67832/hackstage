"use client";

// The brief form. The brand writes in its own words, then checks what we understood.
import { useState } from "react";
import { euro } from "@/lib/format";
import { DEMO_BRIEF, INTEREST_LABEL, VIBE_LABEL, countryLabel, t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { useSession } from "@/lib/session";
import { CLEAR_RESULTS, post, useStore } from "@/lib/store";
import type { Brief } from "@/lib/types";
import { INTERESTS, PLATFORMS, PLATFORM_LABEL, VIBES } from "@/lib/vocab";
import { CloseIcon, button, textLink } from "./ui";

const field = "rounded-md border-[1.5px] border-ink/25 bg-wall px-2.5 py-1.5 font-semibold hover:border-ink";

export function BriefDesk() {
  const { say } = usePhrases();
  const store = useStore();
  const { brief, lang } = store;
  const copy = t(lang).brief;
  const [text, setText] = useState<string | null>(null);
  const [rewriting, setRewriting] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  const draft = text ?? store.briefText;

  async function read(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (draft.trim().length < 10) {
      setError(copy.shortError);
      return;
    }
    setReading(true);
    try {
      const { brief } = await post<{ brief: Brief }>("/api/brief", { text: draft, lang });
      store.update({ ...CLEAR_RESULTS, briefText: draft, brief });
      setRewriting(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.readError);
    } finally {
      setReading(false);
    }
  }

  if (brief && !rewriting) return <CallSheet brief={brief} onRewrite={() => setRewriting(true)} />;

  return (
    <form onSubmit={read} className="rounded-2xl border border-ink/15 bg-wall p-5 shadow-2xl shadow-ink/15 md:p-7">
      <label htmlFor="brief" className="display block text-[2rem] leading-none md:text-4xl">
        {copy.heading}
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
        placeholder={copy.placeholder}
        className="mt-4 block w-full resize-none rounded-md border-[1.5px] border-ink/25 bg-wall p-3.5 text-base leading-relaxed placeholder:text-soft/80 hover:border-ink focus:border-ink focus:outline-none"
      />
      <p id="brief-help" className="mt-2 text-sm text-soft">
        {copy.help}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-alert">
          {say(error)}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className={`${button.primary} max-md:w-full`} disabled={reading}>
          {reading ? copy.reading : copy.submit}
        </button>
        <button
          type="button"
          className={`${textLink} min-h-11 text-sm max-md:mx-auto`}
          onClick={() => {
            setText(DEMO_BRIEF[lang]);
            setError("");
          }}
        >
          {copy.example}
        </button>
      </div>
    </form>
  );
}

/** What we understood, ready to correct and publish as a public announcement. */
function CallSheet({ brief, onRewrite }: { brief: Brief; onRewrite: () => void }) {
  const { tr, say } = usePhrases();
  const store = useStore();
  const { user } = useSession();
  const { lang } = store;
  const copy = t(lang).brief;
  const [published, setPublished] = useState(false);
  const edit = (patch: Partial<Brief>) => {
    setPublished(false);
    store.update({ ...CLEAR_RESULTS, brief: { ...brief, ...patch } });
  };

  function handlePublish() {
    store.publishAnnouncement(brief, store.briefText || brief.summary, user?.username ?? brief.brand);
    setPublished(true);
    requestAnimationFrame(() => {
      document.getElementById("public-announcements")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  const [from, to] = brief.audienceAge;
  const problem = brief.budget < 100 ? copy.minBudgetError : from >= to ? copy.ageOrderError : "";

  return (
    <section aria-labelledby="sheet-title" className="rounded-2xl border border-ink/15 bg-wall p-5 shadow-2xl shadow-ink/15 md:p-7">
      <h2 id="sheet-title" className="display text-4xl">
        {say(brief.product)} {copy.by} {say(brief.brand)}
      </h2>
      <p className="mt-3 text-soft">{copy.understood}</p>

      <dl className="mt-4 divide-y divide-line border-y border-line">
        <Row label={copy.budget}>
          <span className="flex flex-wrap items-center gap-2">
            €
            <input
              type="number"
              inputMode="numeric"
              min={100}
              step={100}
              aria-label={copy.budgetAria}
              value={brief.budget || ""}
              onChange={(e) => edit({ budget: Number(e.target.value) || 0 })}
              className={`${field} w-[5.2rem]`}
            />
            <span className="sr-only">{copy.forSr}</span>
            <select
              aria-label={copy.creatorsAria}
              value={brief.creatorsWanted}
              onChange={(e) => edit({ creatorsWanted: Number(e.target.value) })}
              className={field}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? copy.creatorOne : copy.creatorMany}
                </option>
              ))}
            </select>
          </span>
        </Row>
        <Row label={copy.fansAged}>
          <span className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={13}
              max={99}
              aria-label={copy.youngestAria}
              value={from || ""}
              onChange={(e) => edit({ audienceAge: [Number(e.target.value) || 0, to] })}
              className={`${field} w-16`}
            />
            {copy.to}
            <input
              type="number"
              inputMode="numeric"
              min={13}
              max={99}
              aria-label={copy.oldestAria}
              value={to || ""}
              onChange={(e) => edit({ audienceAge: [from, Number(e.target.value) || 0] })}
              className={`${field} w-16`}
            />
            {brief.country && <span className="whitespace-nowrap">{copy.inCountry(countryLabel(brief.country, lang))}</span>}
          </span>
        </Row>
        <Row label={copy.into}>
          <Tags
            all={INTERESTS}
            on={brief.interests}
            name={copy.interestName}
            empty={copy.anything}
            addLabel={copy.add}
            addAria={copy.addAria}
            removeAria={copy.removeAria}
            label={(i) => INTEREST_LABEL[lang][i]}
            onChange={(interests) => edit({ interests })}
          />
        </Row>
        <Row label={copy.postingOn}>
          <Tags
            all={PLATFORMS}
            on={brief.platforms}
            name={copy.platformName}
            empty={copy.anywhere}
            addLabel={copy.add}
            addAria={copy.addAria}
            removeAria={copy.removeAria}
            label={(p) => PLATFORM_LABEL[p]}
            onChange={(platforms) => edit({ platforms })}
          />
        </Row>
        <Row label={copy.feels}>
          <Tags
            all={VIBES}
            on={brief.vibe}
            name={copy.styleName}
            empty={copy.anyStyle}
            addLabel={copy.add}
            addAria={copy.addAria}
            removeAria={copy.removeAria}
            label={(v) => VIBE_LABEL[lang][v]}
            onChange={(vibe) => edit({ vibe })}
          />
        </Row>
      </dl>

      <p className="mt-3 text-sm text-soft" aria-live="polite">
        {problem ? (
          <span className="font-semibold text-alert">{problem}</span>
        ) : (
          copy.perCreator(euro(Math.round(brief.budget / brief.creatorsWanted)))
        )}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className={`${button.primary} max-md:w-full`} disabled={Boolean(problem)} onClick={handlePublish}>
          {published ? tr("Published publicly ✓") : tr("Publish public announcement")}
        </button>
        <button className={`${textLink} min-h-11 text-sm max-md:mx-auto`} onClick={onRewrite}>
          {copy.rewrite}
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
  addLabel = "Add",
  addAria,
  removeAria,
  label = (x) => x,
}: {
  all: readonly T[];
  on: T[];
  name: string;
  onChange: (next: T[]) => void;
  empty?: string;
  addLabel?: string;
  addAria: (name: string) => string;
  removeAria: (item: string) => string;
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
          aria-label={removeAria(label(item))}
          className="inline-flex min-h-8 items-center gap-1 rounded-full bg-ink py-1 pr-2 pl-3 text-sm font-semibold text-white hover:bg-[#52203f]"
        >
          {label(item)}
          <CloseIcon className="size-3.5 opacity-70" />
        </button>
      ))}
      {rest.length > 0 && (
        <select
          aria-label={addAria(name)}
          value=""
          onChange={(e) => onChange([...on, e.target.value as T])}
          className="min-h-8 w-[5.5rem] rounded-full border-[1.5px] border-ink/25 bg-wall px-2.5 text-base font-semibold md:text-sm hover:border-ink"
        >
          <option value="">{addLabel}</option>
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
