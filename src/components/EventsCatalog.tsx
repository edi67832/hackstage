"use client";

// Events & tickets catalog (iabilet-style) for signed-in accounts. Everyone can buy tickets and back an opener,
// businesses can sponsor an opening slot, and verified creators can pitch the scout.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { getCreator } from "@/data/creators";
import { EVENTS } from "@/data/events";
import { euro } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { Creator, EventItem, OpenerNominee, SlotSponsorship, TicketOrder } from "@/lib/types";
import { ArtistProfileSheet } from "./ArtistProfileSheet";
import { LiveStageQrModal } from "./LiveStageQrModal";
import { Figure } from "./Portrait";
import { CloseIcon, StarRating, VerifiedBadge, button, textLink, wrap } from "./ui";

const CITIES = ["All cities", "Bucharest", "Cluj-Napoca", "Timișoara"] as const;

export function EventsCatalog() {
  const { tr, say, day, plural } = usePhrases();
  const store = useStore();
  const { user } = useSession();
  const [city, setCity] = useState<string>("All cities");
  const [genre, setGenre] = useState<string>("All genres");
  const [ticketEvent, setTicketEvent] = useState<EventItem | null>(null);
  const [sponsorEvent, setSponsorEvent] = useState<EventItem | null>(null);
  const [showLiveQr, setShowLiveQr] = useState(false);
  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ creator: Creator; pitch: boolean } | null>(null);

  const genres = ["All genres", ...Array.from(new Set(EVENTS.map((e) => e.genre)))];
  const filtered = EVENTS.filter(
    (e) => (city === "All cities" || e.city === city) && (genre === "All genres" || e.genre === genre),
  );
  const isArtist = user?.role === "creator" && Boolean(store.verifiedProfile);

  return (
    <div className={`${wrap} py-10 md:py-14`}>
      {/* Filter bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[clamp(3rem,6.5vw,5.4rem)]">{tr("Upcoming events")}</h1>
          <p className="mt-2 text-soft">
            {tr("Browse concerts, check verified creator ratings and setups, and grab your tickets.")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={tr("Filter by city")}>
          {CITIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                city === c ? "bg-ink text-white" : "bg-floor text-ink hover:bg-line/70"
              }`}
            >
              {say(c)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowLiveQr(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-key px-4 py-2 text-sm font-bold text-ink transition-colors hover:bg-ink hover:text-white"
          >
            <span className="size-2 animate-pulse rounded-full bg-current" aria-hidden="true" />
            {tr("Live Stage QR")}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={tr("Filter by genre")}>
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
              genre === g ? "border-ink bg-ink text-white" : "border-line bg-wall text-soft hover:border-ink hover:text-ink"
            }`}
          >
            {say(g)}
          </button>
        ))}
      </div>

      {/* Events grid */}
      <div className="stagger-grid mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ev) => {
          const headliner = getCreator(ev.headlinerId);
          const headlinerMeta = headliner ? getArtistMeta(headliner) : null;
          const baseOpeners = ev.openingActIds.flatMap((id) => getCreator(id) ?? []);
          const acceptedOpeners = store.acceptedOpeningActs[ev.id] ?? [];
          const sponsor = ev.scoutSlot?.slotMode === "sponsored" ? store.sponsorships[ev.id] : undefined;
          const isMySponsorship = Boolean(sponsor && user?.role === "business" && sponsor.businessId === user.id);
          const nominees = ev.scoutSlot?.slotMode === "voting" ? (store.nomineesByEvent[ev.id] ?? []) : [];
          const eventVotesTotal = nominees.reduce((sum, n) => sum + n.votes, 0);
          const myTicket = store.tickets.find((t) => t.eventId === ev.id);
          const myVoteId = store.myVotes[ev.id];
          const boughtCount = store.eventTicketCounts[ev.id] ?? 0;

          return (
            <article key={ev.id} className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-line bg-wall">
              {/* Poster header */}
              <div className="relative h-52 overflow-hidden" style={{ background: ev.backdrop }}>
                {headliner && (
                  <Figure id={headliner.id} className="absolute right-0 bottom-0 h-[96%] w-[68%] object-contain transition-transform duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-[1.05]" />
                )}
                <div className="relative z-10 flex h-full flex-col justify-between p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-wall/95 px-3 py-1 text-xs font-bold text-ink">{say(ev.genre)}</span>
                    <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white tabular-nums">
                      {euro(ev.priceEur)}
                    </span>
                  </div>
                  <div className="max-w-[66%] rounded-xl bg-wall/92 p-3 backdrop-blur-xs">
                    <p className="text-xs font-bold uppercase tracking-wide text-soft">
                      {day(ev.date)} · {ev.time}
                    </p>
                    <h3 className="display mt-1 text-2xl leading-[0.9]">{ev.title}</h3>
                  </div>
                </div>
              </div>

              {/* Event details */}
              <div className="flex flex-1 flex-col p-5">
                <p className="text-sm font-semibold">
                  {ev.venue}, {say(ev.city)}
                  <span className="font-normal text-soft"> · {tr("Doors {time}", { time: ev.doorsOpen })}</span>
                </p>
                <p className="mt-2 text-sm leading-relaxed text-soft">{say(ev.description)}</p>

                {/* Headliner row (clickable -> opens ratings & reviews) */}
                {headliner && headlinerMeta && (
                  <div className="mt-4 rounded-xl bg-floor p-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setProfile({ creator: headliner, pitch: false })}
                        className="text-left hover:underline"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-soft">{tr("Headliner")}</p>
                        <p className="font-bold">{headliner.name}</p>
                        <p className="text-xs text-soft">
                          {say(headlinerMeta.specialization)} · {say(headlinerMeta.setup)}
                        </p>
                      </button>
                      <div className="shrink-0 text-right">
                        <StarRating rating={headlinerMeta.rating} count={headlinerMeta.reviewCount} />
                        <div className="mt-1 flex justify-end">
                          <VerifiedBadge label={tr("Verified")} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Opening acts */}
                <div className="mt-3 space-y-1.5 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-soft">{tr("Opening acts")}</p>
                  {baseOpeners.length === 0 && acceptedOpeners.length === 0 ? (
                    <p className="text-xs text-soft">{tr("To be announced — scout currently interviewing.")}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {baseOpeners.map((op) => (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => setProfile({ creator: op, pitch: false })}
                          className="rounded-full border border-line px-3 py-1 text-xs font-semibold hover:border-ink"
                        >
                          {op.name}
                        </button>
                      ))}
                      {acceptedOpeners.map((op) => (
                        <span
                          key={op.id}
                          className="inline-flex items-center gap-1 rounded-full bg-key px-3 py-1 text-xs font-bold text-ink"
                        >
                          {op.name} · {tr("Confirmed opener")}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Scout slot + Brand Sponsorship */}
                {ev.scoutSlot && (
                  <div className="mt-4 space-y-2.5 rounded-lg border border-dashed border-ink/25 bg-floor/60 px-3 py-2.5 text-xs">
                    <div>
                      <p className="font-bold">
                        {tr("Open slot:")} {say(ev.scoutSlot.roleTitle)}
                      </p>
                      <p className="mt-0.5 text-soft">
                        {tr("Scout:")} {ev.scoutSlot.scoutName} ({say(ev.scoutSlot.scoutTeam)})
                      </p>
                      {isArtist && headliner ? (
                        <button
                          type="button"
                          onClick={() => setProfile({ creator: headliner, pitch: true })}
                          className={`${textLink} mt-1 inline-block text-xs`}
                        >
                          {store.scoutApplications[ev.id] ? tr("See your pitch to the scout →") : tr("Send a pitch to the scout →")}
                        </button>
                      ) : user?.role !== "business" ? (
                        <Link href="/verify" className={`${textLink} mt-1 inline-block text-xs`}>
                          {tr("Get verified to apply →")}
                        </Link>
                      ) : null}
                    </div>

                    {ev.scoutSlot.slotMode === "sponsored" &&
                      (sponsor ? (
                        <div className="rounded-lg bg-key/35 px-3 py-2 text-ink">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-bold">{tr("Opening slot funded by {brand}", { brand: sponsor.brandName })}</span>
                            <span className="font-bold tabular-nums text-key-deep">
                              {tr("{amount} covered", { amount: euro(sponsor.amountEur) })}
                            </span>
                          </div>
                          <p className="mt-0.5 text-ink/80">{say(sponsor.deliverable)}</p>
                          {sponsor.perkCode && (
                            <p className="mt-1 font-semibold">
                              {tr("Ticket-holder perk:")}{" "}
                              <span className="rounded bg-ink px-1.5 py-0.5 font-mono text-[11px] text-white">
                                {sponsor.perkCode}
                              </span>{" "}
                              <span className="font-normal text-ink/75">({sponsor.product})</span>
                            </p>
                          )}
                          {isMySponsorship && (
                            <div className="mt-1.5 flex gap-3 border-t border-ink/15 pt-1.5">
                              <button
                                type="button"
                                onClick={() => setSponsorEvent(ev)}
                                className={`${textLink} text-xs`}
                              >
                                {tr("Edit sponsorship")}
                              </button>
                              <button
                                type="button"
                                onClick={() => store.cancelSponsorship(ev.id).catch(() => {})}
                                className="text-xs font-semibold text-soft underline decoration-soft/40 underline-offset-2 hover:text-alert"
                              >
                                {tr("Withdraw")}
                              </button>
                            </div>
                          )}
                        </div>
                      ) : user?.role === "business" ? (
                        <button
                          type="button"
                          onClick={() => setSponsorEvent(ev)}
                          className="flex w-full items-center justify-between rounded-lg bg-ink px-3 py-2 text-left text-xs font-bold text-white transition-colors hover:bg-ink/85"
                        >
                          <span>{tr("Sponsor this opening slot")}</span>
                          <span className="tabular-nums text-key">{euro(ev.scoutSlot.feeEur)}+ →</span>
                        </button>
                      ) : null)}

                    {/* Ticket-backed "Vote Your Opener" live ballot (voting venues only) */}
                    {ev.scoutSlot.slotMode === "voting" && nominees.length > 0 && (
                      <div className="border-t border-ink/15 pt-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-ink">{tr("Back an opener · Fan signal")}</span>
                          <span className="text-[11px] font-semibold tabular-nums text-soft">
                            {plural(eventVotesTotal, "verifiedVote")}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-soft">
                          {myTicket
                            ? tr("Ticket {id} unlocked your vote — fan votes advise the organizer & scout (final call stays with the organizer):", {
                                id: myTicket.id,
                              })
                            : tr("Buy a ticket to cast 1 verified fan vote — helps the organizer & scout choose the final opener.")}
                        </p>
                        <div className="mt-2 space-y-1.5">
                          {nominees.slice(0, 4).map((nom) => {
                            const pct = eventVotesTotal > 0 ? Math.round((nom.votes / eventVotesTotal) * 100) : 0;
                            const isPicked = myVoteId === nom.id;
                            const busy = votingKey === `${ev.id}:${nom.id}`;
                            return (
                              <button
                                key={nom.id}
                                type="button"
                                disabled={busy}
                                onClick={async () => {
                                  setVoteError(null);
                                  if (!myTicket) {
                                    setTicketEvent(ev);
                                    return;
                                  }
                                  setVotingKey(`${ev.id}:${nom.id}`);
                                  try {
                                    await store.voteOpener(ev.id, myTicket.id, nom.id);
                                  } catch (err) {
                                    setVoteError(err instanceof Error ? err.message : "Could not record vote.");
                                  } finally {
                                    setVotingKey(null);
                                  }
                                }}
                                className={`block w-full rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                                  isPicked
                                    ? "border-ink bg-key/45"
                                    : "border-ink/15 bg-wall hover:border-ink"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-bold text-ink">
                                    {nom.name}
                                    {nom.fromStudio && (
                                      <span className="ml-1 rounded bg-ink px-1 py-0.5 text-[9px] text-white">
                                        {tr("Studio")}
                                      </span>
                                    )}
                                  </span>
                                  <span className="shrink-0 font-semibold tabular-nums text-ink">
                                    {busy ? tr("Voting…") : isPicked ? `${tr("Voted ✓")} (${nom.votes})` : `${nom.votes} · ${pct}%`}
                                  </span>
                                </div>
                                <div className="mt-1 h-1 overflow-hidden rounded-full bg-floor">
                                  <div
                                    className="h-full rounded-full bg-ink transition-[width] duration-500 ease-out"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {voteError && <p className="mt-1.5 text-[11px] font-semibold text-alert">{say(voteError)}</p>}
                      </div>
                    )}
                  </div>
                )}

                {/* Ticket action */}
                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <span className="text-xs font-semibold text-soft tabular-nums">
                    {tr("{tickets} left", { tickets: plural(Math.max(1, ev.ticketsLeft - boughtCount), "ticket") })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTicketEvent(ev)}
                    className={`${button.primary} min-h-10 px-5 text-sm`}
                  >
                    {tr("Buy ticket")} · {euro(ev.priceEur)}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Purchased tickets wallet */}
      {store.tickets.length > 0 && (
        <section id="my-tickets" className="mt-14 rounded-2xl bg-floor p-6 md:p-8" aria-labelledby="tickets-heading">
          <h2 id="tickets-heading" className="display text-4xl">
            {tr("Your tickets")}
          </h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {store.tickets.map((t) => {
              const ev = EVENTS.find((e) => e.id === t.eventId);
              if (!ev) return null;
              return (
                <li key={t.id} className="rounded-xl bg-wall p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-bold text-key-deep">
                    <span>
                      {tr("CONFIRMED")} · {t.id}
                    </span>
                    <span>
                      {t.quantity}× {tr("pass")}
                    </span>
                  </div>
                  <p className="mt-2 font-bold">{ev.title}</p>
                  <p className="text-sm text-soft">
                    {day(ev.date)} · {ev.time} · {ev.venue}, {say(ev.city)}
                  </p>
                  <p className="mt-3 text-sm font-semibold tabular-nums">{tr("Paid {amount}", { amount: euro(t.totalEur) })}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {ticketEvent && (
        <TicketSheet
          event={ticketEvent}
          sponsor={ticketEvent.scoutSlot?.slotMode === "sponsored" ? store.sponsorships[ticketEvent.id] : undefined}
          nominees={ticketEvent.scoutSlot?.slotMode === "voting" ? (store.nomineesByEvent[ticketEvent.id] ?? []) : []}
          votedNomineeId={store.myVotes[ticketEvent.id]}
          onClose={() => setTicketEvent(null)}
          onConfirm={async (qty) => store.buyTickets(ticketEvent.id, qty, ticketEvent.priceEur)}
          onVote={async (ticketId, nomineeId) => {
            await store.voteOpener(ticketEvent.id, ticketId, nomineeId);
          }}
        />
      )}

      {showLiveQr && <LiveStageQrModal onClose={() => setShowLiveQr(false)} />}

      {sponsorEvent && sponsorEvent.scoutSlot && (
        <SponsorSheet
          event={sponsorEvent}
          existing={store.sponsorships[sponsorEvent.id]}
          defaultBrand={brandFromUsername(user?.username)}
          onClose={() => setSponsorEvent(null)}
          onSave={async (payload) => {
            await store.sponsorSlot(payload);
          }}
        />
      )}

      {profile && (
        <ArtistProfileSheet
          creator={profile.creator}
          initialOpenPitch={profile.pitch}
          onClose={() => setProfile(null)}
        />
      )}
    </div>
  );
}

function TicketSheet({
  event,
  sponsor,
  nominees,
  votedNomineeId,
  onClose,
  onConfirm,
  onVote,
}: {
  event: EventItem;
  sponsor?: SlotSponsorship;
  nominees: OpenerNominee[];
  votedNomineeId?: string;
  onClose: () => void;
  onConfirm: (qty: number) => Promise<TicketOrder>;
  onVote: (ticketId: string, nomineeId: string) => Promise<void>;
}) {
  const { tr, rich, say, day, plural } = usePhrases();
  const ref = useRef<HTMLDialogElement>(null);
  const [qty, setQty] = useState(1);
  const [saving, setSaving] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TicketOrder | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="ticket-sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="flex min-h-full flex-col p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-soft">
              {day(event.date)} · {event.time}
            </p>
            <h2 id="ticket-sheet-title" className="display mt-1 text-4xl">
              {event.title}
            </h2>
            <p className="mt-1 text-sm text-soft">
              {event.venue}, {say(event.city)}
            </p>
          </div>
          <button
            onClick={() => ref.current?.close()}
            aria-label={tr("Close")}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-floor"
          >
            <CloseIcon />
          </button>
        </div>

        {order ? (
          <div className="mt-8 space-y-5">
            <div className="rounded-2xl bg-key p-6">
              <p className="display text-4xl">{tr("You're in!")}</p>
              <p className="mt-2 leading-relaxed">
                {rich("{tickets} ({amount}) saved to **Your tickets** (**{id}**). Show your pass code at the door from {time}.", {
                  tickets: plural(qty, "ticket"),
                  amount: euro(qty * event.priceEur),
                  id: order.id,
                  time: event.doorsOpen,
                })}
              </p>
              {sponsor?.perkCode && (
                <p className="mt-3 rounded-xl bg-wall/90 px-3.5 py-2.5 text-sm">
                  {rich("**{brand} fan perk unlocked:** use code", { brand: sponsor.brandName })}{" "}
                  <span className="rounded bg-ink px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {sponsor.perkCode}
                  </span>{" "}
                  {tr("for {product}.", { product: sponsor.product })}
                </p>
              )}
            </div>

            {nominees.length > 0 && (
              <div className="rounded-2xl border border-line bg-floor p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-soft">{tr("Ticket perk unlocked")}</p>
                <p className="mt-1 text-lg font-bold">{tr("Back who should open {event}", { event: event.title })}</p>
                <p className="mt-0.5 text-xs text-soft">
                  {tr("Your verified ticket vote signals crowd demand to the concert organizer & scout — the organizer makes the final lineup call.")}
                </p>
                <div className="mt-3 space-y-2">
                  {nominees.slice(0, 4).map((nom) => {
                    const picked = votedNomineeId === nom.id;
                    return (
                      <button
                        key={nom.id}
                        type="button"
                        disabled={votingId === nom.id}
                        onClick={async () => {
                          setVotingId(nom.id);
                          setError(null);
                          try {
                            await onVote(order.id, nom.id);
                          } catch (err) {
                            setError(err instanceof Error ? err.message : "Could not record vote.");
                          } finally {
                            setVotingId(null);
                          }
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                          picked ? "border-ink bg-key font-bold" : "border-line bg-wall hover:border-ink"
                        }`}
                      >
                        <div>
                          <p className="font-bold">{nom.name}</p>
                          <p className="text-xs text-soft">{say(nom.specialization)}</p>
                        </div>
                        <span className="shrink-0 text-xs font-bold tabular-nums">
                          {votingId === nom.id ? tr("Voting…") : picked ? tr("Voted ✓") : plural(nom.votes, "vote")}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {error && <p className="mt-2 text-xs font-semibold text-alert">{say(error)}</p>}
              </div>
            )}

            <button type="button" onClick={() => ref.current?.close()} className={`${button.ink} w-full`}>
              {tr("Done")}
            </button>
          </div>
        ) : (
          <>
            <div className="mt-8 rounded-xl bg-floor p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold">{tr("General Admission")}</p>
                  <p className="text-sm text-soft">{tr("{price} per ticket", { price: euro(event.priceEur) })}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={tr("Decrease tickets")}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex size-10 items-center justify-center rounded-full border border-ink/25 bg-wall text-lg font-bold"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-lg font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    aria-label={tr("Increase tickets")}
                    onClick={() => setQty((q) => Math.min(6, q + 1))}
                    className="flex size-10 items-center justify-center rounded-full border border-ink/25 bg-wall text-lg font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
                <span className="text-sm font-semibold text-soft">{tr("Total")}</span>
                <span className="display text-4xl tabular-nums">{euro(qty * event.priceEur)}</span>
              </div>
            </div>

            <div className="mt-auto pt-8">
              {error && <p className="mb-3 text-sm font-semibold text-alert">{say(error)}</p>}
              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  setError(null);
                  try {
                    const created = await onConfirm(qty);
                    setOrder(created);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Could not save ticket.");
                  } finally {
                    setSaving(false);
                  }
                }}
                className={`${button.primary} w-full`}
              >
                {saving ? tr("Saving ticket…") : tr("Confirm {tickets} · {amount}", { tickets: plural(qty, "ticket"), amount: euro(qty * event.priceEur) })}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function brandFromUsername(username?: string): string {
  if (!username) return "";
  if (username === "demo.business") return "Halcyon";
  if (username === "vela.drinks") return "Vela Drinks";
  if (username === "urban.thread") return "Urban Thread";
  return username
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join(" ");
}

function SponsorSheet({
  event,
  existing,
  defaultBrand,
  onClose,
  onSave,
}: {
  event: EventItem;
  existing?: SlotSponsorship;
  defaultBrand: string;
  onClose: () => void;
  onSave: (payload: {
    eventId: string;
    brandName: string;
    product: string;
    amountEur: number;
    deliverable: string;
    perkCode: string;
  }) => Promise<void>;
}) {
  const { tr, rich, say } = usePhrases();
  const slot = event.scoutSlot!;
  const ref = useRef<HTMLDialogElement>(null);
  const [brandName, setBrandName] = useState(existing?.brandName ?? defaultBrand);
  const [product, setProduct] = useState(existing?.product ?? "");
  const [amountEur, setAmountEur] = useState(String(existing?.amountEur ?? slot.feeEur));
  const [deliverable, setDeliverable] = useState(
    existing?.deliverable ?? tr("1 soundcheck TikTok/Reel + 2 backstage stories tagging our brand"),
  );
  const [perkCode, setPerkCode] = useState(existing?.perkCode ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function fillExample() {
    setBrandName(defaultBrand || "Halcyon");
    setProduct("Pulse Portable Speaker");
    setAmountEur(String(slot.feeEur));
    setDeliverable(tr("1 soundcheck TikTok/Reel + 2 backstage stories + logo shoutout on stage"));
    setPerkCode("STAGE15");
  }

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sponsor-sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="flex min-h-full flex-col p-6 md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-soft">
              {tr("Sponsor opening act")} · {event.venue}, {say(event.city)}
            </p>
            <h2 id="sponsor-sheet-title" className="display mt-1 text-4xl">
              {event.title}
            </h2>
            <p className="mt-1 text-sm text-soft">
              {tr("Fund the emerging artist's {fee} opening fee in exchange for authentic concert-night content.", {
                fee: euro(slot.feeEur),
              })}
            </p>
          </div>
          <button
            onClick={() => ref.current?.close()}
            aria-label={tr("Close")}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-floor"
          >
            <CloseIcon />
          </button>
        </div>

        {done ? (
          <div className="mt-8 rounded-2xl bg-key p-6">
            <p className="display text-4xl">{tr("Slot sponsored!")}</p>
            <p className="mt-2 leading-relaxed">
              {rich(
                "**{brand}** is now live as the presenting sponsor for the opening act at **{event}** ({fee} artist fee guaranteed). Fans, scouts, and applying artists see it immediately.",
                { brand: brandName, event: event.title, fee: euro(Number(amountEur)) },
              )}
            </p>
            <button type="button" onClick={() => ref.current?.close()} className={`${button.ink} mt-6 w-full`}>
              {tr("Done")}
            </button>
          </div>
        ) : (
          <form
            className="mt-6 flex flex-1 flex-col space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              setError(null);
              try {
                await onSave({
                  eventId: event.id,
                  brandName,
                  product,
                  amountEur: Number(amountEur),
                  deliverable,
                  perkCode,
                });
                setDone(true);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not save sponsorship.");
              } finally {
                setSaving(false);
              }
            }}
          >
            <div className="flex items-center justify-between rounded-xl bg-floor px-4 py-3 text-xs">
              <span>
                {tr("Artist opening fee:")} <strong className="tabular-nums">{euro(slot.feeEur)}</strong> · {say(slot.setLength)}
              </span>
              <button
                type="button"
                onClick={fillExample}
                className="rounded-full bg-wall px-3 py-1 font-bold text-ink hover:bg-key"
              >
                {tr("Fill example")}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-bold">
                {tr("Brand name")}
                <input
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder={tr("e.g. Halcyon")}
                  className="mt-1 block w-full rounded-lg border-[1.5px] border-ink/20 bg-wall px-3 py-2 text-sm font-normal focus:border-ink focus:outline-none"
                />
              </label>
              <label className="block text-sm font-bold">
                {tr("Product / drop featured")}
                <input
                  required
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  placeholder={tr("e.g. Pulse Speaker")}
                  className="mt-1 block w-full rounded-lg border-[1.5px] border-ink/20 bg-wall px-3 py-2 text-sm font-normal focus:border-ink focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-bold">
                {tr("Artist fee funded (€)")}
                <input
                  required
                  type="number"
                  min={slot.feeEur}
                  max={50000}
                  value={amountEur}
                  onChange={(e) => setAmountEur(e.target.value)}
                  className="mt-1 block w-full rounded-lg border-[1.5px] border-ink/20 bg-wall px-3 py-2 text-sm font-normal tabular-nums focus:border-ink focus:outline-none"
                />
              </label>
              <label className="block text-sm font-bold">
                {tr("Ticket-holder perk code")} <span className="font-normal text-soft">{tr("(optional)")}</span>
                <input
                  value={perkCode}
                  onChange={(e) => setPerkCode(e.target.value.toUpperCase())}
                  placeholder={tr("e.g. STAGE15")}
                  className="mt-1 block w-full rounded-lg border-[1.5px] border-ink/20 bg-wall px-3 py-2 font-mono text-sm font-normal uppercase focus:border-ink focus:outline-none"
                />
              </label>
            </div>

            <label className="block text-sm font-bold">
              {tr("What the opening artist posts in exchange")}
              <textarea
                required
                rows={2}
                value={deliverable}
                onChange={(e) => setDeliverable(e.target.value)}
                className="mt-1 block w-full resize-none rounded-lg border-[1.5px] border-ink/20 bg-wall px-3 py-2 text-sm font-normal focus:border-ink focus:outline-none"
              />
            </label>

            {error && <p className="text-sm font-semibold text-alert">{say(error)}</p>}

            <div className="mt-auto pt-4">
              <button type="submit" disabled={saving} className={`${button.primary} w-full`}>
                {saving
                  ? tr("Publishing sponsorship…")
                  : existing
                    ? `${tr("Update sponsorship")} · ${euro(Number(amountEur) || slot.feeEur)}`
                    : `${tr("Fund opening slot")} · ${euro(Number(amountEur) || slot.feeEur)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
