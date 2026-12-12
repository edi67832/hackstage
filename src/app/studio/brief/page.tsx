// The business side starts here: the studio set, with the brief form in front of it.
// Below, one real comparison that shows why fit beats follower count.
import { BriefDesk } from "@/components/BriefDesk";
import { GroupShot } from "@/components/GroupShot";
import { Figure, paperOf } from "@/components/Portrait";
import { Shell } from "@/components/Shell";
import { wrap } from "@/components/ui";
import { CREATORS } from "@/data/creators";
import { PAPERS } from "@/data/looks";
import { formatFollowers } from "@/lib/format";
import { DEMO_BRIEF_TEXT, parseBriefLocally } from "@/lib/parse-local";
import { WEIGHTS, matchCreators } from "@/lib/scoring";
import type { Match } from "@/lib/types";

const CAST = ["cosmin-barbu", "daria-popescu", "david-radu", "ilinca-dobre", "tudor-marin", "bianca-neagu", "paul-nistor"];
const CAST_PHONE = ["daria-popescu", "david-radu", "ilinca-dobre", "bianca-neagu"];

// Real scores for the example brief, so this section can never drift from the matcher.
const example = matchCreators(parseBriefLocally(DEMO_BRIEF_TEXT), CREATORS);
const famous = example.cut[0];
const fitting = [...example.lineup].sort((a, b) => a.creator.followers - b.creator.followers)[0];

const PARTS = [
  { key: "audience", name: "Audience", text: "Are their fans the age and crowd you want?" },
  { key: "content", name: "Content", text: "Do they already post about your world?" },
  { key: "engagement", name: "Reactions", text: "Do followers actually respond?" },
  { key: "budget", name: "Budget", text: "Can you pay them their usual fee?" },
  { key: "brand", name: "Style", text: "Do they feel like your brand?" },
] as const;

export default function BriefPage() {
  return (
    <Shell current="brief">
      <section style={{ ["--paper" as string]: PAPERS.blush }} className="relative overflow-hidden bg-blush">
        <div className="roll" />
        <div className={`${wrap} relative z-10 grid items-start gap-8 pt-9 md:pt-12 lg:grid-cols-[1.15fr_1fr] lg:gap-14`}>
          <div>
            <h1 className="display text-[clamp(3.9rem,8.6vw,8.2rem)]">Cast creators who fit your launch</h1>
            <p className="mt-6 max-w-[44ch] leading-relaxed md:mt-9 md:text-lg">
              Describe your launch in your own words. We match you with creators whose fans, style and fee fit, then turn
              your picks into a campaign.
            </p>
            {/* On phones the cast stands right behind the form, so people are the first thing you see. */}
            <GroupShot ids={CAST_PHONE} className="-mx-5 -mb-8 pt-4 md:hidden" />
          </div>
          <div className="relative z-10 max-md:pb-10">
            <BriefDesk />
          </div>
        </div>
        <GroupShot ids={CAST} className="mt-4 hidden md:flex lg:-mt-6" />
      </section>

      {famous && fitting && (
        <section className={`${wrap} py-16 md:py-28`} aria-labelledby="why">
          <h2 id="why" className="display max-w-[14ch] text-[clamp(3.2rem,6vw,5.5rem)]">
            Famous isn&apos;t the same as right
          </h2>
          <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-soft">
            Two creators, scored for the same festival earbuds. One has far more followers. The other has the fans who
            would buy them.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <Contender match={famous} />
            <Contender match={fitting} wins />
          </div>
        </section>
      )}

      <section className="bg-floor" aria-labelledby="score">
        <div className={`${wrap} grid gap-10 py-16 md:py-24 lg:grid-cols-[1fr_1.4fr]`}>
          <div>
            <h2 id="score" className="display text-[clamp(2.8rem,4.6vw,4.4rem)]">
              What goes into a fit score
            </h2>
            <p className="mt-5 max-w-[42ch] leading-relaxed text-soft">
              Every creator gets a score out of 100, worked out the same way each time. AI reads your brief and writes
              the words. It never changes a score.
            </p>
          </div>
          <dl>
            {PARTS.map((p) => (
              <div key={p.key} className="grid grid-cols-[4.2rem_1fr] items-baseline gap-x-4 border-b border-ink/15 py-4 first:border-t md:grid-cols-[6rem_9rem_1fr]">
                <dd className="font-display row-span-2 text-4xl leading-none font-extrabold tracking-tight md:row-span-1 md:text-5xl">
                  {Math.round(WEIGHTS[p.key] * 100)}%
                </dd>
                <dt className="text-lg font-bold">{p.name}</dt>
                <dd className="text-soft">{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <footer className={`${wrap} py-10 text-sm text-soft`}>
        The creators in this demo are fictional, and so are their numbers.
      </footer>
    </Shell>
  );
}

function Contender({ match, wins = false }: { match: Match; wins?: boolean }) {
  const c = match.creator;
  return (
    <article className="grid grid-cols-[42%_1fr] overflow-hidden rounded-xl bg-floor">
      <div className="relative flex items-end" style={{ background: wins ? paperOf(c.id) : "#d9d3d9" }}>
        <Figure id={c.id} className={`block w-full ${wins ? "" : "grayscale"}`} />
      </div>
      <div className="flex flex-col justify-between gap-6 p-5 md:p-7">
        <div>
          <h3 className="text-lg font-bold">{c.name}</h3>
          <p className="text-soft">{c.niche}</p>
        </div>
        <div>
          <p className="display text-[clamp(3.4rem,6.6vw,6rem)]">{match.fit}</p>
          <p className="mt-1 font-semibold">fit out of 100</p>
          <p className="mt-3 leading-snug text-soft">
            {formatFollowers(c.followers)} followers. {match.headline}.
          </p>
        </div>
      </div>
    </article>
  );
}
