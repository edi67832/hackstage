"use client";

// Artist Business Studio (unlocked only for Verified Artists):
// - Interview with headliners' scouts for concert Opening Act & collab slots
// - Accept/negotiate/decline offers (accepting adds you live to the public event lineup!)
// - Jump into Campaign Briefs, Casting, and Campaign planning
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Thumb, VerifiedBadge, button, textLink, wrap } from "@/components/ui";
import { getCreator } from "@/data/creators";
import { EVENTS } from "@/data/events";
import { euro, formatFollowers } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { EventItem, ScoutApplication, VerifiedArtistProfile } from "@/lib/types";

function evaluateScoutInterview(
  profile: VerifiedArtistProfile,
  event: EventItem,
  pitch: string,
  interviewAnswer: string,
): ScoutApplication {
  const slot = event.scoutSlot!;
  const vibeHits = profile.vibe.filter((v) => slot.vibe.includes(v)).length;
  const interestHits = profile.interests.filter((i) => slot.targetInterests.includes(i)).length;
  const cityMatch = profile.city.toLowerCase() === event.city.toLowerCase();
  const feeFits = profile.fee <= slot.feeEur * 1.15;

  const raw =
    56 +
    vibeHits * 9 +
    interestHits * 7 +
    (cityMatch ? 8 : 2) +
    (profile.spotifyListeners >= 2000 ? 6 : 3) +
    (interviewAnswer.trim().length > 40 ? 5 : 2);
  const fitScore = Math.min(97, Math.max(68, raw));

  const notes: string[] = [];
  if (vibeHits > 0) notes.push(`Your stage vibe (${profile.vibe.slice(0, 2).join(", ")}) matches ${event.title}.`);
  if (cityMatch) notes.push(`Local to ${event.city} — easy soundcheck and built-in local crowd.`);
  else notes.push(`Touring from ${profile.city} — we can align load-in and soundcheck.`);
  if (profile.spotifyListeners >= 2000) {
    notes.push(`Verified ${formatFollowers(profile.spotifyListeners)} monthly Spotify listeners + local proof.`);
  }
  if (!feeFits) {
    notes.push(`Your usual fee (${euro(profile.fee)}) is slightly above the slot budget (${euro(slot.feeEur)}), so you can counter if needed.`);
  }

  return {
    eventId: event.id,
    pitch: pitch.trim(),
    interviewAnswer: interviewAnswer.trim(),
    fitScore,
    scoutVerdict:
      fitScore >= 85
        ? `${slot.scoutName} wants you to open ${event.title}`
        : `${slot.scoutName} liked your interview and sent an opening offer`,
    scoutNotes: notes.slice(0, 3),
    offerFee: slot.feeEur,
    status: "offered",
    submittedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
  };
}

