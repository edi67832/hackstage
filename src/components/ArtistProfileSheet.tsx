"use client";

// Artist profile sheet (specialization, solo/band setup,
// star rating, verified fan/venue reviews, Spotify proof).
// For Verified Artists (R) and Developer, also unlocks the Scout Contact & In-Person Interview Pitch form!
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { EVENTS } from "@/data/events";
import { euro, formatFollowers, list } from "@/lib/format";
import { translateData, usePhrases } from "@/lib/phrases";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { Creator, EventItem, ScoutApplication, VerifiedArtistProfile } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/vocab";
import { Figure } from "./Portrait";
import { CloseIcon, StarRating, VerifiedBadge, button, textLink } from "./ui";
import { useLooks } from "@/lib/looks";

function buildRequest(profile: VerifiedArtistProfile, event: EventItem, pitch: string): ScoutApplication {
  const slot = event.scoutSlot!;
  const vibeHits = profile.vibe.filter((v) => slot.vibe.includes(v)).length;
  const interestHits = profile.interests.filter((i) => slot.targetInterests.includes(i)).length;
  // A creator who signed up in Romanian writes "București" where the event says "Bucharest".
  const cityMatch = [event.city, translateData("ro", event.city)].some((c) => c.toLowerCase() === profile.city.trim().toLowerCase());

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
}: {
  creator: Creator;
  initialOpenPitch?: boolean;
  onClose: () => void;
}) {
  const { paperOf } = useLooks();
  const { lang, tr, rich, say, day } = usePhrases();
  const ref = useRef<HTMLDialogElement>(null);
  const { user } = useSession();
  const store = useStore();
  const meta = getArtistMeta(creator);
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
            aria-label={tr("Close")}
            className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full bg-wall"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 px-5 pt-6 pb-8 md:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {meta.verified && <VerifiedBadge label={tr("Verified creator")} />}
            <StarRating rating={meta.rating} count={meta.reviewCount} />
          </div>

          <h2 id="artist-sheet-name" className="display mt-3 text-5xl">
            {creator.name}
          </h2>
          <p className="mt-2 text-soft">
            {creator.handle} · {say(creator.city)}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-floor p-4 text-sm">
            <div>
              <p className="text-soft">{tr("Specialization")}</p>
              <p className="mt-0.5 font-bold">{say(meta.specialization)}</p>
            </div>
            <div>
              <p className="text-soft">{tr("Stage setup")}</p>
              <p className="mt-0.5 font-bold">{say(meta.setup)}</p>
            </div>
          </div>

          <p className="mt-5 leading-relaxed">{say(creator.bio)}</p>

          {/* Verified Artist (R) -> Scout contact & in-person interview pitch */}
          {isVerifiedArtist && store.verifiedProfile && meta.scoutName && meta.scoutEmail && meta.scoutPhone && (
            <div className="mt-6 rounded-xl border-2 border-ink bg-wall p-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-soft">{tr("Creator Collab & Opening Act Scout")}</p>
                  <p className="mt-0.5 font-bold">{meta.scoutName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyScout(`${meta.scoutName} — ${meta.scoutEmail} / ${meta.scoutPhone}`)}
                  className="rounded-full bg-floor px-3 py-1 text-xs font-semibold hover:bg-key"
                >
                  {copied ? tr("Copied!") : tr("Copy contact")}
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
                    {rich("Open slot: {role} at **{event}** ({fee})", {
                      role: say(openSlotEvent.scoutSlot.roleTitle),
                      event: openSlotEvent.title,
                      fee: euro(openSlotEvent.scoutSlot.feeEur),
                    })}
                  </p>

                  {existingRequest ? (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-key/25 px-3 py-2 text-xs">
                      <span className="font-bold">
                        {existingRequest.status === "accepted"
                          ? tr("Confirmed on lineup!")
                          : tr("Interview requested ({score}/100 fit)", { score: existingRequest.fitScore })}
                      </span>
                      <Link href="/studio/requests" onClick={() => ref.current?.close()} className={textLink}>
                        {tr("View in Requests →")}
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
                        <strong className="text-ink">{tr("Auto-attached public profile:")}</strong>{" "}
                        {store.verifiedProfile.name} ({say(store.verifiedProfile.specialization)}, {say(store.verifiedProfile.setup)},{" "}
                        {formatFollowers(store.verifiedProfile.spotifyListeners)} {tr("Spotify/mo")})
                      </div>
                      <textarea
                        required
                        rows={3}
                        value={pitch}
                        onChange={(e) => setPitch(e.target.value)}
                        placeholder={tr("Write your opening message to {scout} so they notice your email/call and schedule an in-person audition...", {
                          scout: meta.scoutName,
                        })}
                        className="block w-full resize-none rounded-lg border-[1.5px] border-ink/25 p-2.5 text-xs focus:border-ink focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button type="submit" className={`${button.primary} min-h-9 flex-1 px-3 text-xs`}>
                          {tr("Send pitch & request interview")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPitch(
                              tr(
                                "Hi {scout}, we're {name} ({specialization}, {setup}) from {city}. Would love to set up a quick call/Zoom and an in-person audition for {event}.",
                                {
                                  scout: meta.scoutName!.split(" ")[0],
                                  name: store.verifiedProfile!.name,
                                  specialization: say(store.verifiedProfile!.specialization),
                                  setup: say(store.verifiedProfile!.setup),
                                  city: say(store.verifiedProfile!.city),
                                  event: openSlotEvent.title,
                                },
                              ),
                            )
                          }
                          className={`${button.quiet} min-h-9 px-3 text-xs`}
                        >
                          {tr("Sample pitch")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPitchOpen(true)}
                      className={`${button.primary} mt-3 min-h-10 w-full text-xs`}
                    >
                      {tr("Request in-person interview")}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="mt-5 rounded-xl border border-line p-4 text-sm">
            <p className="font-bold">{tr("Verification & local proof")}</p>
            <p className="mt-1 text-soft">{say(meta.localBuzz)}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs font-semibold">
              {meta.spotifyListeners && <span>{tr("Spotify: {count} monthly listeners", { count: formatFollowers(meta.spotifyListeners) })}</span>}
              <span>{tr("Social: {count} followers", { count: formatFollowers(creator.followers) })}</span>
              <span>
                {tr("Platforms:")} {list(creator.platforms.map((p) => PLATFORM_LABEL[p]), lang)}
              </span>
            </div>
          </div>

          <div className="mt-7">
            <h3 className="text-lg font-bold">{tr("Reviews")} ({meta.reviewCount})</h3>
            <ul className="mt-3 space-y-3">
              {meta.reviews.map((rev) => (
                <li key={rev.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">{say(rev.author)}</p>
                      <p className="text-xs text-soft">
                        {say(rev.role)} · {day(rev.date)}
                      </p>
                    </div>
                    <StarRating rating={rev.rating} />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed">{say(rev.text)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </dialog>
  );
}
