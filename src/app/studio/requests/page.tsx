"use client";

// Artist Studio -> Messages & Requests:
// Tracks every in-person interview pitch sent to scouts, the attached public artist card,
// direct email/phone links to schedule the physical meeting or quick Zoom, and lineup confirmation.
import Link from "next/link";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { PageTitle, Thumb, button, textLink, wrap } from "@/components/ui";
import { getCreator } from "@/data/creators";
import { getEvent } from "@/data/events";
import { euro } from "@/lib/format";
import { usePhrases, type Phrase } from "@/lib/phrases";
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
        <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
          <PageTitle title={tr("Get verified first")}>{tr("Scouts only hear from verified creators. It takes a couple of minutes.")}</PageTitle>
          <Link href="/verify" className={`${button.primary} mt-7`}>
            {tr("Get verified")}
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell current="requests" role="creator">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        <PageTitle
          title={tr("Your pitches")}
          aside={
            requests.length > 0 && (
              <Link href="/creators" className={button.quiet}>
                {tr("Pitch another act")}
              </Link>
            )
          }
        >
          {requests.length === 0
            ? tr("Open a creator, find their scout, and ask to open their show. Your pitches and the answers land here.")
            : tr("Write or call the scout to set up the audition, then tell us how it went.")}
        </PageTitle>

        {requests.length === 0 ? (
          <Link href="/creators" className={`${button.primary} mt-7`}>
            {tr("Find an act to open for")}
          </Link>
        ) : (
          <ul className="mt-10 border-t-2 border-ink">
            {requests.map((app) => {
              const ev = getEvent(app.eventId);
              const slot = ev?.scoutSlot;
              const headliner = ev ? getCreator(ev.headlinerId) : undefined;
              if (!ev || !slot) return null;
              const scout = slot.scoutName.split(" ")[0];
              const answer = (status: ScoutApplication["status"], note?: string) => store.respondToScoutOffer(ev.id, status, note);

              return (
                <li key={app.eventId} className="grid gap-x-12 gap-y-7 border-b border-line py-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                  <div className="flex gap-5">
                    {headliner && <Thumb id={headliner.id} className="size-16 md:size-28" />}
                    <div className="min-w-0">
                      <p className="font-semibold">{tr(STATUS[app.status])}</p>
                      <h2 className="display t2 mt-1">{ev.title}</h2>
                      <p className="mt-2 text-soft">
                        {day(ev.date)}, {ev.venue}, {say(ev.city)}
                      </p>
                      <p className="mt-1">
                        {say(slot.roleTitle)}, {say(slot.setLength)}, <strong>{euro(app.offerFee)}</strong>
                      </p>
                      <blockquote className="mt-5 max-w-[60ch] border-l-4 border-stage pl-4 leading-relaxed">{app.pitch}</blockquote>
                      <p className="mt-2 text-soft">{tr("Sent on {date}", { date: day(app.submittedAt) })}</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h3 className="display t3">{tr("Talk to {scout}", { scout })}</h3>
                      <p className="mt-1 text-soft">
                        {slot.scoutName}, {say(slot.scoutTeam)}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={`mailto:${slot.scoutEmail}?subject=${encodeURIComponent(tr("In-person audition: {name} for {event}", { name: profile.name, event: ev.title }))}`}
                          className={`${app.status === "requested" ? button.primary : button.quiet} ${button.small}`}
                        >
                          {tr("Email {scout}", { scout })}
                        </a>
                        <a href={`tel:${slot.scoutPhone.replace(/\s+/g, "")}`} className={`${button.quiet} ${button.small} tabular-nums`}>
                          {tr("Call")} {slot.scoutPhone}
                        </a>
                        <button type="button" onClick={() => copyContact(ev.id, `${slot.scoutEmail} | ${slot.scoutPhone}`)} className={`${textLink} min-h-11 px-2`}>
                          {copiedKey === ev.id ? tr("Copied!") : tr("Copy both")}
                        </button>
                      </div>
                    </div>

                    {app.status === "accepted" ? (
                      <div className="bg-key p-5">
                        <p className="display t3">{tr("You're on the bill")}</p>
                        <p className="mt-1.5">
                          {rich("Everyone now sees **{name}** opening {event}.", { name: profile.name, event: ev.title })}
                        </p>
                        <button type="button" onClick={() => answer("requested")} className={`${textLink} min-h-11`}>
                          {tr("Undo")}
                        </button>
                      </div>
                    ) : app.status === "suggested" ? (
                      <div className="bg-floor p-5">
                        <p className="font-bold">{tr("Your note")}</p>
                        {app.counterNote && <p className="mt-1">{app.counterNote}</p>}
                        <button type="button" onClick={() => answer("requested")} className={`${textLink} min-h-11`}>
                          {tr("Update status")}
                        </button>
                      </div>
                    ) : app.status === "declined" ? (
                      <div className="bg-floor p-5">
                        <p className="font-bold">{tr("You withdrew this pitch")}</p>
                        <button type="button" onClick={() => answer("requested")} className={`${textLink} min-h-11`}>
                          {tr("Reopen request")}
                        </button>
                      </div>
                    ) : suggestingFor === ev.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          answer("suggested", counterNote);
                          setSuggestingFor(null);
                          setCounterNote("");
                        }}
                      >
                        <label className="block font-semibold">
                          {tr("Your note")}
                          <textarea
                            required
                            autoFocus
                            rows={3}
                            value={counterNote}
                            onChange={(e) => setCounterNote(e.target.value)}
                            placeholder={tr("e.g. Proposed Tuesday 18:00 Zoom to set up the physical audition.")}
                            className="field mt-1.5 resize-none"
                          />
                        </label>
                        <div className="mt-3 flex gap-2">
                          <button type="submit" className={`${button.primary} ${button.small}`}>
                            {tr("Save note")}
                          </button>
                          <button type="button" onClick={() => setSuggestingFor(null)} className={`${button.quiet} ${button.small}`}>
                            {tr("Cancel")}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div>
                        <h3 className="display t3">{tr("How did it go?")}</h3>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" onClick={() => answer("accepted")} className={`${button.yes} ${button.small}`}>
                            {tr("{scout} said yes", { scout })}
                          </button>
                          <button type="button" onClick={() => setSuggestingFor(ev.id)} className={`${button.quiet} ${button.small}`}>
                            {tr("Add note")}
                          </button>
                          <button type="button" onClick={() => answer("declined")} className={`${button.quiet} ${button.small}`}>
                            {tr("Withdraw")}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Shell>
  );
}

const STATUS: Record<ScoutApplication["status"], Phrase> = {
  requested: "Waiting for the scout",
  suggested: "Follow-up sent",
  accepted: "Confirmed on lineup",
  declined: "Withdrawn",
};
