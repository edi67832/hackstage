"use client";

// The brief form. The brand writes in its own words, then checks what we understood
// and moves on to the casting. Posting the brief for every creator to see is optional.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { euro } from "@/lib/format";
import { DEMO_BRIEF, INTEREST_LABEL, VIBE_LABEL, countryLabel, t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { useSession } from "@/lib/session";
import { CLEAR_RESULTS, post, useStore } from "@/lib/store";
import type { Brief } from "@/lib/types";
import { INTERESTS, PLATFORMS, PLATFORM_LABEL, VIBES } from "@/lib/vocab";
import { CheckIcon, CloseIcon, button, textLink } from "./ui";

const field = "min-h-11 rounded-lg border-[1.5px] border-ink/35 bg-wall px-3 text-base font-semibold hover:border-ink";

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
    <form onSubmit={read}>
      <h1 className="display t1">
        <label htmlFor="brief">{copy.heading}</label>
      </h1>
      <p id="brief-help" className="mt-4 text-lg text-soft">
        {copy.help}
      </p>
      <textarea
        id="brief"
        value={draft}
        onChange={(e) => {
          setText(e.target.value);
          setError("");
        }}
        rows={7}
        aria-describedby="brief-help"
        aria-invalid={Boolean(error)}
        placeholder={copy.placeholder}
        className="field mt-6 resize-none !p-4 !text-lg !leading-relaxed"
      />
      {error && (
        <p role="alert" className="mt-3 font-semibold text-alert">
          {say(error)}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className={`${button.primary} max-md:w-full`} disabled={reading}>
          {reading ? copy.reading : copy.submit}
        </button>
        <button
          type="button"
          className={`${textLink} min-h-11 max-md:mx-auto`}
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
  const router = useRouter();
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
    <section aria-labelledby="sheet-title">
      <h1 id="sheet-title" className="display t1">
        {say(brief.product)} {copy.by} {say(brief.brand)}
      </h1>
      <p className="mt-4 text-lg text-soft">{copy.understood}</p>

      <dl className="mt-6 divide-y divide-line border-y-[1.5px] border-ink">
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
              className={`${field} w-28`}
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
              className={`${field} w-[4.5rem]`}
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
              className={`${field} w-[4.5rem]`}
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

      <p className="mt-4 text-soft" aria-live="polite">
        {problem ? (
          <span className="font-semibold text-alert">{problem}</span>
        ) : (
          copy.perCreator(euro(Math.round(brief.budget / brief.creatorsWanted)))
        )}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button className={`${button.primary} max-md:w-full`} disabled={Boolean(problem)} onClick={() => router.push("/casting")}>
          {copy.seeCasting}
        </button>
        <button className={`${textLink} min-h-11 max-md:mx-auto`} onClick={onRewrite}>
          {copy.rewrite}
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-6">
        <p className="max-w-[40ch] text-soft">{tr("You can also post this brief, so any verified creator can reply to it.")}</p>
        <button className={`${button.quiet} ${button.small}`} disabled={Boolean(problem) || published} onClick={handlePublish}>
          {published && <CheckIcon />}
          {published ? tr("Posted to all creators") : tr("Post to all creators")}
        </button>
      </div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-center gap-3 py-3 md:grid-cols-[7.5rem_1fr]">
      <dt className="font-semibold">{label}</dt>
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
    <div className="flex flex-wrap items-center gap-2">
      {on.length === 0 && <span className="mr-1 font-semibold">{empty}</span>}
      {on.map((item) => (
        <button
          key={item}
          onClick={() => onChange(on.filter((x) => x !== item))}
          aria-label={removeAria(label(item))}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink py-1 pr-2.5 pl-3.5 font-semibold text-white hover:bg-ink-up"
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
          className="min-h-10 w-28 rounded-full border-[1.5px] border-ink/35 bg-wall px-3 text-base font-semibold hover:border-ink"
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
