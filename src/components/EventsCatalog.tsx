"use client";

// Concerts as a wall of posters. Open one for everything about the night in a single sheet: who's playing,
// the opening slot (fans vote, brands sponsor, verified creators pitch) and the tickets.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { getCreator } from "@/data/creators";
import { EVENTS } from "@/data/events";
import { euro } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { Creator, EventItem, SlotSponsorship, TicketOrder } from "@/lib/types";
import { ArtistProfileSheet } from "./ArtistProfileSheet";
import { LiveStageQrModal } from "./LiveStageQrModal";
import { Figure } from "./Portrait";
import { EmptySpot, Poster } from "./Poster";
import { CheckIcon, CloseIcon, PageTitle, StarRating, Thumb, button, chip, textLink, wrap } from "./ui";

const CITIES = ["All cities", "Bucharest", "Cluj-Napoca", "Timișoara"] as const;

export function EventsCatalog() {
  const { tr, say, day, plural } = usePhrases();
  const store = useStore();
  const { user } = useSession();
  const [city, setCity] = useState<string>("All cities");
  const [openEvent, setOpenEvent] = useState<EventItem | null>(null);
  const [sponsorEvent, setSponsorEvent] = useState<EventItem | null>(null);
  const [showLiveQr, setShowLiveQr] = useState(false);
  const [profile, setProfile] = useState<{ creator: Creator; pitch: boolean } | null>(null);

  const shown = EVENTS.filter((e) => city === "All cities" || e.city === city);

  return (
    <div className={`${wrap} pt-8 pb-16 md:pt-12`}>
      <PageTitle
        title={tr("Upcoming events")}
        aside={
          <button type="button" onClick={() => setShowLiveQr(true)} className={button.quiet}>
            {tr("Show the live vote")}
          </button>
        }
      >
        {tr("Buy a ticket, meet the act and have a say in who opens the night.")}
      </PageTitle>

      <div role="group" aria-label={tr("Filter by city")} className="-mx-5 mt-7 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0">
        {CITIES.map((c) => (
          <button key={c} type="button" aria-pressed={city === c} onClick={() => setCity(c)} className={chip}>
            {say(c)}
          </button>
        ))}
      </div>

      {store.tickets.length > 0 && (
        <section id="my-tickets" className="mt-8" aria-labelledby="tickets-heading">
          <h2 id="tickets-heading" className="display t3">
            {tr("Your tickets")}
          </h2>
          <ul className="mt-3 flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none]">
            {store.tickets.map((ticket) => {
              const ev = EVENTS.find((e) => e.id === ticket.eventId);
              if (!ev) return null;
              return (
                <li key={ticket.id} className="flex w-[21rem] shrink-0 border-[1.5px] border-ink" style={{ background: ev.backdrop }}>
                  <button type="button" onClick={() => setOpenEvent(ev)} className="min-w-0 flex-1 p-4 text-left hover:underline">
                    <span className="display block truncate text-xl">{ev.title}</span>
                    <span className="mt-1 block">
                      {day(ev.date)}, {ev.time}
                    </span>
                    <span className="block truncate">{ev.venue}</span>
                  </button>
                  {/* The stub you tear off at the door */}
                  <p className="flex w-24 flex-col items-center justify-center border-l-[1.5px] border-dashed border-ink px-2 text-center">
                    <span className="display text-3xl">{ticket.quantity}×</span>
                    <span className="text-sm break-all">{ticket.id}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((ev) => (
          <li key={ev.id}>
            <Poster
              event={ev}
              onOpen={() => setOpenEvent(ev)}
              confirmed={store.acceptedOpeningActs[ev.id]}
              ticketsLeft={tr("{tickets} left", {
                tickets: plural(Math.max(1, ev.ticketsLeft - (store.eventTicketCounts[ev.id] ?? 0)), "ticket"),
              })}
            />
          </li>
        ))}
      </ul>

      {openEvent && (
        <EventSheet
          key={openEvent.id}
          event={openEvent}
          onClose={() => setOpenEvent(null)}
          onProfile={(creator, pitch) => setProfile({ creator, pitch })}
          onSponsor={() => setSponsorEvent(openEvent)}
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

      {profile && <ArtistProfileSheet creator={profile.creator} initialOpenPitch={profile.pitch} onClose={() => setProfile(null)} />}
    </div>
  );
}

function EventSheet({
  event,
  onClose,
  onProfile,
  onSponsor,
}: {
  event: EventItem;
  onClose: () => void;
  onProfile: (creator: Creator, pitch: boolean) => void;
  onSponsor: () => void;
}) {
  const { tr, rich, say, day, plural } = usePhrases();
  const store = useStore();
  const { user } = useSession();
  const ref = useRef<HTMLDialogElement>(null);
  const [qty, setQty] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TicketOrder | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const slot = event.scoutSlot;
  const headliner = getCreator(event.headlinerId);
  const openers = event.openingActIds.flatMap((id) => getCreator(id) ?? []);
  const confirmed = store.acceptedOpeningActs[event.id] ?? [];
  const sponsor = slot?.slotMode === "sponsored" ? store.sponsorships[event.id] : undefined;
  const nominees = slot?.slotMode === "voting" ? (store.nomineesByEvent[event.id] ?? []) : [];
  const votes = nominees.reduce((sum, n) => sum + n.votes, 0);
  const myTicket = store.tickets.find((t) => t.eventId === event.id);
  const myVote = store.myVotes[event.id];
  const canPitch = user?.role === "creator" && Boolean(store.verifiedProfile);

  async function buy() {
    setSaving(true);
    setError(null);
    try {
      setOrder(await store.buyTickets(event.id, qty, event.priceEur));
      ref.current?.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save ticket.");
    } finally {
      setSaving(false);
    }
  }

  async function vote(nomineeId: string) {
    if (!myTicket) return;
    setVotingId(nomineeId);
    setVoteError(null);
    try {
      await store.voteOpener(event.id, myTicket.id, nomineeId);
    } catch (err) {
      setVoteError(err instanceof Error ? err.message : "Could not record vote.");
    } finally {
      setVotingId(null);
    }
  }

  return (
    <dialog ref={ref} className="sheet" aria-labelledby="event-title" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="flex min-h-full flex-col">
        <div className="relative shrink-0 overflow-hidden" style={{ background: event.backdrop }}>
          <div className="relative z-10 flex items-start justify-between gap-4 p-5 md:px-8 md:pt-7">
            <div>
              <p className="font-bold">
                {day(event.date)}, {event.time}
              </p>
              <h2 id="event-title" className="display t2 mt-1 max-w-[12ch]">
                {event.title}
              </h2>
            </div>
            <SheetClose onClick={() => ref.current?.close()} />
          </div>
          <div className="flex h-44 items-end justify-center" aria-hidden="true">
            {openers[0] && <Figure id={openers[0].id} className="-mr-10 block h-[62%]" />}
            {headliner && <Figure id={headliner.id} className="relative z-10 block h-full" />}
            {slot && confirmed.length === 0 && <EmptySpot className="relative z-20 -ml-12 block h-[62%]" />}
          </div>
        </div>

        <div className="flex-1 px-5 pb-8 md:px-8">
          {order && (
            <div className="mt-6 bg-key p-5" role="status">
              <p className="display t3 flex items-center gap-2">
                <CheckIcon />
                {tr("You're in!")}
              </p>
              <p className="mt-1.5 leading-relaxed">
                {rich("{tickets} ({amount}) saved to **Your tickets** (**{id}**). Show your pass code at the door from {time}.", {
                  tickets: plural(order.quantity, "ticket"),
                  amount: euro(order.totalEur),
                  id: order.id,
                  time: event.doorsOpen,
                })}
              </p>
              {sponsor?.perkCode && (
                <p className="mt-2 leading-relaxed">
                  {rich("**{brand} fan perk unlocked:** use code", { brand: sponsor.brandName })} <strong>{sponsor.perkCode}</strong>{" "}
                  {tr("for {product}.", { product: sponsor.product })}
                </p>
              )}
            </div>
          )}

          <p className="mt-6 font-bold">
            {event.venue}, {say(event.city)}. {tr("Doors {time}", { time: event.doorsOpen })}.
          </p>
          <p className="mt-2 leading-relaxed">{say(event.description)}</p>

          <h3 className="display t3 mt-8">{tr("Who's playing")}</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {[headliner, ...openers].map(
              (c, i) =>
                c && (
                  <li key={c.id}>
                    <button type="button" onClick={() => onProfile(c, false)} className="group flex w-full items-center gap-4 py-3 text-left hover:bg-floor">
                      <Thumb id={c.id} className={i === 0 ? "size-16" : "size-12"} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold group-hover:underline">{c.name}</span>
                        <span className="block leading-snug text-soft">{say(getArtistMeta(c).specialization)}</span>
                      </span>
                      <StarRating rating={getArtistMeta(c).rating} />
                    </button>
                  </li>
                ),
            )}
            {confirmed.map((c) => (
              <li key={c.id} className="flex items-center gap-4 py-3">
                <Thumb id={c.id} className="size-12" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{c.name}</span>
                  <span className="block leading-snug text-soft">{say(c.specialization)}</span>
                </span>
                <span className="bg-key px-2 py-0.5 font-semibold">{tr("Confirmed opener")}</span>
              </li>
            ))}
          </ul>

          {slot && (
            <section className="mt-8" aria-labelledby="slot">
              <h3 id="slot" className="display t3">
                {confirmed.length > 0 ? tr("The opening slot") : tr("The opening slot is still free")}
              </h3>
              <p className="mt-1.5 leading-relaxed">
                {tr("{role}. It pays {fee}.", { role: say(slot.roleTitle), fee: euro(sponsor?.amountEur ?? slot.feeEur) })}{" "}
                {tr("{scout} picks who plays.", { scout: slot.scoutName })}
              </p>

              {canPitch && headliner ? (
                <button type="button" onClick={() => onProfile(headliner, true)} className={`${button.quiet} ${button.small} mt-3`}>
                  {store.scoutApplications[event.id] ? tr("See your pitch") : tr("Pitch for this slot")}
                </button>
              ) : user?.role === "creator" ? (
                <Link href="/verify" className={`${button.quiet} ${button.small} mt-3`}>
                  {tr("Get verified to pitch")}
                </Link>
              ) : null}

              {sponsor ? (
                <div className="mt-4 border-l-4 border-key pl-4">
                  <p className="font-bold">{tr("{brand} pays the opener {amount}", { brand: sponsor.brandName, amount: euro(sponsor.amountEur) })}</p>
                  <p className="leading-snug">{say(sponsor.deliverable)}</p>
                  {sponsor.perkCode && (
                    <p className="mt-1">
                      {tr("Ticket-holder perk:")} <strong>{sponsor.perkCode}</strong> ({sponsor.product})
                    </p>
                  )}
                  {user?.role === "business" && sponsor.businessId === user.id && (
                    <p className="flex gap-5">
                      <button type="button" onClick={onSponsor} className={`${textLink} min-h-11`}>
                        {tr("Edit sponsorship")}
                      </button>
                      <button type="button" onClick={() => store.cancelSponsorship(event.id).catch(() => {})} className={`${textLink} min-h-11`}>
                        {tr("Withdraw")}
                      </button>
                    </p>
                  )}
                </div>
              ) : (
                slot.slotMode === "sponsored" &&
                user?.role === "business" && (
                  <button type="button" onClick={onSponsor} className={`${button.quiet} ${button.small} mt-3`}>
                    {tr("Pay the opener's fee, from {fee}", { fee: euro(slot.feeEur) })}
                  </button>
                )
              )}

              {nominees.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-bold">{tr("Who should open?")}</h4>
                  <p className="text-soft">
                    {myTicket ? tr("Your ticket gives you one vote. The organizer makes the final call.") : tr("Buy a ticket and you get one vote. The organizer makes the final call.")}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {nominees.slice(0, 4).map((nom) => {
                      const mine = myVote === nom.id;
                      const share = votes > 0 ? nom.votes / votes : 0;
                      return (
                        <li key={nom.id}>
                          <button
                            type="button"
                            disabled={!myTicket || votingId !== null}
                            aria-pressed={mine}
                            onClick={() => vote(nom.id)}
                            className="relative flex min-h-14 w-full items-center justify-between gap-4 border-[1.5px] border-ink/35 px-4 py-2 text-left not-disabled:hover:border-ink aria-pressed:border-ink"
                          >
                            {/* The bar is the vote share, drawn behind the name. */}
                            <span className={`absolute inset-0 origin-left transition-transform duration-500 ${mine ? "bg-key" : "bg-floor"}`} style={{ transform: `scaleX(${share})` }} aria-hidden="true" />
                            <span className="relative">
                              <span className="block font-bold">{nom.name}</span>
                              <span className="block leading-snug">{say(nom.specialization)}</span>
                            </span>
                            <span className="relative flex shrink-0 items-center gap-1.5 font-semibold tabular-nums">
                              {mine && <CheckIcon className="size-4" />}
                              {votingId === nom.id ? tr("Voting…") : plural(nom.votes, "vote")}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {voteError && <p className="mt-2 font-semibold text-alert">{say(voteError)}</p>}
                </div>
              )}
            </section>
          )}
        </div>

        <div className="sticky bottom-0 z-20 border-t-[1.5px] border-ink bg-wall px-5 pt-3.5 pb-[calc(0.9rem+env(safe-area-inset-bottom))] md:px-8">
          {error && (
            <p role="alert" className="mb-2 font-semibold text-alert">
              {say(error)}
            </p>
          )}
          {order ? (
            <button type="button" onClick={() => ref.current?.close()} className={`${button.primary} w-full`}>
              {tr("Done")}
            </button>
          ) : (
            <div className="flex items-center gap-4">
              <div className="flex items-center rounded-lg ring-[1.5px] ring-ink/35">
                <button type="button" aria-label={tr("Decrease tickets")} disabled={qty === 1} onClick={() => setQty(qty - 1)} className="size-12 text-xl font-bold disabled:opacity-35">
                  −
                </button>
                <span className="w-6 text-center text-lg font-bold tabular-nums" aria-live="polite">
                  {qty}
                </span>
                <button type="button" aria-label={tr("Increase tickets")} disabled={qty === 6} onClick={() => setQty(qty + 1)} className="size-12 text-xl font-bold disabled:opacity-35">
                  +
                </button>
              </div>
              <button type="button" disabled={saving} onClick={buy} className={`${button.primary} flex-1 !px-3`}>
                {saving ? tr("Saving ticket…") : tr("Buy {tickets} for {amount}", { tickets: plural(qty, "ticket"), amount: euro(qty * event.priceEur) })}
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

function SheetClose({ onClick }: { onClick: () => void }) {
  const { tr } = usePhrases();
  return (
    <button type="button" onClick={onClick} aria-label={tr("Close")} className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-wall hover:bg-floor">
      <CloseIcon />
    </button>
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
            <h2 id="sponsor-sheet-title" className="display t2">
              {tr("Pay the opener at {event}", { event: event.title })}
            </h2>
            <p className="mt-2 leading-relaxed text-soft">
              {tr("Fund the emerging artist's {fee} opening fee in exchange for authentic concert-night content.", {
                fee: euro(slot.feeEur),
              })}
            </p>
          </div>
          <SheetClose onClick={() => ref.current?.close()} />
        </div>

        {done ? (
          <div className="mt-8 bg-key p-6">
            <p className="display t2">{tr("Slot sponsored!")}</p>
            <p className="mt-2 leading-relaxed">
              {rich(
                "**{brand}** is now live as the presenting sponsor for the opening act at **{event}** ({fee} artist fee guaranteed). Fans, scouts, and applying artists see it immediately.",
                { brand: brandName, event: event.title, fee: euro(Number(amountEur)) },
              )}
            </p>
            <button type="button" onClick={() => ref.current?.close()} className={`${button.primary} mt-6 w-full`}>
              {tr("Done")}
            </button>
          </div>
        ) : (
          <form
            className="mt-6 flex flex-1 flex-col space-y-5"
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
            <div className="flex flex-wrap items-center justify-between gap-x-4 border-y border-line py-1">
              <span>
                {tr("Artist opening fee:")} <strong className="tabular-nums">{euro(slot.feeEur)}</strong>, {say(slot.setLength)}
              </span>
              <button type="button" onClick={fillExample} className={`${textLink} min-h-11`}>
                {tr("Fill in an example")}
              </button>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block font-semibold">
                {tr("Brand name")}
                <input
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder={tr("e.g. Halcyon")}
                  className="field mt-1.5"
                />
              </label>
              <label className="block font-semibold">
                {tr("Product / drop featured")}
                <input
                  required
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  placeholder={tr("e.g. Pulse Speaker")}
                  className="field mt-1.5"
                />
              </label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block font-semibold">
                {tr("Artist fee funded (€)")}
                <input
                  required
                  type="number"
                  min={slot.feeEur}
                  max={50000}
                  value={amountEur}
                  onChange={(e) => setAmountEur(e.target.value)}
                  className="field mt-1.5"
                />
              </label>
              <label className="block font-semibold">
                {tr("Ticket-holder perk code")} <span className="font-normal text-soft">{tr("(optional)")}</span>
                <input
                  value={perkCode}
                  onChange={(e) => setPerkCode(e.target.value.toUpperCase())}
                  placeholder={tr("e.g. STAGE15")}
                  className="field mt-1.5 uppercase"
                />
              </label>
            </div>

            <label className="block font-semibold">
              {tr("What the opening artist posts in exchange")}
              <textarea
                required
                rows={2}
                value={deliverable}
                onChange={(e) => setDeliverable(e.target.value)}
                className="field mt-1.5 resize-none"
              />
            </label>

            {error && <p className="font-semibold text-alert">{say(error)}</p>}

            <div className="mt-auto pt-4">
              <button type="submit" disabled={saving} className={`${button.primary} w-full`}>
                {saving
                  ? tr("Publishing sponsorship…")
                  : existing
                    ? tr("Update sponsorship")
                    : tr("Pay the opener {amount}", { amount: euro(Number(amountEur) || slot.feeEur) })}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
