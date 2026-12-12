"use client";

// Artist profile sheet (specialization, solo/band setup,
// star rating, verified fan/venue reviews, Spotify proof).
// For Verified Artists (R) and Developer, also unlocks the Scout Contact & In-Person Interview Pitch form!
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { EVENTS } from "@/data/events";
import { euro, formatFollowers, list } from "@/lib/format";
import { useLooks } from "@/lib/looks";
import { translateData, usePhrases } from "@/lib/phrases";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { Creator, EventItem, ScoutApplication, VerifiedArtistProfile } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/vocab";
import { Figure } from "./Portrait";
import { CloseIcon, StarRating, VerifiedBadge, button, textLink } from "./ui";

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
            className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-lg bg-wall hover:bg-floor"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 px-5 pt-6 pb-8 md:px-8">
          <div className="flex flex-wrap items-center gap-2">
            {meta.verified && <VerifiedBadge label={tr("Verified creator")} />}
            <StarRating rating={meta.rating} count={meta.reviewCount} />
          </div>

          <h2 id="artist-sheet-name" className="display t2 mt-3.5">
            {creator.name}
          </h2>
          <p className="mt-2 text-soft">
            {creator.handle}, {say(creator.city)}
          </p>

          <p className="mt-5 text-lg leading-relaxed">{say(creator.bio)}</p>

          <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-y-[1.5px] border-ink py-5">
            <Fact label={tr("What they do")}>{say(meta.specialization)}</Fact>
            <Fact label={tr("Stage setup")}>{say(meta.setup)}</Fact>
            {meta.spotifyListeners && <Fact label={tr("Spotify listeners/mo")}>{formatFollowers(meta.spotifyListeners)}</Fact>}
            <Fact label={tr("Followers")}>{formatFollowers(creator.followers)}</Fact>
            <Fact label={tr("Posts on")}>{list(creator.platforms.map((p) => PLATFORM_LABEL[p]), lang)}</Fact>
            <Fact label={tr("Known for")}>{say(meta.localBuzz)}</Fact>
          </dl>

          {/* Verified Artist (R) -> Scout contact & in-person interview pitch */}
          {isVerifiedArtist && store.verifiedProfile && meta.scoutName && meta.scoutEmail && meta.scoutPhone && (
            <section className="mt-6 bg-stage p-5" aria-labelledby="scout">
              <h3 id="scout" className="display t3">
                {tr("Play with {name}", { name: creator.name.split(" ")[0] })}
              </h3>
              <p className="mt-1.5">{tr("{scout} books the openers. Pitch here, then call or write to set up a meeting.", { scout: meta.scoutName })}</p>
              <p className="mt-2 flex flex-wrap gap-x-5">
                <a href={`mailto:${meta.scoutEmail}`} className={`${textLink} inline-flex min-h-11 items-center break-all`}>
                  {meta.scoutEmail}
                </a>
                <a href={`tel:${meta.scoutPhone.replace(/\s+/g, "")}`} className={`${textLink} inline-flex min-h-11 items-center tabular-nums`}>
                  {meta.scoutPhone}
                </a>
                <button type="button" onClick={() => copyScout(`${meta.scoutName}, ${meta.scoutEmail}, ${meta.scoutPhone}`)} className={`${textLink} min-h-11`}>
                  {copied ? tr("Copied!") : tr("Copy contact")}
                </button>
              </p>

              {openSlotEvent?.scoutSlot && (
                <div className="mt-3 border-t-[1.5px] border-ink pt-4">
                  <p className="leading-snug">
                    {rich("Open slot: {role} at **{event}** ({fee})", {
                      role: say(openSlotEvent.scoutSlot.roleTitle),
                      event: openSlotEvent.title,
                      fee: euro(openSlotEvent.scoutSlot.feeEur),
                    })}
                  </p>

                  {existingRequest ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 bg-key px-4 py-1.5">
                      <span className="font-bold">
                        {existingRequest.status === "accepted"
                          ? tr("Confirmed on lineup!")
                          : tr("Waiting for the scout")}
                      </span>
                      <Link href="/studio/requests" onClick={() => ref.current?.close()} className={`${textLink} inline-flex min-h-11 items-center`}>
                        {tr("See your pitch")}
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
                      <p>
                        {tr("We attach your public profile:")}{" "}
                        {store.verifiedProfile.name} ({say(store.verifiedProfile.specialization)}, {say(store.verifiedProfile.setup)},{" "}
                        {formatFollowers(store.verifiedProfile.spotifyListeners)} {tr("Spotify/mo")}).
                      </p>
                      <textarea
                        required
                        rows={4}
                        autoFocus
                        aria-label={tr("Your message")}
                        value={pitch}
                        onChange={(e) => setPitch(e.target.value)}
                        placeholder={tr("Who you are, and why your set fits this show", {
                          scout: meta.scoutName,
                        })}
                        className="field resize-none"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button type="submit" className={`${button.primary} ${button.small} flex-1`}>
                          {tr("Send pitch")}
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
                          className={`${button.quiet} ${button.small}`}
                        >
                          {tr("Sample pitch")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPitchOpen(true)}
                      className={`${button.primary} ${button.small} mt-3 w-full`}
                    >
                      {tr("Pitch for this slot")}
                    </button>
                  )}
                </div>
              )}
            </section>
          )}

          <div className="mt-8">
            <h3 className="display t3">
              {tr("Reviews")} ({meta.reviewCount})
            </h3>
            <ul className="mt-2 divide-y divide-line">
              {meta.reviews.map((rev) => (
                <li key={rev.id} className="py-4">
                  <blockquote className="text-lg leading-relaxed">{say(rev.text)}</blockquote>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 text-soft">
                    <StarRating rating={rev.rating} />
                    {say(rev.author)}, {say(rev.role).toLowerCase()}, {day(rev.date)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </dialog>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-soft">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}
