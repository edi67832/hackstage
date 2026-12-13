"use client";

// Verified Creators directory: shows all verified creators with their
// specialization (guitar, solo, 4-piece crew, etc.), star ratings, and reviews.
import Link from "next/link";
import { useState, type ComponentProps } from "react";
import { ArtistProfileSheet } from "@/components/ArtistProfileSheet";
import { Figure } from "@/components/Portrait";
import { Shell } from "@/components/Shell";
import { StarRating, VerifiedBadge, button, wrap } from "@/components/ui";
import { getArtistMeta } from "@/data/artists-meta";
import { CREATORS } from "@/data/creators";
import { formatFollowers } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import { useStore } from "@/lib/store";
import type { Creator } from "@/lib/types";
import { useLooks } from "@/lib/looks";
import { useTilt } from "@/lib/use-tilt";

export default function CreatorsPage() {
  const { paperOf } = useLooks();
  const { tr, say } = usePhrases();
  const { verifiedProfile } = useStore();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Creator | null>(null);

  const q = query.trim().toLowerCase();
  const list = CREATORS.filter((c) => {
    if (!q) return true;
    const meta = getArtistMeta(c);
    // Matches what's on screen as well as the original English.
    return [c.name, c.city, c.niche, meta.specialization, meta.setup].some(
      (text) => text.toLowerCase().includes(q) || say(text).toLowerCase().includes(q),
    );
  });

  return (
    <Shell current="artists" role="any">
      <div className={`${wrap} py-10 md:py-14`}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="display text-[clamp(3rem,6.5vw,5.4rem)]">{tr("Verified creators")}</h1>
            <p className="mt-3 max-w-[54ch] text-soft">
              {tr("Check ratings, fan & partner reviews, and exact specialization (solo, guitar, DJ rig, 4-piece crew) before booking a collaboration.")}
            </p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr("Search guitar, 4-piece, Bucharest, DJ...")}
            aria-label={tr("Search creators by name, city, or specialization")}
            className="w-full max-w-xs rounded-full border-[1.5px] border-ink/25 bg-wall px-4 py-2.5 text-sm placeholder:text-soft/80 focus:border-ink focus:outline-none"
          />
        </div>

        {/* If the current user verified themselves, showcase their live verified card */}
        {verifiedProfile && (
          <div className="mt-8 rounded-2xl border-2 border-ink bg-key/25 p-5 md:flex md:items-center md:justify-between md:gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <VerifiedBadge label={tr("Your verified profile")} />
                <span className="text-xs font-semibold text-soft">{say(verifiedProfile.city)}</span>
              </div>
              <h2 className="display mt-2 text-3xl">{verifiedProfile.name}</h2>
              <p className="mt-1 text-sm font-semibold">
                {say(verifiedProfile.specialization)} · {say(verifiedProfile.setup)}
              </p>
              <p className="mt-1 text-sm text-soft">{say(verifiedProfile.localBuzz)}</p>
            </div>
            <Link href="/studio/requests" className={`${button.ink} mt-4 shrink-0 md:mt-0`}>
              {tr("Messages & Requests")}
            </Link>
          </div>
        )}

        <div className="stagger-grid mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((c) => {
            const meta = getArtistMeta(c);
            return (
              <TiltButton
                key={c.id}
                type="button"
                onClick={() => setSelected(c)}
                className="tilt group flex flex-col overflow-hidden rounded-2xl border border-line bg-wall text-left"
              >
                <div className="relative h-52 w-full overflow-hidden" style={{ background: paperOf(c.id) }}>
                  <Figure id={c.id} className="absolute inset-x-0 bottom-0 h-[95%] w-full transition-transform duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-[1.05]" />
                  <div className="absolute top-3 left-3">
                    <VerifiedBadge label={tr("Verified")} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold leading-tight">{c.name}</h2>
                      <p className="text-xs text-soft">{say(c.city)}</p>
                    </div>
                    <StarRating rating={meta.rating} count={meta.reviewCount} />
                  </div>
                  <p className="mt-3 text-sm font-semibold">{say(meta.specialization)}</p>
                  <p className="mt-0.5 text-xs text-soft">{tr("Setup:")} {say(meta.setup)}</p>
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-soft">{say(meta.reviews[0]?.text ?? "")}</p>
                  <div className="mt-auto flex items-center justify-between pt-4 text-xs font-semibold text-soft">
                    <span>
                      {meta.spotifyListeners
                        ? `${formatFollowers(meta.spotifyListeners)} ${tr("Spotify/mo")}`
                        : `${formatFollowers(c.followers)} ${tr("followers")}`}
                    </span>
                    <span className="text-ink underline decoration-ink/30 underline-offset-2">{tr("Reviews →")}</span>
                  </div>
                </div>
              </TiltButton>
            );
          })}
        </div>
      </div>

      {selected && <ArtistProfileSheet creator={selected} onClose={() => setSelected(null)} />}
    </Shell>
  );
}

/** A card button that leans toward the mouse on hover. */
function TiltButton(props: ComponentProps<"button">) {
  const { ref, handlers } = useTilt<HTMLButtonElement>();
  return <button ref={ref} {...handlers} {...props} />;
}
