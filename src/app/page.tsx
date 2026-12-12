// Home (default Client view): live events & tickets (iabilet-style),
// with a clear path for emerging artists to get verified and unlock Artist Studio.
import Link from "next/link";
import { EventsCatalog } from "@/components/EventsCatalog";
import { GroupShot } from "@/components/GroupShot";
import { Shell } from "@/components/Shell";
import { button, wrap } from "@/components/ui";
import { PAPERS } from "@/data/looks";

const CAST = ["david-radu", "bianca-neagu", "vlad-munteanu", "ilinca-dobre", "lucas-florea", "daria-popescu", "rares-costache"];
const CAST_PHONE = ["david-radu", "bianca-neagu", "vlad-munteanu", "daria-popescu"];

export default function Home() {
  return (
    <Shell current="events">
      <section style={{ ["--paper" as string]: PAPERS.blush }} className="relative overflow-hidden bg-blush">
        <div className="roll" />
        <div className={`${wrap} relative z-10 grid items-end gap-8 pt-9 md:pt-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12`}>
          <div className="pb-2 md:pb-8">
            <p className="text-xs font-bold uppercase tracking-widest text-ink/75">
              Live concerts · Verified artists · Scouted opening acts
            </p>
            <h1 className="display mt-3 text-[clamp(3.6rem,8vw,7.4rem)]">
              Find the show. Discover who opens it.
            </h1>
            <p className="mt-5 max-w-[50ch] leading-relaxed md:mt-7 md:text-lg">
              Browse concerts, tickets, and verified artist ratings like a ticketing platform — and if you&apos;re an
              emerging artist, get verified so headliners&apos; scouts can book you for opening acts and collaborations.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/artists" className={button.ink}>
                Explore artists &amp; ratings
              </Link>
              <Link href="/verify" className={button.primary}>
                Get verified as an artist
              </Link>
            </div>
            <GroupShot ids={CAST_PHONE} className="-mx-5 -mb-8 pt-6 md:hidden" />
          </div>

          {/* Clear visual explanation of the two accounts */}
          <div className="mb-8 rounded-2xl bg-wall p-5 shadow-xs md:p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-soft">Two accounts, one stage</p>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="rounded-xl bg-floor p-3.5">
                <dt className="font-bold">1. Client account (default)</dt>
                <dd className="mt-1 text-soft">
                  Everyone starts here. Browse concerts with times, venues &amp; tickets, and inspect artist ratings,
                  reviews, and stage setups (solo, guitar, 4-piece band).
                </dd>
              </div>
              <div className="rounded-xl border border-ink/15 p-3.5">
                <dt className="font-bold">2. Verified Artist account (unlocks Studio)</dt>
                <dd className="mt-1 text-soft">
                  Prove your Spotify or local buzz to unlock the Business Studio: interview with headliners&apos; scouts
                  for opening act slots, run campaign briefs, and accept live offers.
                </dd>
              </div>
            </dl>
          </div>
        </div>
        <GroupShot ids={CAST} className="mt-2 hidden md:flex lg:-mt-4" />
      </section>

      <EventsCatalog />

      <footer className={`${wrap} border-t border-line py-8 text-sm text-soft`}>
        CreatorMatch demo — fictional artists, venues and numbers.
      </footer>
    </Shell>
  );
}
