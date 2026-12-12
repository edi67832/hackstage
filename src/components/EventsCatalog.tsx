"use client";

// Client-facing Events & Tickets catalog (iabilet-style),
// open to everyone. Creators also see a way to apply for open slots.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { getCreator } from "@/data/creators";
import { EVENTS } from "@/data/events";
import { euro } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { Creator, EventItem } from "@/lib/types";
import { ArtistProfileSheet } from "./ArtistProfileSheet";
import { Figure } from "./Portrait";
import { CloseIcon, StarRating, VerifiedBadge, button, textLink, wrap } from "./ui";

const CITIES = ["All cities", "Bucharest", "Cluj-Napoca", "Timișoara"] as const;

export function EventsCatalog() {
  const router = useRouter();
  const store = useStore();
  const { user } = useSession();

  function handleTicketClick(ev: EventItem) {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent("/")}`);
      return;
    }
    setTicketEvent(ev);
  }
  const [city, setCity] = useState<string>("All cities");
  const [genre, setGenre] = useState<string>("All genres");
  const [ticketEvent, setTicketEvent] = useState<EventItem | null>(null);
  const [profileCreator, setProfileCreator] = useState<Creator | null>(null);
  const [openPitchSheet, setOpenPitchSheet] = useState(false);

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
          <h2 className="display text-[clamp(2.6rem,5vw,4.4rem)]">Upcoming events</h2>
          <p className="mt-2 text-soft">
            Browse concerts, check verified artist ratings and setups, and grab your tickets.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by city">
          {CITIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                city === c ? "bg-ink text-white" : "bg-floor text-ink hover:bg-line/70"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by genre">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
              genre === g ? "border-ink bg-ink text-white" : "border-line bg-wall text-soft hover:border-ink hover:text-ink"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Events grid */}
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ev) => {
          const headliner = getCreator(ev.headlinerId);
          const headlinerMeta = headliner ? getArtistMeta(headliner) : null;
          const baseOpeners = ev.openingActIds.flatMap((id) => getCreator(id) ?? []);
          const acceptedOpeners = store.acceptedOpeningActs[ev.id] ?? [];
          const boughtCount = store.tickets
            .filter((t) => t.eventId === ev.id)
            .reduce((sum, t) => sum + t.quantity, 0);

          return (
            <article key={ev.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-wall">
              {/* Poster header */}
              <div className="relative h-52 overflow-hidden" style={{ background: ev.backdrop }}>
                {headliner && (
                  <Figure id={headliner.id} className="absolute right-0 bottom-0 h-[96%] w-[68%] object-contain" />
                )}
                <div className="relative z-10 flex h-full flex-col justify-between p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-wall/95 px-3 py-1 text-xs font-bold text-ink">{ev.genre}</span>
                    <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white tabular-nums">
                      {euro(ev.priceEur)}
                    </span>
                  </div>
                  <div className="max-w-[66%] rounded-xl bg-wall/92 p-3 backdrop-blur-xs">
                    <p className="text-xs font-bold uppercase tracking-wide text-soft">
                      {ev.date} · {ev.time}
                    </p>
                    <h3 className="display mt-1 text-2xl leading-[0.9]">{ev.title}</h3>
                  </div>
                </div>
              </div>

              {/* Event details */}
              <div className="flex flex-1 flex-col p-5">
                <p className="text-sm font-semibold">
                  {ev.venue}, {ev.city}
                  <span className="font-normal text-soft"> · Doors {ev.doorsOpen}</span>
                </p>
                <p className="mt-2 text-sm leading-relaxed text-soft">{ev.description}</p>

                {/* Headliner row (clickable -> opens ratings & reviews) */}
                {headliner && headlinerMeta && (
                  <div className="mt-4 rounded-xl bg-floor p-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setProfileCreator(headliner)}
                        className="text-left hover:underline"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-soft">Headliner</p>
                        <p className="font-bold">{headliner.name}</p>
                        <p className="text-xs text-soft">
                          {headlinerMeta.specialization} · {headlinerMeta.setup}
                        </p>
                      </button>
                      <div className="shrink-0 text-right">
                        <StarRating rating={headlinerMeta.rating} count={headlinerMeta.reviewCount} />
                        <div className="mt-1 flex justify-end">
                          <VerifiedBadge label="Verified" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Opening acts */}
                <div className="mt-3 space-y-1.5 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-soft">Opening acts</p>
                  {baseOpeners.length === 0 && acceptedOpeners.length === 0 ? (
                    <p className="text-xs text-soft">To be announced — scout currently interviewing.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {baseOpeners.map((op) => (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => setProfileCreator(op)}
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
                          {op.name} · Confirmed opener
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Scout slot note (separates Client CTA vs Artist CTA cleanly) */}
                {ev.scoutSlot && (
                  <div className="mt-4 rounded-lg border border-dashed border-ink/25 bg-floor/60 px-3 py-2.5 text-xs">
                    <p className="font-bold">
                      Open slot: {ev.scoutSlot.roleTitle}
                    </p>
                    <p className="mt-0.5 text-soft">
                      Scout: {ev.scoutSlot.scoutName} ({ev.scoutSlot.scoutTeam})
                    </p>
                    {isArtist && headliner ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPitchSheet(true);
                          setProfileCreator(headliner);
                        }}
                        className={`${textLink} mt-1 inline-block text-xs`}
                      >
                        Send pitch to scout →
                      </button>
                    ) : user && user.role !== "business" ? (
                      <Link href="/verify" className={`${textLink} mt-1 inline-block text-xs`}>
                        Are you an artist? Get verified to apply →
                      </Link>
                    ) : !user ? (
                      <Link href="/login?next=/verify" className={`${textLink} mt-1 inline-block text-xs`}>
                        Are you an artist? Log in to get verified →
                      </Link>
                    ) : null}
                  </div>
                )}

                {/* Ticket action */}
                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <span className="text-xs font-semibold text-soft tabular-nums">
                    {Math.max(1, ev.ticketsLeft - boughtCount)} tickets left
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTicketClick(ev)}
                    className={`${button.primary} min-h-10 px-5 text-sm`}
                  >
                    Buy ticket · {euro(ev.priceEur)}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Ticket Cart — guests can add tickets freely, must log in to pay */}
      {store.cart.length > 0 && (
        <section id="ticket-cart" className="mt-14 rounded-2xl border-2 border-ink bg-wall p-6 md:p-8" aria-labelledby="cart-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="cart-heading" className="display text-4xl">
                Ticket cart
              </h2>
              <p className="mt-1 text-sm text-soft">
                {user
                  ? "Ready to check out. Confirm payment to save your passes."
                  : "Your tickets are saved in your cart. Log in or create a free Client / Fan account to pay."}
              </p>
            </div>
            <p className="display text-4xl tabular-nums">
              {euro(store.cart.reduce((sum, item) => sum + item.quantity * item.priceEur, 0))}
            </p>
          </div>

          <ul className="mt-5 divide-y divide-line border-y border-line">
            {store.cart.map((item) => {
              const ev = EVENTS.find((e) => e.id === item.eventId);
              if (!ev) return null;
              return (
                <li key={item.eventId} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                  <div>
                    <p className="font-bold">
                      {item.quantity}× {ev.title}
                    </p>
                    <p className="text-xs text-soft">
                      {ev.date} · {ev.time} · {ev.venue}, {ev.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-bold tabular-nums">{euro(item.quantity * item.priceEur)}</span>
                    <button
                      type="button"
                      onClick={() => store.removeFromCart(item.eventId)}
                      className="text-xs font-semibold text-soft underline hover:text-alert"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => store.checkoutCart()}
                className={button.primary}
              >
                Pay &amp; confirm · {euro(store.cart.reduce((sum, item) => sum + item.quantity * item.priceEur, 0))}
              </button>
            ) : (
              <Link href="/login?next=/#ticket-cart" className={button.primary}>
                Log in to pay · {euro(store.cart.reduce((sum, item) => sum + item.quantity * item.priceEur, 0))}
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Purchased tickets wallet */}
      {store.tickets.length > 0 && (
        <section id="my-tickets" className="mt-14 rounded-2xl bg-floor p-6 md:p-8" aria-labelledby="tickets-heading">
          <h2 id="tickets-heading" className="display text-4xl">
            Your tickets
          </h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {store.tickets.map((t) => {
              const ev = EVENTS.find((e) => e.id === t.eventId);
              if (!ev) return null;
              return (
                <li key={t.id} className="rounded-xl bg-wall p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-bold text-key-deep">
                    <span>CONFIRMED · {t.id}</span>
                    <span>{t.quantity}× pass</span>
                  </div>
                  <p className="mt-2 font-bold">{ev.title}</p>
                  <p className="text-sm text-soft">
                    {ev.date} · {ev.time} · {ev.venue}, {ev.city}
                  </p>
                  <p className="mt-3 text-sm font-semibold tabular-nums">Paid {euro(t.totalEur)}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {ticketEvent && (
        <TicketSheet
          event={ticketEvent}
          signedIn={Boolean(user)}
          onClose={() => setTicketEvent(null)}
          onAddToCart={(qty) => {
            store.addToCart(ticketEvent.id, qty, ticketEvent.priceEur);
          }}
          onConfirm={(qty) => {
            store.buyTickets(ticketEvent.id, qty, ticketEvent.priceEur);
          }}
        />
      )}

      {profileCreator && (
        <ArtistProfileSheet
          creator={profileCreator}
          initialOpenPitch={openPitchSheet}
          onClose={() => {
            setProfileCreator(null);
            setOpenPitchSheet(false);
          }}
          onSelectEvent={(eventId) => {
            const ev = EVENTS.find((e) => e.id === eventId);
            if (ev) handleTicketClick(ev);
          }}
        />
      )}
    </div>
  );
}

function TicketSheet({
  event,
  signedIn,
  onClose,
  onAddToCart,
  onConfirm,
}: {
  event: EventItem;
  signedIn: boolean;
  onClose: () => void;
  onAddToCart: (qty: number) => void;
  onConfirm: (qty: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [qty, setQty] = useState(1);
  const [status, setStatus] = useState<"picking" | "added" | "paid">("picking");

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
              {event.date} · {event.time}
            </p>
            <h2 id="ticket-sheet-title" className="display mt-1 text-4xl">
              {event.title}
            </h2>
            <p className="mt-1 text-sm text-soft">
              {event.venue}, {event.city}
            </p>
          </div>
          <button
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-floor"
          >
            <CloseIcon />
          </button>
        </div>

        {status === "paid" ? (
          <div className="mt-8 rounded-2xl bg-key p-6">
            <p className="display text-4xl">You&apos;re in!</p>
            <p className="mt-2 leading-relaxed">
              {qty} ticket{qty === 1 ? "" : "s"} ({euro(qty * event.priceEur)}) saved to <strong>Your tickets</strong>.
              Show your pass code at the door from {event.doorsOpen}.
            </p>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className={`${button.ink} mt-6 w-full`}
            >
              Done
            </button>
          </div>
        ) : status === "added" ? (
          <div className="mt-8 rounded-2xl bg-floor p-6">
            <p className="display text-4xl">Added to cart</p>
            <p className="mt-2 leading-relaxed text-soft">
              {qty} ticket{qty === 1 ? "" : "s"} ({euro(qty * event.priceEur)}) added to your cart.{" "}
              {signedIn ? "You can keep browsing or pay from your cart." : "Log in whenever you're ready to pay."}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              {!signedIn && (
                <Link href="/login?next=/#ticket-cart" onClick={() => ref.current?.close()} className={`${button.primary} w-full`}>
                  Log in to pay · {euro(qty * event.priceEur)}
                </Link>
              )}
              <button type="button" onClick={() => ref.current?.close()} className={`${button.quiet} w-full`}>
                Keep browsing events
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-8 rounded-xl bg-floor p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold">General Admission</p>
                  <p className="text-sm text-soft">{euro(event.priceEur)} per ticket</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex size-10 items-center justify-center rounded-full border border-ink/25 bg-wall text-lg font-bold"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-lg font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase tickets"
                    onClick={() => setQty((q) => Math.min(6, q + 1))}
                    className="flex size-10 items-center justify-center rounded-full border border-ink/25 bg-wall text-lg font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
                <span className="text-sm font-semibold text-soft">Total</span>
                <span className="display text-4xl tabular-nums">{euro(qty * event.priceEur)}</span>
              </div>
            </div>

            <div className="mt-auto space-y-3 pt-8">
              {signedIn ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onConfirm(qty);
                      setStatus("paid");
                    }}
                    className={`${button.primary} w-full`}
                  >
                    Pay now · {euro(qty * event.priceEur)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(qty);
                      setStatus("added");
                    }}
                    className={`${button.quiet} w-full`}
                  >
                    Add to cart
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(qty);
                      setStatus("added");
                    }}
                    className={`${button.primary} w-full`}
                  >
                    Add {qty} ticket{qty === 1 ? "" : "s"} to cart · {euro(qty * event.priceEur)}
                  </button>
                  <p className="text-center text-xs text-soft">
                    You&apos;ll need to log in or sign up before completing payment.
                  </p>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
