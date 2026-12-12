"use client";

// Artist Studio (creator accounts, unlocked by /verify):
// - Browse open concert slots & send your first convincing pitch + public artist profile
//   to request an in-person audition / interview (never an online interview form).
// - Use the scout's direct email & phone to coordinate a call/Zoom and schedule the physical meeting.
// - Track all sent requests in the dedicated Messages & Requests tab (/studio/requests).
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

function buildInterviewRequest(
  profile: VerifiedArtistProfile,
  event: EventItem,
  pitch: string,
): ScoutApplication {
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

  const notes: string[] = [];
  if (vibeHits > 0) notes.push(`Stage vibe (${profile.vibe.slice(0, 2).join(", ")}) fits ${event.title}.`);
  if (cityMatch) notes.push(`Based in ${event.city} — easy to meet for an in-person audition & soundcheck.`);
  else notes.push(`Based in ${profile.city} — coordinate travel or a quick pre-interview Zoom first.`);
  if (profile.spotifyListeners >= 2000) {
    notes.push(`Verified ${formatFollowers(profile.spotifyListeners)} monthly Spotify listeners + local proof.`);
  }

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
    scoutNotes: notes.slice(0, 3),
    offerFee: slot.feeEur,
    status: "requested",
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
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyContact(key: string, value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
  }

  const profile = store.verifiedProfile;
  const requestCount = Object.keys(store.scoutApplications).length;

  if (!profile) {
    return (
      <Shell current="studio" role="creator">
        <div className={`${wrap} py-16 md:py-24`}>
          <div className="mx-auto max-w-xl rounded-2xl border border-line bg-floor p-8 text-center">
            <h1 className="display text-4xl md:text-5xl">Artist Studio is for verified artists</h1>
            <p className="mt-4 leading-relaxed text-soft">
              Verify your Spotify presence and local buzz to unlock scout contacts and opening act requests.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/verify" className={button.primary}>
                Get verified as an artist
              </Link>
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
    <Shell current="studio" role="creator">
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
            <Link href="/studio/requests" className={button.primary}>
              Messages &amp; Requests{requestCount > 0 ? ` (${requestCount})` : ""}
            </Link>
            <Link href="/inbox" className={button.ink}>
              Brand offers
            </Link>
          </div>
        </div>
      </section>

      {/* Main Open Slots section */}
      <div className={`${wrap} py-10 md:py-14`}>
        <div className="max-w-2xl">
          <h2 className="display text-[clamp(2.4rem,4.5vw,3.8rem)]">Open slots &amp; scout outreach</h2>
          <p className="mt-2 text-soft">
            Auditions and interviews always happen <strong>in person</strong>. Send your first pitch with your verified
            artist card attached so the scout notices you, then use their email or phone to coordinate a quick call/Zoom
            and schedule the physical meeting.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {openEvents.map((ev) => {
            const slot = ev.scoutSlot!;
            const headliner = getCreator(ev.headlinerId);
            const app = store.scoutApplications[ev.id];
            const sponsor = slot.slotMode === "sponsored" ? store.sponsorships[ev.id] : undefined;
            const nominees = slot.slotMode === "voting" ? (store.nomineesByEvent[ev.id] ?? []) : [];
            const eventVotes = nominees.reduce((sum, n) => sum + n.votes, 0);
            const myNominee = nominees.find((n) => n.name.toLowerCase() === profile.name.toLowerCase());
            const crowdBoost = myNominee ? Math.min(10, myNominee.votes * 2) : 0;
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
                        {slot.roleTitle} ·{" "}
                        <span className="text-key-deep">{euro(sponsor ? sponsor.amountEur : slot.feeEur)}</span>
                      </p>
                      {sponsor && (
                        <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-lg bg-key/40 px-3 py-1.5 text-xs">
                          <span className="font-bold text-ink">
                            Funded by {sponsor.brandName} ({sponsor.product})
                          </span>
                          <span className="text-ink/80">· {sponsor.deliverable}</span>
                        </div>
                      )}
                      <p className="mt-1 text-xs text-soft">
                        Scout: <strong className="text-ink">{slot.scoutName}</strong> ({slot.scoutTeam}) · Set:{" "}
                        {slot.setLength}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                        <a
                          href={`mailto:${slot.scoutEmail}?subject=${encodeURIComponent(`Opening act pitch: ${profile.name} for ${ev.title}`)}`}
                          className="font-semibold text-ink underline decoration-ink/30 underline-offset-2 hover:decoration-ink"
                        >
                          {slot.scoutEmail}
                        </a>
                        <a
                          href={`tel:${slot.scoutPhone.replace(/\s+/g, "")}`}
                          className="font-semibold text-ink underline decoration-ink/30 underline-offset-2 hover:decoration-ink tabular-nums"
                        >
                          {slot.scoutPhone}
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            copyContact(`slot-${ev.id}`, `${slot.scoutName} — ${slot.scoutEmail} / ${slot.scoutPhone}`)
                          }
                          className="rounded-full bg-floor px-2.5 py-0.5 font-semibold text-soft hover:bg-key hover:text-ink"
                        >
                          {copiedKey === `slot-${ev.id}` ? "Copied!" : "Copy contact"}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {app ? (
                      <Link href="/studio/requests" className={button.quiet}>
                        {app.status === "accepted" ? "Confirmed on lineup →" : "View in Requests →"}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveEventId(isOpen ? null : ev.id);
                          setPitch("");
                        }}
                        className={button.primary}
                      >
                        {isOpen ? "Close pitch" : "Request in-person interview"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Requirements bar + Live Crowd Votes */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-floor/50 px-6 py-3 text-xs text-soft">
                  <div>
                    <span className="font-bold text-ink">What {slot.scoutName} looks for: </span>
                    {slot.requirements.join(" · ")}
                  </div>
                  <div className="shrink-0 font-semibold text-ink tabular-nums">
                    {slot.slotMode === "voting" ? (
                      myNominee && myNominee.votes > 0 ? (
                        <span className="rounded-full bg-key px-2.5 py-0.5 font-bold">
                          {myNominee.votes} fan vote{myNominee.votes === 1 ? "" : "s"} (+{crowdBoost} Crowd Buzz · organizer decides)
                        </span>
                      ) : (
                        <span>
                          {eventVotes} fan vote{eventVotes === 1 ? "" : "s"} advising organizer
                        </span>
                      )
                    ) : (
                      <span>{sponsor ? `Brand-sponsored (${sponsor.brandName})` : "Brand-sponsored slot"}</span>
                    )}
                  </div>
                </div>

                {/* First convincing pitch form + auto-attached public artist card */}
                {isOpen && !app && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSending(true);
                      setError(null);
                      try {
                        const result = buildInterviewRequest(profile, ev, pitch);
                        await store.saveScoutApplication(result);
                        setActiveEventId(null);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Could not send request.");
                      } finally {
                        setSending(false);
                      }
                    }}
                    className="border-t border-line bg-wall p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">Send your opening pitch to {slot.scoutName}</p>
                        <p className="text-xs text-soft">
                          This is your first impression so the scout notices your email/call and books a physical
                          interview.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPitch(
                            `Hi ${slot.scoutName.split(" ")[0]}, we're ${profile.name} (${profile.specialization}, ${profile.setup}) from ${profile.city}. We have ${formatFollowers(profile.spotifyListeners)} monthly listeners on Spotify and our live session "${profile.demoTitle}" matches ${ev.title}. Would love to grab a quick call or Zoom to schedule an in-person audition.`,
                          );
                        }}
                        className="rounded-full bg-floor px-3.5 py-1.5 text-xs font-bold hover:bg-key"
                      >
                        Fill sample pitch
                      </button>
                    </div>

                    {/* Auto-attached public artist profile snapshot */}
                    <div className="mt-4 rounded-xl bg-floor p-4 text-xs">
                      <p className="font-bold uppercase tracking-wide text-soft">
                        Attached automatically from your verified artist profile (no private email/password)
                      </p>
                      <div className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2 md:grid-cols-4">
                        <p>
                          <span className="text-soft">Artist:</span> <strong>{profile.name}</strong> ({profile.handle})
                        </p>
                        <p>
                          <span className="text-soft">Specialization:</span> <strong>{profile.specialization}</strong>
                        </p>
                        <p>
                          <span className="text-soft">Setup &amp; City:</span> <strong>{profile.setup}</strong> ·{" "}
                          {profile.city}
                        </p>
                        <p>
                          <span className="text-soft">Spotify:</span>{" "}
                          <strong>{formatFollowers(profile.spotifyListeners)}/mo</strong> · Demo: {profile.demoTitle}
                        </p>
                      </div>
                    </div>

                    <label className="mt-4 block text-sm font-bold">
                      Your convincing message to {slot.scoutName}
                      <textarea
                        required
                        rows={3}
                        value={pitch}
                        onChange={(e) => setPitch(e.target.value)}
                        placeholder={`Introduce your sound, mention when you're free for a quick call/Zoom or in-person audition in ${ev.city}...`}
                        className="mt-1.5 block w-full resize-none rounded-lg border-[1.5px] border-ink/20 p-3 text-sm font-normal focus:border-ink focus:outline-none"
                      />
                    </label>

                    {error && <p className="mt-3 text-sm font-semibold text-alert">{error}</p>}
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button type="submit" disabled={sending} className={button.primary}>
                        {sending ? "Sending…" : "Send pitch & request interview"}
                      </button>
                      <button type="button" onClick={() => setActiveEventId(null)} className={button.quiet}>
                        Cancel
                      </button>
                      <span className="text-xs text-soft">
                        Saved to <Link href="/studio/requests" className={textLink}>Messages &amp; Requests</Link>.
                      </span>
                    </div>
                  </form>
                )}

                {/* Compact confirmation banner once sent */}
                {app && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-key/20 px-6 py-3.5 text-sm">
                    <p>
                      <strong>Request sent ({app.fitScore}/100 fit).</strong> Follow up with {slot.scoutName} via email
                      or phone to schedule the physical interview, or manage it in{" "}
                      <Link href="/studio/requests" className={textLink}>
                        Messages &amp; Requests
                      </Link>
                      .
                    </p>
                    <a
                      href={`mailto:${slot.scoutEmail}?subject=${encodeURIComponent(`Following up: ${profile.name} for ${ev.title}`)}`}
                      className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      Email {slot.scoutName.split(" ")[0]}
                    </a>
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

export default function StudioPage() {
  return (
    <Suspense fallback={<Shell current="studio" role="creator">{null}</Shell>}>
      <StudioInner />
    </Suspense>
  );
}
