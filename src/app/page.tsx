// Home, open to everyone: live events & tickets (iabilet-style),
// with a clear path into each kind of account.
import { EventsCatalog } from "@/components/EventsCatalog";
import { GroupShot } from "@/components/GroupShot";
import { HomeActions } from "@/components/HomeActions";
import { Shell } from "@/components/Shell";
import { wrap } from "@/components/ui";
import { PAPERS } from "@/data/looks";

const CAST = ["david-radu", "bianca-neagu", "vlad-munteanu", "ilinca-dobre", "lucas-florea", "daria-popescu", "rares-costache"];
const CAST_PHONE = ["david-radu", "bianca-neagu", "vlad-munteanu", "daria-popescu"];

export default function Home() {
  return (
    <Shell current="events" role="public">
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
            <HomeActions />
            <GroupShot ids={CAST_PHONE} className="-mx-5 -mb-8 pt-6 md:hidden" />
          </div>

          {/* What each kind of account is for */}
          <div className="mb-8 rounded-2xl bg-wall p-5 shadow-xs md:p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-soft">One stage, three ways in</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="rounded-xl bg-floor p-3.5">
                <dt className="font-bold">Fans: no account needed</dt>
                <dd className="mt-1 text-soft">
                  Browse concerts, buy tickets, and check artist ratings, reviews and stage setups.
                </dd>
              </div>
              <div className="rounded-xl border border-ink/15 p-3.5">
                <dt className="font-bold">Artists and creators</dt>
                <dd className="mt-1 text-soft">
                  Get paid offers from brands. Verify your sound to unlock the Studio and pitch scouts for opening slots.
                </dd>
              </div>
              <div className="rounded-xl border border-ink/15 p-3.5">
                <dt className="font-bold">Businesses</dt>
                <dd className="mt-1 text-soft">
                  Describe a launch, cast creators who fit it, and send them offers.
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
