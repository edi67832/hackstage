"use client";

// Projector-friendly Live Stage QR modal for interactive HackStage demos:
// Judges scan the QR on their phones -> log in -> claim a demo ticket -> vote for an opening act,
// while this modal polls Supabase every 3 seconds and updates the live leaderboard in real time.
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { EVENTS } from "@/data/events";
import { euro } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import { useStore } from "@/lib/store";
import { CloseIcon } from "./ui";

export function LiveStageQrModal({ onClose }: { onClose: () => void }) {
  const { tr, plural } = usePhrases();
  const store = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState(() => (typeof window !== "undefined" ? `${window.location.origin}/events` : ""));
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // Generate crisp client-side QR code (100% CSP-safe data URL)
  useEffect(() => {
    if (!url.trim()) return;
    let active = true;
    QRCode.toDataURL(url.trim(), {
      width: 320,
      margin: 2,
      color: { dark: "#111111", light: "#ffffff" },
    })
      .then((data) => {
        if (active) setQrDataUrl(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [url]);

  // Poll live Supabase telemetry every 3 seconds while open
  useEffect(() => {
    store.refreshLive();
    const id = setInterval(() => {
      store.refreshLive();
    }, 3000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- store.refreshLive is stable
  }, [store.refreshLive]);

  const votingEvents = EVENTS.filter((e) => e.scoutSlot?.slotMode === "voting");
  const sponsoredEvents = EVENTS.filter((e) => e.scoutSlot?.slotMode === "sponsored");
  const sponsorshipCount = Object.keys(store.sponsorships).length;
  const totalSponsoredEur = Object.values(store.sponsorships).reduce((sum, s) => sum + s.amountEur, 0);

  return (
    <dialog
      ref={ref}
      className="m-auto w-[min(96vw,56rem)] max-h-[92vh] overflow-y-auto rounded-3xl border border-line bg-wall p-0 text-ink shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-xs"
      aria-labelledby="live-qr-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="p-6 md:p-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-key px-3 py-1 text-xs font-bold text-ink">
              <span className="size-2 animate-pulse rounded-full bg-ink" aria-hidden="true" />
              {tr("LIVE STAGE DEMO · SYNCING WITH SUPABASE")}
            </div>
            <h2 id="live-qr-title" className="display mt-2 text-4xl md:text-5xl">
              {tr("Scan & back the opening act live")}
            </h2>
            <p className="mt-1 text-sm text-soft">
              {tr("1. Scan the QR on your phone and log in · 2. Grab a demo ticket · 3. Back a local artist to advise the organizer (final decision stays with the concert organizer & scout).").replace(" and log in", "").replace(" și conectează-te", "")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label={tr("Close")}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-floor hover:bg-line"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Main 2-column projector layout */}
        <div className="mt-6 grid gap-6 md:grid-cols-[17rem_1fr]">
          {/* Left: QR Code + Editable URL */}
          <div className="flex flex-col items-center rounded-2xl border border-line bg-floor p-5 text-center">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- client-generated data URL QR
              <img
                src={qrDataUrl}
                alt={tr("QR code for {url}", { url })}
                className="size-56 rounded-xl border border-line bg-white p-2 shadow-xs"
              />
            ) : (
              <div className="size-56 animate-pulse rounded-xl bg-wall" />
            )}

            <label className="mt-4 block w-full text-left text-[11px] font-bold uppercase tracking-wide text-soft">
              {tr("Public / LAN URL for phones")}
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-app.vercel.app/events"
                className="mt-1 block w-full rounded-lg border border-ink/20 bg-wall px-2.5 py-1.5 font-mono text-xs font-normal text-ink focus:border-ink focus:outline-none"
              />
            </label>
            <p className="mt-1.5 text-[11px] leading-snug text-soft">
              {tr("Tip: paste your Vercel URL or local Wi-Fi IP so judges on their phones can connect.")}
            </p>
          </div>

          {/* Right: Live Telemetry + Real-time Opener Leaderboard */}
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-floor p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-soft">{tr("Tickets claimed")}</p>
                <p className="display mt-1 text-4xl tabular-nums">{store.totalTickets}</p>
              </div>
              <div className="rounded-xl bg-key/40 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink/75">{tr("Verified votes")}</p>
                <p className="display mt-1 text-4xl tabular-nums">{store.totalVotes}</p>
              </div>
              <div className="rounded-xl bg-floor p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-soft">{tr("Slots funded")}</p>
                <p className="display mt-1 text-4xl tabular-nums">
                  {sponsorshipCount}
                  {totalSponsoredEur > 0 && (
                    <span className="ml-1.5 text-base font-bold text-key-deep">{euro(totalSponsoredEur)}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-wall p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-soft">
                {tr("Fan-Voted Venues · Organizer Decides Final Opener")}
              </p>
              <div className="mt-3 space-y-3">
                {votingEvents.map((ev) => {
                  const nominees = store.nomineesByEvent[ev.id] ?? [];
                  const eventTotal = nominees.reduce((s, n) => s + n.votes, 0);
                  const leader = nominees[0];
                  const ticketsBought = store.eventTicketCounts[ev.id] ?? 0;

                  return (
                    <div key={ev.id} className="rounded-xl bg-floor/70 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold">
                          {ev.title} <span className="font-normal text-soft">· {ev.venue}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-soft">
                          {plural(ticketsBought, "ticket")} · {plural(eventTotal, "vote")}
                        </span>
                      </div>
                      {leader && (
                        <div className="mt-2 space-y-1.5">
                          {nominees.slice(0, 3).map((nom, idx) => {
                            const pct = eventTotal > 0 ? Math.round((nom.votes / eventTotal) * 100) : 0;
                            return (
                              <div key={nom.id} className="text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className={idx === 0 && nom.votes > 0 ? "font-bold text-ink" : "text-soft"}>
                                    {idx === 0 && nom.votes > 0 ? "★ " : ""}
                                    {nom.name}
                                    {nom.fromStudio && (
                                      <span className="ml-1.5 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">
                                        {tr("Studio Pitch")}
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-semibold tabular-nums">
                                    {nom.votes} ({pct}%)
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
                                  <div
                                    className="h-full rounded-full bg-ink transition-[width] duration-500 ease-out"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 text-xs font-bold uppercase tracking-wide text-soft">
                {tr("Brand-Sponsored Venues")}
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {sponsoredEvents.map((ev) => {
                  const sponsor = store.sponsorships[ev.id];
                  const ticketsBought = store.eventTicketCounts[ev.id] ?? 0;
                  return (
                    <div key={ev.id} className="rounded-xl bg-floor/70 p-3 text-xs">
                      <p className="font-bold">{ev.title}</p>
                      <p className="text-soft">
                        {ev.venue} · {plural(ticketsBought, "ticket")}
                      </p>
                      <p className="mt-1.5">
                        {sponsor ? (
                          <span className="inline-block rounded-full bg-key px-2.5 py-0.5 font-bold text-ink">
                            {tr("Funded by {brand}", { brand: sponsor.brandName })} · {euro(sponsor.amountEur)}
                          </span>
                        ) : (
                          <span className="text-soft">{tr("Open for brand sponsorship")} ({euro(ev.scoutSlot!.feeEur)})</span>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
