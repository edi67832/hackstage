"use client";

// Public artist profile sheet shown to Clients (and Artists):
// specialization, solo/band setup, star rating, verified fan/venue reviews,
// Spotify proof, local buzz, and upcoming shows.
import { useEffect, useRef } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { EVENTS } from "@/data/events";
import { formatFollowers, list } from "@/lib/format";
import type { Creator } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/vocab";
import { Figure, paperOf } from "./Portrait";
import { CloseIcon, StarRating, VerifiedBadge } from "./ui";

export function ArtistProfileSheet({
  creator,
  onClose,
  onSelectEvent,
}: {
  creator: Creator;
  onClose: () => void;
  onSelectEvent?: (eventId: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const meta = getArtistMeta(creator);
  const shows = EVENTS.filter((e) => e.headlinerId === creator.id || e.openingActIds.includes(creator.id));

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="artist-sheet-name"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="flex min-h-full flex-col">
        <div className="relative h-56 shrink-0 overflow-hidden md:h-68" style={{ background: paperOf(creator.id) }}>
          <Figure id={creator.id} className="absolute inset-x-0 bottom-0 h-[96%] w-full" />
          <button
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-wall"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 px-5 pt-6 pb-8 md:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {meta.verified && <VerifiedBadge />}
            <StarRating rating={meta.rating} count={meta.reviewCount} />
          </div>

          <h2 id="artist-sheet-name" className="display mt-3 text-5xl">
            {creator.name}
          </h2>
          <p className="mt-2 text-soft">
            {creator.handle} · {creator.city}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-floor p-4 text-sm">
            <div>
              <p className="text-soft">Specialization</p>
              <p className="mt-0.5 font-bold">{meta.specialization}</p>
            </div>
            <div>
              <p className="text-soft">Stage setup</p>
              <p className="mt-0.5 font-bold">{meta.setup}</p>
            </div>
          </div>

          <p className="mt-5 leading-relaxed">{creator.bio}</p>

          <div className="mt-5 rounded-xl border border-line p-4 text-sm">
            <p className="font-bold">Verification & local proof</p>
            <p className="mt-1 text-soft">{meta.localBuzz}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs font-semibold">
              {meta.spotifyListeners && <span>Spotify: {formatFollowers(meta.spotifyListeners)} monthly listeners</span>}
              <span>Social: {formatFollowers(creator.followers)} followers</span>
              <span>Platforms: {list(creator.platforms.map((p) => PLATFORM_LABEL[p]))}</span>
            </div>
          </div>

          {shows.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-bold">Upcoming shows</h3>
              <ul className="mt-2.5 space-y-2">
                {shows.map((show) => (
                  <li key={show.id} className="flex items-center justify-between gap-3 rounded-lg bg-floor px-4 py-3 text-sm">
                    <div>
                      <p className="font-bold">{show.title}</p>
                      <p className="text-soft">
                        {show.date} · {show.time} · {show.venue}, {show.city}
                      </p>
                    </div>
                    {onSelectEvent && (
                      <button
                        type="button"
                        onClick={() => {
                          ref.current?.close();
                          onSelectEvent(show.id);
                        }}
                        className="shrink-0 rounded-full bg-key px-3.5 py-1.5 text-xs font-bold text-ink"
                      >
                        €{show.priceEur}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-7">
            <h3 className="text-lg font-bold">Reviews ({meta.reviewCount})</h3>
            <ul className="mt-3 space-y-3">
              {meta.reviews.map((rev) => (
                <li key={rev.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">{rev.author}</p>
                      <p className="text-xs text-soft">
                        {rev.role} · {rev.date}
                      </p>
                    </div>
                    <StarRating rating={rev.rating} />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed">{rev.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </dialog>
  );
}
