"use client";

// The live vote, full screen, made for a projector.
// People in the room scan the code, log in, get a demo ticket and vote for an opening act.
// The numbers refresh every 3 seconds, and names get wider as their share of the votes grows.
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { EVENTS } from "@/data/events";
import { euro } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import { useStore } from "@/lib/store";
import { CloseIcon, textLink } from "./ui";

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

  // Drawn in the browser, so no other site is involved.
  useEffect(() => {
    if (!url.trim()) return;
    let active = true;
    QRCode.toDataURL(url.trim(), {
      width: 640,
      margin: 1,
      color: { dark: "#35102a", light: "#ffffff" },
    })
      .then((data) => {
        if (active) setQrDataUrl(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [url]);

  // Fresh numbers every 3 seconds while open.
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

  return (
    <dialog
      ref={ref}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-stage p-0 text-ink"
      aria-labelledby="live-qr-title"
      onClose={onClose}
    >
      <div className="mx-auto flex min-h-full max-w-[1500px] flex-col px-5 py-6 md:px-12 md:py-10">
        <div className="flex items-start justify-between gap-6">
          <h2 id="live-qr-title" className="display t1">
            {tr("Who should open the show?")}
          </h2>
          <button
            type="button"
            autoFocus
            onClick={() => ref.current?.close()}
            aria-label={tr("Close")}
            className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-white hover:bg-white/80"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="mt-8 grid flex-1 gap-x-16 gap-y-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <div>
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser as a data URL
              <img src={qrDataUrl} alt={tr("QR code for {url}", { url })} className="aspect-square w-full max-w-[22rem] bg-white p-4" />
            ) : (
              <div className="aspect-square w-full max-w-[22rem] bg-white" />
            )}
            <ol className="mt-5 list-decimal space-y-1 pl-6 text-lg leading-snug font-semibold">
              <li>{tr("Scan this with your phone and log in")}</li>
              <li>{tr("Get a demo ticket")}</li>
              <li>{tr("Vote for an opening act")}</li>
            </ol>
            <p className="mt-3">{tr("The organizer makes the final call.")}</p>
            <details className="mt-4">
              <summary className={`${textLink} inline-flex min-h-11 items-center`}>{tr("Change the link")}</summary>
              <label className="mt-2 block font-semibold">
                {tr("Address the code opens")}
                <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://your-app.vercel.app/events" className="field mt-1.5" />
                <span className="mt-1 block font-normal">{tr("Phones can't open localhost. Use the public address of the site.")}</span>
              </label>
            </details>
          </div>

          <div>
            <dl className="flex flex-wrap gap-x-14 gap-y-4">
              {(
                [
                  [tr("Votes"), store.totalVotes],
                  [tr("Tickets"), store.totalTickets],
                  [tr("Opening slots paid by brands"), sponsorshipCount],
                ] as const
              ).map(([name, n]) => (
                <div key={name} className="flex flex-col-reverse">
                  <dt className="font-semibold">{name}</dt>
                  <dd className="display t1 tabular-nums">{n}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 grid gap-x-12 gap-y-8 xl:grid-cols-2">
              {votingEvents.map((ev) => {
                const nominees = store.nomineesByEvent[ev.id] ?? [];
                const votes = nominees.reduce((s, n) => s + n.votes, 0);
                return (
                  <section key={ev.id} aria-label={ev.title} className="border-t-2 border-ink pt-3">
                    <p className="flex flex-wrap justify-between gap-x-4">
                      <strong>{ev.title}</strong>
                      <span>{plural(votes, "vote")}</span>
                    </p>
                    <ol className="mt-3 space-y-3">
                      {nominees.slice(0, 3).map((nom) => {
                        const share = votes > 0 ? nom.votes / votes : 0;
                        return (
                          <li key={nom.id}>
                            <p className="flex items-baseline justify-between gap-4">
                              <span className="display t3 by-fit min-w-0" style={{ ["--fit" as string]: votes > 0 ? share : 0.3 }}>
                                {nom.name}
                              </span>
                              <span className="font-semibold tabular-nums">{nom.votes}</span>
                            </p>
                            <div className="mt-1.5 h-3 bg-white" aria-hidden="true">
                              <div className="h-full origin-left bg-ink transition-transform duration-700 ease-out" style={{ transform: `scaleX(${share})` }} />
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                );
              })}
            </div>

            <ul className="mt-8 border-t-2 border-ink">
              {sponsoredEvents.map((ev) => {
                const sponsor = store.sponsorships[ev.id];
                return (
                  <li key={ev.id} className="flex flex-wrap justify-between gap-x-6 border-b border-ink/25 py-3">
                    <strong>{ev.title}</strong>
                    <span>
                      {sponsor
                        ? tr("{brand} pays the opening act {fee}", { brand: sponsor.brandName, fee: euro(sponsor.amountEur) })
                        : tr("Looking for a brand to pay {fee}", { fee: euro(ev.scoutSlot!.feeEur) })}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </dialog>
  );
}
