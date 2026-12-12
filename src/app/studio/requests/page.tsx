"use client";

// Artist Studio -> Messages & Requests:
// Tracks every in-person interview pitch sent to scouts, the attached public artist card,
// direct email/phone links to schedule the physical meeting or quick Zoom, and lineup confirmation.
import Link from "next/link";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { Thumb, VerifiedBadge, button, textLink, wrap } from "@/components/ui";
import { getCreator } from "@/data/creators";
import { getEvent } from "@/data/events";
import { euro, formatFollowers } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import { useStore } from "@/lib/store";
import type { ScoutApplication } from "@/lib/types";

export default function StudioRequestsPage() {
  const { tr, rich, say, day } = usePhrases();
  const store = useStore();
  const [suggestingFor, setSuggestingFor] = useState<string | null>(null);
  const [counterNote, setCounterNote] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const profile = store.verifiedProfile;
  const requests = Object.values(store.scoutApplications);

  function copyContact(key: string, value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
  }

  if (!profile) {
    return (
      <Shell current="requests" role="creator">
        <div className={`${wrap} py-16 text-center`}>
          <h1 className="display text-4xl">{tr("Messages & Requests are for verified creators")}</h1>
          <p className="mt-3 text-soft">{tr("Verify your creator profile first to send and track scout interview requests.")}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/verify" className={button.primary}>
              {tr("Get verified")}
            </Link>
            <Link href="/dashboard" className={button.quiet}>
              {tr("Back to Dashboard")}
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell current="requests" role="creator">
      <div className={`${wrap} py-10 md:py-14`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <VerifiedBadge label={tr("Creator Inbox")} />
            <h1 className="display mt-3 text-[clamp(2.8rem,5.5vw,4.6rem)]">{tr("Messages & Requests")}</h1>
            <p className="mt-2 max-w-[58ch] text-soft">
              {tr("Every in-person interview pitch you've sent to headliners' scouts. Use their email or phone to plan a quick Zoom and schedule the physical audition.")}
            </p>
          </div>
          <Link href="/creators" className={button.quiet}>
            {tr("Browse creators & scouts")}
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-line bg-floor/50 p-10 text-center">
            <p className="text-lg font-bold">{tr("No interview requests sent yet")}</p>
            <p className="mt-2 text-sm text-soft">
              {tr("Pick a verified creator and send your first pitch with your verified creator profile.")}
            </p>
            <Link href="/creators" className={`${button.primary} mt-6`}>
              {tr("Browse creators & scouts")}
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {requests.map((app) => {
              const ev = getEvent(app.eventId);
              const slot = ev?.scoutSlot;
              const headliner = ev ? getCreator(ev.headlinerId) : undefined;
              if (!ev || !slot) return null;

              return (
                <article key={app.eventId} className="overflow-hidden rounded-2xl border border-line bg-wall">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-floor/50 p-5 md:p-6">
                    <div className="flex items-start gap-4">
                      {headliner && <Thumb id={headliner.id} className="size-14 rounded-xl" />}
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-soft">
                          {day(ev.date)} · {ev.venue}, {say(ev.city)}
                        </p>
                        <h2 className="display mt-1 text-3xl">{ev.title}</h2>
                        <p className="mt-0.5 text-sm font-semibold">
                          {tr("Scout:")} {slot.scoutName} ({say(slot.scoutTeam)}) · {say(slot.roleTitle)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge status={app.status} />
                      <span className="text-xs font-semibold text-soft">
                        {tr("Sent {date} · {score}/100 fit", { date: day(app.submittedAt), score: app.fitScore })}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-6 p-5 md:p-6 lg:grid-cols-[1.25fr_0.75fr]">
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-soft">{tr("Your opening message")}</p>
                        <blockquote className="mt-1.5 rounded-xl bg-floor p-4 text-sm leading-relaxed">
                          &ldquo;{app.pitch}&rdquo;
                        </blockquote>
                      </div>

                      {app.attachedProfile && (
                        <div className="rounded-xl border border-line p-4 text-xs">
                          <p className="font-bold text-ink">{tr("Attached public creator card")}</p>
                          <p className="mt-1 text-soft">
                            <strong>{app.attachedProfile.name}</strong> ({app.attachedProfile.handle}) ·{" "}
                            {say(app.attachedProfile.specialization)} · {say(app.attachedProfile.setup)} ·{" "}
                            {say(app.attachedProfile.city)} ·{" "}
                            {formatFollowers(app.attachedProfile.spotifyListeners)} {tr("Spotify/mo")} · {tr("Demo:")}{" "}
                            {app.attachedProfile.demoTitle}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                        <span className="font-bold text-soft">{tr("Schedule physical interview / Zoom:")}</span>
                        <a
                          href={`mailto:${slot.scoutEmail}?subject=${encodeURIComponent(tr("In-person audition: {name} for {event}", { name: profile.name, event: ev.title }))}`}
                          className="rounded-full bg-ink px-3.5 py-1.5 font-semibold text-white"
                        >
                          {tr("Email")} {slot.scoutEmail}
                        </a>
                        <a
                          href={`tel:${slot.scoutPhone.replace(/\s+/g, "")}`}
                          className="rounded-full border border-ink/25 px-3.5 py-1.5 font-semibold text-ink tabular-nums hover:border-ink"
                        >
                          {tr("Call")} {slot.scoutPhone}
                        </a>
                        <button
                          type="button"
                          onClick={() => copyContact(`req-${ev.id}`, `${slot.scoutEmail} | ${slot.scoutPhone}`)}
                          className="rounded-full bg-floor px-3 py-1.5 font-semibold hover:bg-key"
                        >
                          {copiedKey === `req-${ev.id}` ? tr("Copied!") : tr("Copy both")}
                        </button>
                      </div>
                    </div>

                    {/* Right box: slot fee & status actions after scout replies */}
                    <div className="rounded-xl bg-floor p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-soft">{tr("Opening Slot Terms")}</p>
                      <p className="display mt-1 text-4xl">{euro(app.offerFee)}</p>
                      <p className="mt-1 text-xs text-soft">{tr("Set:")} {say(slot.setLength)}</p>

                      {app.status === "accepted" ? (
                        <div className="mt-4 rounded-lg bg-key p-3 text-sm">
                          <p className="font-bold">{tr("Confirmed on public lineup!")}</p>
                          <p className="mt-0.5 text-xs">
                            {rich("Visitors now see **{name}** listed as a confirmed opening act on {event}.", {
                              name: profile.name,
                              event: ev.title,
                            })}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-4 text-xs">
                            <button
                              type="button"
                              onClick={() => store.respondToScoutOffer(ev.id, "requested")}
                              className={textLink}
                            >
                              {tr("Undo")}
                            </button>
                          </div>
                        </div>
                      ) : app.status === "suggested" ? (
                        <div className="mt-4 rounded-lg bg-wall p-3 text-sm">
                          <p className="font-bold">{tr("Follow-up note saved")}</p>
                          {app.counterNote && <p className="mt-1 text-xs text-soft">&ldquo;{app.counterNote}&rdquo;</p>}
                          <button
                            type="button"
                            onClick={() => store.respondToScoutOffer(ev.id, "requested")}
                            className={`${textLink} mt-2 text-xs`}
                          >
                            {tr("Update status")}
                          </button>
                        </div>
                      ) : app.status === "declined" ? (
                        <div className="mt-4 rounded-lg bg-wall p-3 text-sm">
                          <p className="font-bold">{tr("Request withdrawn")}</p>
                          <button
                            type="button"
                            onClick={() => store.respondToScoutOffer(ev.id, "requested")}
                            className={`${textLink} mt-1 text-xs`}
                          >
                            {tr("Reopen request")}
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
                            placeholder={tr("e.g. Proposed Tuesday 18:00 Zoom to set up the physical audition.")}
                            className="block w-full resize-none rounded-lg border border-ink/25 bg-wall p-2.5 text-xs focus:border-ink focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button type="submit" className={`${button.primary} min-h-9 flex-1 px-3 text-xs`}>
                              {tr("Save note")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSuggestingFor(null)}
                              className={`${button.quiet} min-h-9 px-3 text-xs`}
                            >
                              {tr("Cancel")}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="mt-4 space-y-2">
                          <p className="text-xs text-soft">
                            {tr("Once {scout} approves you after the physical interview:", { scout: slot.scoutName.split(" ")[0] })}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => store.respondToScoutOffer(ev.id, "accepted")}
                              className={`${button.primary} min-h-10 flex-1 px-3 text-xs`}
                            >
                              {tr("Confirm opening act")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSuggestingFor(ev.id)}
                              className={`${button.quiet} min-h-10 px-3 text-xs`}
                            >
                              {tr("Add note")}
                            </button>
                            <button
                              type="button"
                              onClick={() => store.respondToScoutOffer(ev.id, "declined")}
                              className={`${button.quiet} min-h-10 px-3 text-xs`}
                            >
                              {tr("Withdraw")}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </Shell>
  );
}

function StatusBadge({ status }: { status: ScoutApplication["status"] }) {
  const { tr } = usePhrases();
  if (status === "accepted") {
    return <span className="rounded-full bg-key px-3.5 py-1 text-xs font-bold text-ink">{tr("Confirmed on lineup")}</span>;
  }
  if (status === "suggested") {
    return <span className="rounded-full bg-ink px-3.5 py-1 text-xs font-bold text-white">{tr("Follow-up sent")}</span>;
  }
  if (status === "declined") {
    return <span className="rounded-full bg-floor px-3.5 py-1 text-xs font-bold text-soft">{tr("Withdrawn")}</span>;
  }
  return <span className="rounded-full bg-key/40 px-3.5 py-1 text-xs font-bold text-ink">{tr("Interview requested")}</span>;
}