function StudioInner() {
  const store = useStore();
  const params = useSearchParams();
  const initialEventId = params.get("event");

  const openEvents = EVENTS.filter((e) => Boolean(e.scoutSlot));
  const [activeEventId, setActiveEventId] = useState<string | null>(initialEventId);
  const [pitch, setPitch] = useState("");
  const [interviewAnswer, setInterviewAnswer] = useState("");
  const [suggestingFor, setSuggestingFor] = useState<string | null>(null);
  const [counterNote, setCounterNote] = useState("");

  const profile = store.verifiedProfile;
  const isArtist = store.accountRole === "artist" && Boolean(profile);

  if (!isArtist || !profile) {
    return (
      <Shell current="studio">
        <div className={`${wrap} py-16 md:py-24`}>
          <div className="mx-auto max-w-xl rounded-2xl border border-line bg-floor p-8 text-center">
            <h1 className="display text-4xl md:text-5xl">Artist Studio is for verified artists</h1>
            <p className="mt-4 leading-relaxed text-soft">
              You&apos;re currently browsing with a Client account. Verify your Spotify presence and local buzz to
              unlock Scout Interviews, Opening Act offers, and Campaign Briefs.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {profile ? (
                <button type="button" onClick={() => store.setAccountRole("artist")} className={button.primary}>
                  Switch to Artist Studio ({profile.name})
                </button>
              ) : (
                <Link href="/verify" className={button.primary}>
                  Get verified as an artist
                </Link>
              )}
              <Link href="/" className={button.quiet}>
                Back to Events
              </Link>
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell current="studio">
      {/* Studio identity banner */}
      <section className="border-b border-line bg-floor/60">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-8 md:py-10`}>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <VerifiedBadge label="Verified Artist Studio" />
              <span className="text-xs font-semibold text-soft">
                {profile.city} · {formatFollowers(profile.spotifyListeners)} Spotify/mo
              </span>
            </div>
            <h1 className="display mt-3 text-[clamp(2.8rem,5.5vw,4.6rem)]">{profile.name}</h1>
            <p className="mt-2 text-sm font-semibold">
              {profile.specialization} · {profile.setup}
            </p>
            <p className="mt-1 max-w-[58ch] text-sm text-soft">{profile.localBuzz}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/studio/brief" className={button.ink}>
              Campaign Brief &amp; Casting
            </Link>
            <Link href="/" className={button.quiet}>
              Browse Events (Client view)
            </Link>
          </div>
        </div>
      </section>

      {/* Main Scout & Opening Acts section */}
      <div className={`${wrap} py-10 md:py-14`}>
        <div className="max-w-2xl">
          <h2 className="display text-[clamp(2.4rem,4.5vw,3.8rem)]">Scout interviews &amp; opening acts</h2>
          <p className="mt-2 text-soft">
            Every headliner&apos;s team has a scout reviewing verified emerging artists. Apply for a concert slot,
            answer the scout&apos;s interview question, and get an instant opening act offer. Accepting puts you live on
            the public event lineup.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {openEvents.map((ev) => {
            const slot = ev.scoutSlot!;
            const headliner = getCreator(ev.headlinerId);
            const app = store.scoutApplications[ev.id];
            const isOpen = activeEventId === ev.id;

            return (
              <article key={ev.id} className="overflow-hidden rounded-2xl border border-line bg-wall">
                <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center">
                  <div className="flex items-start gap-4">
                    {headliner && <Thumb id={headliner.id} className="size-16 rounded-xl" />}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="rounded-full bg-floor px-2.5 py-0.5">{ev.genre}</span>
                        <span className="text-soft">
                          {ev.date} · {ev.venue}, {ev.city}
                        </span>
                      </div>
                      <h3 className="display mt-1.5 text-3xl">{ev.title}</h3>
                      <p className="mt-1 text-sm font-semibold">
                        {slot.roleTitle} · <span className="text-key-deep">{euro(slot.feeEur)}</span>
                      </p>
                      <p className="mt-1 text-xs text-soft">
                        Scout: <strong className="text-ink">{slot.scoutName}</strong> ({slot.scoutTeam}) · Set:{" "}
                        {slot.setLength}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {app ? (
                      <StatusPill status={app.status} />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveEventId(isOpen ? null : ev.id);
                          setPitch("");
                          setInterviewAnswer("");
                        }}
                        className={button.primary}
                      >
                        {isOpen ? "Close interview" : "Interview with scout"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Requirements bar */}
                <div className="border-t border-line/70 bg-floor/50 px-6 py-3 text-xs text-soft">
                  <span className="font-bold text-ink">What {slot.scoutName} looks for: </span>
                  {slot.requirements.join(" · ")}
                </div>

                {/* Interactive Scout Interview Form */}
                {isOpen && !app && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const result = evaluateScoutInterview(profile, ev, pitch, interviewAnswer);
                      store.saveScoutApplication(result);
                      setActiveEventId(null);
                    }}
                    className="border-t border-line bg-wall p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold">Scout Interview with {slot.scoutName}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setPitch(
                            `We're ${profile.name} (${profile.specialization}, ${profile.setup}). We already draw a loyal ${profile.city} crowd and our live demo "${profile.demoTitle}" fits ${ev.title} naturally.`,
                          );
                          setInterviewAnswer(
                            `We open tight with two high-energy originals from "${profile.demoTitle}", keep transitions under 15 seconds, and build tempo gradually so the room is locked in right before ${headliner?.name ?? "the headliner"} walks out.`,
                          );
                        }}
                        className="rounded-full bg-floor px-3.5 py-1.5 text-xs font-bold hover:bg-key"
                      >
                        Fill strong sample answer
                      </button>
                    </div>

                    <div className="mt-4 rounded-xl bg-floor p-4 text-sm">
                      <p className="text-xs font-bold uppercase tracking-wide text-soft">
                        {slot.scoutName} asks:
                      </p>
                      <p className="mt-1 font-semibold">&ldquo;{slot.interviewQuestion}&rdquo;</p>
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <label className="block text-sm font-bold">
                        Your short pitch to the scout
                        <textarea
                          required
                          rows={3}
                          value={pitch}
                          onChange={(e) => setPitch(e.target.value)}
                          placeholder="Why your sound & crowd fit this night..."
                          className="mt-1.5 block w-full resize-none rounded-lg border-[1.5px] border-ink/20 p-3 text-sm font-normal focus:border-ink focus:outline-none"
                        />
                      </label>
                      <label className="block text-sm font-bold">
                        Your interview answer
                        <textarea
                          required
                          rows={3}
                          value={interviewAnswer}
                          onChange={(e) => setInterviewAnswer(e.target.value)}
                          placeholder="Answer the scout's question directly..."
                          className="mt-1.5 block w-full resize-none rounded-lg border-[1.5px] border-ink/20 p-3 text-sm font-normal focus:border-ink focus:outline-none"
                        />
                      </label>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-3">
                      <button type="submit" className={button.primary}>
                        Submit interview to {slot.scoutName}
                      </button>
                      <button type="button" onClick={() => setActiveEventId(null)} className={button.quiet}>
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Scout Interview Result & Opening Act Offer */}
                {app && (
                  <div className="border-t border-line bg-wall p-6">
                    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                      <div>
                        <div className="flex flex-wrap items-baseline gap-3">
                          <span className="display text-5xl">{app.fitScore}</span>
                          <span className="text-sm font-semibold text-soft">scout fit out of 100</span>
                        </div>
                        <h4 className="mt-2 text-lg font-bold">{app.scoutVerdict}</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-soft">
                          {app.scoutNotes.map((n) => (
                            <li key={n}>{n}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl bg-floor p-4">
                        <p className="text-xs font-bold uppercase tracking-wide text-soft">Opening Act Offer</p>
                        <p className="display mt-1 text-4xl">{euro(app.offerFee)}</p>
                        <p className="mt-1 text-xs text-soft">
                          {app.offerFee >= profile.fee
                            ? "Matches or exceeds your usual opening fee."
                            : `${euro(profile.fee - app.offerFee)} below your usual ${euro(profile.fee)} — you can suggest a change.`}
                        </p>

                        {app.status === "accepted" ? (
                          <div className="mt-4 rounded-lg bg-key p-3 text-sm">
                            <p className="font-bold">Confirmed! You&apos;re on the lineup.</p>
                            <p className="mt-0.5 text-xs">
                              Fans can now see <strong>{profile.name}</strong> listed as an opening act on {ev.title}.
                            </p>
                            <div className="mt-2 flex flex-wrap gap-4 text-xs">
                              <Link href="/" className={textLink}>
                                View public event lineup →
                              </Link>
                              <button
                                type="button"
                                onClick={() => store.respondToScoutOffer(ev.id, "offered")}
                                className={textLink}
                              >
                                Change response
                              </button>
                            </div>
                          </div>
                        ) : app.status === "suggested" ? (
                          <div className="mt-4 rounded-lg bg-wall p-3 text-sm">
                            <p className="font-bold">Counter-proposal sent to {slot.scoutName}</p>
                            {app.counterNote && <p className="mt-1 text-xs text-soft">&ldquo;{app.counterNote}&rdquo;</p>}
                            <button
                              type="button"
                              onClick={() => store.respondToScoutOffer(ev.id, "offered")}
                              className={`${textLink} mt-2 text-xs`}
                            >
                              Update response
                            </button>
                          </div>
                        ) : app.status === "declined" ? (
                          <div className="mt-4 rounded-lg bg-wall p-3 text-sm">
                            <p className="font-bold">Offer declined</p>
                            <button
                              type="button"
                              onClick={() => store.respondToScoutOffer(ev.id, "offered")}
                              className={`${textLink} mt-1 text-xs`}
                            >
                              Reopen offer
                            </button>
                          </div>
                        ) : suggestingFor === ev.id ? (
                          <form
                            className="mt-3 space-y-2"
                            onSubmit={(e) => {
                              e.preventDefault();
                              store.respondToScoutOffer(ev.id, "suggested", counterNote);
                              setSuggestingFor(null);
                              setCounterNote("");
                            }}
                          >
                            <textarea
                              required
                              rows={2}
                              value={counterNote}
                              onChange={(e) => setCounterNote(e.target.value)}
                              placeholder="e.g. Can we include soundcheck at 19:00 and 4 guest passes?"
                              className="block w-full resize-none rounded-lg border border-ink/25 bg-wall p-2.5 text-xs focus:border-ink focus:outline-none"
                            />
                            <div className="flex gap-2">
                              <button type="submit" className={`${button.primary} min-h-9 flex-1 px-3 text-xs`}>
                                Send change
                              </button>
                              <button
                                type="button"
                                onClick={() => setSuggestingFor(null)}
                                className={`${button.quiet} min-h-9 px-3 text-xs`}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => store.respondToScoutOffer(ev.id, "accepted")}
                              className={`${button.primary} min-h-10 flex-1 px-4 text-xs`}
                            >
                              Accept opening act
                            </button>
                            <button
                              type="button"
                              onClick={() => setSuggestingFor(ev.id)}
                              className={`${button.quiet} min-h-10 px-3 text-xs`}
                            >
                              Suggest change
                            </button>
                            <button
                              type="button"
                              onClick={() => store.respondToScoutOffer(ev.id, "declined")}
                              className={`${button.quiet} min-h-10 px-3 text-xs`}
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}

function StatusPill({ status }: { status: ScoutApplication["status"] }) {
  if (status === "accepted") {
    return <span className="rounded-full bg-key px-4 py-2 text-xs font-bold text-ink">Confirmed on lineup</span>;
  }
  if (status === "suggested") {
    return <span className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-white">Change requested</span>;
  }
  if (status === "declined") {
    return <span className="rounded-full bg-floor px-4 py-2 text-xs font-bold text-soft">Declined</span>;
  }
  return <span className="rounded-full bg-key/40 px-4 py-2 text-xs font-bold text-ink">Offer received</span>;
}

export default function StudioPage() {
  return (
    <Suspense fallback={<Shell current="studio">{null}</Shell>}>
      <StudioInner />
    </Suspense>
  );
}
