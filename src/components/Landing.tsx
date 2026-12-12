"use client";

// The home page is the product, running. Pick a launch and the cast re-sizes: first by followers,
// the way most brands choose, then by fit. Every score is worked out live by lib/scoring.ts.
// Below: why the selected person scored what they did, the creator's side, and the concerts.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getCreator } from "@/data/creators";
import { EVENTS } from "@/data/events";
import { LAUNCHES, castFor, sizeByFit, sizeByFollowers, type Launch } from "@/data/launches";
import { euro, formatFollowers } from "@/lib/format";
import { t } from "@/lib/i18n";
import { useLooks } from "@/lib/looks";
import { usePhrases } from "@/lib/phrases";
import { CUT_LINE } from "@/lib/scoring";
import { offerFee, pitchFor } from "@/lib/templates";
import type { Brief } from "@/lib/types";
import { LanguageSelect } from "./LanguageSelect";
import { Lineup } from "./Lineup";
import { Figure } from "./Portrait";
import { Poster } from "./Poster";
import { ScoreBar } from "./ScoreBar";
import { CheckIcon, Switch, Wordmark, button, chip, textLink, wrap } from "./ui";

type View = "followers" | "fit";

export function Landing() {
  const { lang, tr, say } = usePhrases();
  const copy = t(lang);
  const [launch, setLaunch] = useState<Launch>(LAUNCHES[0]);
  // The paper that was hanging before, so the new one can roll down over it.
  const [oldPaper, setOldPaper] = useState<string>(LAUNCHES[0].paper);
  const [view, setView] = useState<View>("followers");
  const [touched, setTouched] = useState(false);
  const { people, best } = useMemo(() => castFor(launch), [launch]);
  const [selected, setSelected] = useState(best);
  const person = people.find((m) => m.creator.id === selected) ?? people[2];
  const first = person.creator.name.split(" ")[0];

  // The one thing that moves by itself: the stage opens on followers, then turns to fit.
  useEffect(() => {
    if (touched) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setView("fit"), still ? 0 : 1900);
    return () => clearTimeout(timer);
  }, [touched]);

  function choose(next: Launch) {
    if (next.id === launch.id) return;
    setTouched(true);
    setOldPaper(launch.paper);
    setLaunch(next);
    setSelected(castFor(next).best);
    setView("fit");
  }

  return (
    <div className="overflow-x-clip">
      <header className="relative z-40 bg-wall">
        <div className={`${wrap} flex h-16 items-center justify-between gap-3`}>
          <Wordmark />
          <div className="flex items-center gap-3 sm:gap-6">
            <LanguageSelect />
            <Link href="/login" className={`${textLink} inline-flex min-h-11 items-center whitespace-nowrap`}>
              {copy.nav.logIn}
            </Link>
            <Link href="/signup" className={`${button.primary} ${button.small} max-sm:hidden`}>
              {tr("Create an account")}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* The stage */}
        <section aria-labelledby="stage" className="relative" style={{ background: oldPaper }}>
          <div key={launch.id} className="roll-down absolute inset-0" style={{ background: launch.paper }} />
          <div className="relative">
            <div className={`${wrap} pt-8 md:pt-10`}>
              <h1 id="stage" className="display t1 max-w-[21ch]">
                {tr(launch.question)}
              </h1>
              <div className="mt-5 flex flex-col gap-x-10 gap-y-5 md:mt-6 lg:flex-row lg:items-center">
                <p className="max-w-[50ch] text-lg leading-relaxed">
                  {tr("CreatorMatch casts creators by how well they fit your launch, not by how many people follow them.")}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href="/signup?role=business" className={button.primary}>
                    {tr("Cast my launch")}
                  </Link>
                  <Link href="/signup?role=creator" className={button.quiet}>
                    {tr("I'm a creator")}
                  </Link>
                </div>
              </div>
            </div>

            <div className={`${wrap} mt-6 flex flex-col gap-x-8 gap-y-4 lg:flex-row lg:items-center lg:justify-between`}>
              <div role="group" aria-label={tr("Try another launch")} className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
                {LAUNCHES.map((l) => (
                  <button key={l.id} type="button" aria-pressed={l.id === launch.id} onClick={() => choose(l)} className={chip}>
                    {tr(l.label)}
                  </button>
                ))}
              </div>
              <Switch
                label={tr("What size means")}
                value={view}
                onChange={(v) => {
                  setTouched(true);
                  setView(v);
                }}
                options={[
                  ["followers", tr("Size by followers")],
                  ["fit", tr("Size by fit")],
                ]}
                className="max-lg:w-full max-lg:max-w-md"
              />
            </div>

            <div className="mx-auto mt-2 max-w-[1320px] md:px-10">
              <Lineup
                label={view === "fit" ? tr("Creators, sized by how well they fit") : tr("Creators, sized by followers")}
                selected={person.creator.id}
                onSelect={setSelected}
                people={people.map((m, i) => ({
                  id: m.creator.id,
                  name: m.creator.name,
                  size: view === "fit" ? sizeByFit(m.fit) : sizeByFollowers(m.creator.followers),
                  value: view === "fit" ? String(m.fit) : formatFollowers(m.creator.followers),
                  say:
                    view === "fit"
                      ? `${copy.casting.fitSr}${m.fit}. ${say(m.headline)}`
                      : `${formatFollowers(m.creator.followers)} ${copy.home.followers}`,
                  good: view === "fit" && m.fit >= CUT_LINE,
                  wideOnly: i > 4,
                }))}
              />
            </div>
          </div>
        </section>

        {/* Why this person, this number */}
        <section aria-labelledby="why" className={`${wrap} grid gap-x-14 gap-y-8 py-12 md:py-16 lg:grid-cols-[1fr_1.7fr]`} aria-live="polite">
          <div>
            <h2 id="why" className="display t2">
              {tr("{name} fits {score} out of 100", { name: first, score: person.fit })}
            </h2>
            <p className="mt-3 text-lg leading-relaxed">
              {say(person.creator.niche)}, {formatFollowers(person.creator.followers)} {copy.home.followers}. {say(person.headline)}.
            </p>
          </div>
          <div>
            <ScoreBar parts={person.parts} />
            <p className="mt-6 max-w-[64ch] text-soft">{copy.home.scoreBody}</p>
          </div>
        </section>

        <OfferDemo />

        {/* Concerts */}
        <section aria-labelledby="concerts" className={`${wrap} py-16 md:py-24`}>
          <div className="grid gap-x-14 gap-y-4 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <h2 id="concerts" className="display t2 max-w-[18ch]">
              {tr("There's an empty spot on these posters")}
            </h2>
            <p className="max-w-[56ch] text-lg leading-relaxed text-soft">
              {tr("Headliners keep an opening slot for someone new. Creators pitch the scout, brands can pay the fee, and fans with a ticket vote.")}
            </p>
          </div>
          <ul className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {EVENTS.slice(0, 3).map((ev, i) => (
              <li key={ev.id} className={i === 2 ? "sm:max-lg:hidden" : ""}>
                <Poster event={ev} href="/events" />
              </li>
            ))}
          </ul>
          <Link href="/events" className={`${button.quiet} mt-9`}>
            {tr("See all concerts")}
          </Link>
        </section>
      </main>

      <footer className="bg-ink text-white">
        <div className={`${wrap} flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between`}>
          <Wordmark />
          <p className="max-w-[60ch] text-white/80">{copy.home.footer}</p>
          <nav aria-label={copy.nav.mainLabel} className="flex gap-6">
            <Link href="/login" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              {copy.nav.logIn}
            </Link>
            <Link href="/signup" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              {tr("Create an account")}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

