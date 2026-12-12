"use client";

// Screen 3: the same offer, seen from the creator's own phone.
// Light paper theme on purpose: it's a different person's screen.
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, button, euro } from "@/components/ui";
import { getCreator } from "@/data/creators";
import { post, useStore, type Answer } from "@/lib/store";
import type { Offer } from "@/lib/types";

export function OfferScreen() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const router = useRouter();
  const creator = getCreator(id);
  const offer = store.offers[id];
  const answer = store.answers[id];
  const [error, setError] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!store.ready) return;
    if (!store.brief || !creator) {
      router.replace("/");
      return;
    }
    if (offer) return;
    let cancelled = false;
    post<{ offer: Offer }>("/api/offer", { brief: store.brief, creatorId: id })
      .then(({ offer }) => !cancelled && store.update({ offers: { ...store.offers, [id]: offer } }))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Couldn't load the offer."));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch once per creator
  }, [store.ready, id, offer]);

  if (!store.brief || !creator) return null;
  const brief = store.brief;
  const firstName = creator.name.split(" ")[0];

  function answerWith(a: Answer) {
    store.update({ answers: { ...store.answers, [id]: a } });
    setSuggesting(false);
  }

  function clearAnswer() {
    const rest = { ...store.answers };
    delete rest[id];
    store.update({ answers: rest });
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pb-10">
        <div className="flex items-center justify-between pt-6 text-sm">
          <Link href="/lineup" className="font-medium text-ink-soft underline-offset-4 hover:underline">
            Back to the lineup
          </Link>
          <span className="flex items-center gap-2 text-ink-soft">
            <Avatar creator={creator} size={24} />
            {firstName}&apos;s phone
          </span>
        </div>

        <p className="mt-10 text-ink-soft">New offer from {brief.brand}</p>

        {!offer && !error && (
          <p className="mt-10 text-ink-soft" role="status">
            Opening the offer…
          </p>
        )}
        {error && (
          <p className="mt-10 text-pink" role="alert">
            {error}
          </p>
        )}

        {offer && (
          <>
            <p className="font-display mt-1 text-[5rem] leading-[0.85] font-black">{euro(offer.fee)}</p>
            <Fairness offer={offer} usual={creator.fee} />

            <p className="mt-8 text-lg leading-relaxed">{offer.pitch}</p>

            <h2 className="font-display mt-8 text-2xl font-extrabold uppercase">Ideas to start from</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {offer.ideas.map((idea) => (
                <li key={idea} className="rounded-2xl bg-white px-4 py-3 leading-snug shadow-[0_1px_0_rgb(29_20_82/0.08)]">
                  {idea}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-ink-soft">Your style, your call. Change any of these.</p>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-ink/15 pt-4 text-sm">
              <div>
                <dt className="text-ink-soft">They&apos;re asking for</dt>
                <dd className="mt-1 font-semibold">{offer.deliverables.join(", ")}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Post by</dt>
                <dd className="mt-1 font-semibold">{offer.postBy}</dd>
              </div>
            </dl>

            <div className="mt-auto pt-10" aria-live="polite">
              {answer ? (
                <AnswerNote answer={answer} brand={brief.brand} onUndo={clearAnswer} />
              ) : suggesting ? (
                <div className="flex flex-col gap-3">
                  <label htmlFor="note" className="text-sm font-medium">
                    What would you change?
                  </label>
                  <textarea
                    id="note"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="I'd rather film it at my own set, not on the main stage."
                    className="w-full resize-none rounded-2xl border border-ink/20 bg-white p-3 text-ink placeholder:text-ink-soft/70"
                  />
                  <div className="flex gap-3">
                    <button className={`${button.ink} flex-1`} onClick={() => answerWith("suggested")}>
                      Send suggestion
                    </button>
                    <button className={`${button.inkQuiet} flex-1`} onClick={() => setSuggesting(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <button className={`${button.ink} w-full`} onClick={() => answerWith("accepted")}>
                    Accept offer
                  </button>
                  <div className="flex gap-3">
                    <button className={`${button.inkQuiet} flex-1 px-3 text-sm`} onClick={() => setSuggesting(true)}>
                      Suggest a change
                    </button>
                    <button className={`${button.inkQuiet} flex-1 px-3 text-sm`} onClick={() => answerWith("declined")}>
                      Decline
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function Fairness({ offer, usual }: { offer: Offer; usual: number }) {
  if (offer.fairness === "below") {
    return (
      <p className="mt-3 inline-flex w-max rounded-full bg-sun px-3 py-1 text-sm font-semibold text-ink">
        {euro(usual - offer.fee)} below your usual {euro(usual)}
      </p>
    );
  }
  return (
    <p className="mt-3 inline-flex w-max rounded-full bg-mint px-3 py-1 text-sm font-semibold text-ink">
      {offer.fairness === "above" ? `Above your usual ${euro(usual)}` : "Matches your usual rate"}
    </p>
  );
}

function AnswerNote({ answer, brand, onUndo }: { answer: Answer; brand: string; onUndo: () => void }) {
  const text = {
    accepted: `You're in. ${brand} has your yes.`,
    suggested: `Suggestion sent. ${brand} will reply here.`,
    declined: `Declined. ${brand} won't ask again for this launch.`,
  }[answer];
  return (
    <div className="rounded-3xl bg-ink p-5 text-paper">
      <p className="font-display text-3xl leading-tight font-extrabold">{text}</p>
      <button className="mt-3 text-sm text-haze underline-offset-4 hover:underline" onClick={onUndo}>
        Change my answer
      </button>
    </div>
  );
}
