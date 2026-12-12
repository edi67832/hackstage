"use client";

// Everyone in the demo cast, on their own backdrop. Search by name, city or what they play;
// open someone for their reviews, their proof and, for verified creators, a way to pitch their scout.
import { useState } from "react";
import { ArtistProfileSheet } from "@/components/ArtistProfileSheet";
import { Figure } from "@/components/Portrait";
import { Shell } from "@/components/Shell";
import { PageTitle, StarRating, textLink, wrap } from "@/components/ui";
import { getArtistMeta } from "@/data/artists-meta";
import { CREATORS } from "@/data/creators";
import { useLooks } from "@/lib/looks";
import { usePhrases } from "@/lib/phrases";
import type { Creator } from "@/lib/types";

export default function CreatorsPage() {
  const { paperOf } = useLooks();
  const { tr, say } = usePhrases();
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
      <div className={`${wrap} pt-8 pb-16 md:pt-12`}>
        <PageTitle
          title={tr("Verified creators")}
          aside={
            <label className="block w-full font-semibold sm:w-80">
              {tr("Search")}
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr("Guitar, DJ, Cluj…")}
                aria-label={tr("Search creators by name, city, or specialization")}
                className="field mt-1.5"
              />
            </label>
          }
        >
          {tr("Every one of them is checked by our team. Open someone to read what fans and venues say.")}
        </PageTitle>

        {list.length === 0 ? (
          <div className="mt-9 max-w-[60ch] bg-stage p-6 md:p-9" role="status">
            <h2 className="display t2">{tr("Nobody matches “{query}”", { query: query.trim() })}</h2>
            <button type="button" onClick={() => setQuery("")} className={`${textLink} mt-3 min-h-11`}>
              {tr("Show everyone")}
            </button>
          </div>
        ) : (
          <ul className="mt-9 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {list.map((c) => {
              const meta = getArtistMeta(c);
              return (
                <li key={c.id} className="group relative">
                  <div className="relative aspect-[5/6] overflow-hidden" style={{ background: paperOf(c.id) }}>
                    <Figure id={c.id} className="absolute inset-x-0 bottom-0 h-[92%] w-full" />
                  </div>
                  <h2 className="display t3 mt-3">
                    <button type="button" onClick={() => setSelected(c)} className="text-left after:absolute after:inset-0 group-hover:underline group-hover:decoration-[3px] group-hover:underline-offset-4">
                      {c.name}
                    </button>
                  </h2>
                  <p className="mt-1 leading-snug">{say(meta.specialization)}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 text-soft">
                    {say(c.city)}
                    <StarRating rating={meta.rating} />
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {selected && <ArtistProfileSheet creator={selected} onClose={() => setSelected(null)} />}
    </Shell>
  );
}