/** The other side of the casting: a real-looking offer you can answer. Nothing is sent. */
function OfferDemo() {
  const { paperOf } = useLooks();
  const { lang, tr, say } = usePhrases();
  const copy = t(lang).offer;
  const [answer, setAnswer] = useState<"accepted" | "suggested" | "declined" | null>(null);
  const bianca = getCreator("bianca-neagu")!;
  const brief = LAUNCHES[0].brief as unknown as Brief;
  const replies = {
    accepted: [copy.acceptedTitle, copy.acceptedText("Halcyon")],
    suggested: [copy.suggestedTitle, copy.suggestedText("Halcyon", copy.changePlaceholder)],
    declined: [copy.declinedTitle, copy.declinedText("Halcyon")],
  } as const;

  return (
    <section aria-labelledby="creators-side" style={{ background: paperOf(bianca.id) }}>
      <div className={`${wrap} grid items-end gap-x-12 pt-12 md:pt-16 lg:grid-cols-[1fr_0.9fr_1.1fr]`}>
        <div className="lg:self-center lg:pb-14">
          <h2 id="creators-side" className="display t2">
            {tr("Creators get a real say")}
          </h2>
          <p className="mt-4 max-w-[44ch] text-lg leading-relaxed">
            {tr("Offers show the fee first, next to what you usually charge. Say yes, ask for a change or turn it down. Try it as Bianca.")}
          </p>
        </div>
        <Figure id={bianca.id} className="mx-auto mt-6 block w-full max-w-[19rem] max-lg:order-3 lg:mt-0 lg:max-w-none" />
        <div className="mt-8 bg-wall p-6 max-lg:relative lg:mt-0 lg:mb-14 md:p-8">
          <p className="text-lg">
            <strong>Halcyon</strong>
            {copy.wantsYou("", "Drift").rest}
          </p>
          <p className="display mt-3 text-6xl">{euro(offerFee(brief, bianca))}</p>
          <p className="mt-2 font-semibold">{copy.usualFull}</p>
          <p className="mt-4 leading-relaxed text-soft">{say(pitchFor(brief, bianca))}</p>
          <div className="mt-6 min-h-[8.5rem]" aria-live="polite">
            {answer ? (
              <div className={`p-4 ${answer === "accepted" ? "bg-key" : "bg-floor"}`}>
                <p className="display t3 flex items-center gap-2">
                  {answer === "accepted" && <CheckIcon />}
                  {replies[answer][0]}
                </p>
                <p className="mt-1.5 leading-snug">{replies[answer][1]}</p>
                <button type="button" className={`${textLink} mt-1 min-h-11`} onClick={() => setAnswer(null)}>
                  {copy.changeAnswer}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-[1.6fr_1fr] gap-3">
                <button type="button" className={`${button.yes} col-span-2`} onClick={() => setAnswer("accepted")}>
                  {copy.acceptOffer}
                </button>
                <button type="button" className={`${button.quiet} !px-3`} onClick={() => setAnswer("suggested")}>
                  {copy.suggestChange}
                </button>
                <button type="button" className={`${button.quiet} !px-3`} onClick={() => setAnswer("declined")}>
                  {copy.decline}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
