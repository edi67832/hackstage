"use client";

// Public artist profile sheet shown to everyone (specialization, solo/band setup,
// star rating, verified fan/venue reviews, Spotify proof, upcoming shows).
// For Verified Artists (R) and Developer, also unlocks the Scout Contact & In-Person Interview Pitch form!
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { EVENTS } from "@/data/events";
import { euro, formatFollowers, list } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { Creator, EventItem, ScoutApplication, VerifiedArtistProfile } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/vocab";
import { Figure, paperOf } from "./Portrait";
import { CloseIcon, StarRating, VerifiedBadge, button, textLink } from "./ui";

function buildRequest(profile: VerifiedArtistProfile, event: EventItem, pitch: string): ScoutApplication {
  const slot = event.scoutSlot!;
  const vibeHits = profile.vibe.filter((v) => slot.vibe.includes(v)).length;
  const interestHits = profile.interests.filter((i) => slot.targetInterests.includes(i)).length;
  const cityMatch = profile.city.toLowerCase() === event.city.toLowerCase();

  const raw =
    58 +
    vibeHits * 9 +
    interestHits * 7 +
    (cityMatch ? 8 : 2) +
    (profile.spotifyListeners >= 2000 ? 6 : 3) +
    (pitch.trim().length > 40 ? 4 : 1);
  const fitScore = Math.min(97, Math.max(68, raw));

  return {
    eventId: event.id,
    pitch: pitch.trim(),
    attachedProfile: {
      name: profile.name,
      handle: profile.handle,
      specialization: profile.specialization,
      setup: profile.setup,
      city: profile.city,
      spotifyListeners: profile.spotifyListeners,
      localBuzz: profile.localBuzz,
      demoTitle: profile.demoTitle,
    },
    fitScore,
    scoutVerdict: `Request sent to ${slot.scoutName} — follow up by email or phone to schedule the in-person interview`,
    scoutNotes: [
      `Based in ${profile.city} · ${formatFollowers(profile.spotifyListeners)} Spotify/mo`,
      `Attached demo: ${profile.demoTitle}`,
    ],
    offerFee: slot.feeEur,
    status: "requested",
    submittedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
  };
}

export function ArtistProfileSheet({
  creator,
  initialOpenPitch = false,
  onClose,
  onSelectEvent,
}: {
  creator: Creator;
  initialOpenPitch?: boolean;
  onClose: () => void;
  onSelectEvent?: (eventId: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { user } = useSession();
  const store = useStore();
  const meta = getArtistMeta(creator);
  const shows = EVENTS.filter((e) => e.headlinerId === creator.id || e.openingActIds.includes(creator.id));
  const openSlotEvent = EVENTS.find((e) => e.headlinerId === creator.id && Boolean(e.scoutSlot));

  const isVerifiedArtist =
    Boolean(user) &&
    user?.role === "creator" &&
    Boolean(store.verifiedProfile);

  const [pitchOpen, setPitchOpen] = useState(initialOpenPitch);
  const [pitch, setPitch] = useState("");
  const [copied, setCopied] = useState(false);

  const existingRequest = openSlotEvent ? store.scoutApplications[openSlotEvent.id] : undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function copyScout(text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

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

          {/* Verified Artist (R) -> Scout contact & in-person interview pitch */}
          {isVerifiedArtist && store.verifiedProfile && meta.scoutName && meta.scoutEmail && meta.scoutPhone && (
            <div className="mt-6 rounded-xl border-2 border-ink bg-wall p-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-soft">Artist Collab &amp; Opening Act Scout</p>
                  <p className="mt-0.5 font-bold">{meta.scoutName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyScout(`${meta.scoutName} — ${meta.scoutEmail} / ${meta.scoutPhone}`)}
                  className="rounded-full bg-floor px-3 py-1 text-xs font-semibold hover:bg-key"
                >
                  {copied ? "Copied!" : "Copy contact"}
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <a href={`mailto:${meta.scoutEmail}`} className="font-semibold text-ink underline decoration-ink/30 underline-offset-2">
                  {meta.scoutEmail}
                </a>
                <a href={`tel:${meta.scoutPhone.replace(/\s+/g, "")}`} className="font-semibold text-ink underline decoration-ink/30 underline-offset-2 tabular-nums">
                  {meta.scoutPhone}
                </a>
              </div>

              {openSlotEvent?.scoutSlot && (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="text-xs font-semibold">
                    Open slot: {openSlotEvent.scoutSlot.roleTitle} at <strong>{openSlotEvent.title}</strong> (
                    {euro(openSlotEvent.scoutSlot.feeEur)})
                  </p>

                  {existingRequest ? (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-key/25 px-3 py-2 text-xs">
                      <span className="font-bold">
                        {existingRequest.status === "accepted"
                          ? "Confirmed on lineup!"
                          : `Interview requested (${existingRequest.fitScore}/100 fit)`}
                      </span>
                      <Link href="/studio/requests" onClick={() => ref.current?.close()} className={textLink}>
                        View in Requests →
                      </Link>
                    </div>
                  ) : pitchOpen ? (
                    <form
                      className="mt-3 space-y-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        store.saveScoutApplication(buildRequest(store.verifiedProfile!, openSlotEvent, pitch));
                        setPitchOpen(false);
                        setPitch("");
                      }}
                    >
                      <div className="rounded-lg bg-floor p-2.5 text-xs text-soft">
                        <strong className="text-ink">Auto-attached public profile:</strong>{" "}
                        {store.verifiedProfile.name} ({store.verifiedProfile.specialization}, {store.verifiedProfile.setup},{" "}
                        {formatFollowers(store.verifiedProfile.spotifyListeners)} Spotify/mo)
                      </div>
                      <textarea
                        required
                        rows={3}
                        value={pitch}
                        onChange={(e) => setPitch(e.target.value)}
                        placeholder={`Write your opening message to ${meta.scoutName} so they notice your email/call and schedule an in-person audition...`}
                        className="block w-full resize-none rounded-lg border-[1.5px] border-ink/25 p-2.5 text-xs focus:border-ink focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button type="submit" className={`${button.primary} min-h-9 flex-1 px-3 text-xs`}>
                          Send pitch &amp; request interview
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPitch(
                              `Hi ${meta.scoutName!.split(" ")[0]}, we're ${store.verifiedProfile!.name} (${store.verifiedProfile!.specialization}, ${store.verifiedProfile!.setup}) from ${store.verifiedProfile!.city}. Would love to set up a quick call/Zoom and an in-person audition for ${openSlotEvent.title}.`,
                            )
                          }
                          className={`${button.quiet} min-h-9 px-3 text-xs`}
                        >
                          Sample pitch
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPitchOpen(true)}
                      className={`${button.primary} mt-3 min-h-10 w-full text-xs`}
                    >
                      Request in-person interview
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-5 rounded-xl border border-line p-4 text-sm">
            <p className="font-bold">Verification &amp; local proof</p>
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
