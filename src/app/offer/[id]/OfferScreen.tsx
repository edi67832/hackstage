"use client";

// The creator's side: one offer, what it pays, and a real choice.
// The page stands on this creator's own backdrop colour, because it's their space.
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Figure, paperOf } from "@/components/Portrait";
import { Thumb, button, textLink } from "@/components/ui";
import { getCreator } from "@/data/creators";
import { euro } from "@/lib/format";
import { post, useStore, type Answer } from "@/lib/store";
import type { Offer } from "@/lib/types";

export function OfferScreen() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const router = useRouter();
  const creator = getCreator(id);
  const { brief, picked } = store;
  const offer = store.offers[id];
  const answer = store.answers[id];
  const [error, setError] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [note, setNote] = useState("");
  const actions = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!store.ready) return;
    if (!brief || !creator) {
      router.replace("/studio/brief");
      return;
    }
    if (offer) return;
    let cancelled = false;
    post<{ offer: Offer }>("/api/offer", { brief, creatorId: id })
      .then(({ offer }) => !cancelled && store.update({ offers: { ...store.offers, [id]: offer } }))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "We couldn't load this offer."));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch once per creator
  }, [store.ready, id, offer]);

  if (!brief || !creator) return <div className="min-h-dvh bg-floor" />;
  const firstName = creator.name.split(" ")[0];

  function answerWith(a: Answer) {
    store.update({
      answers: { ...store.answers, [id]: a },
      notes: { ...store.notes, [id]: a === "suggested" ? note.trim() : "" },
    });
    setSuggesting(false);
    // The reply is taller than the buttons it replaces: keep all of it in view.
    requestAnimationFrame(() => actions.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  function clearAnswer() {
    const rest = { ...store.answers };
    delete rest[id];
    store.update({ answers: rest });
  }

  const others = picked.includes(id) ? picked : [id, ...picked];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" style={{ background: paperOf(id) }}>
      {/* Their side of the studio */}
      <aside className="flex flex-col lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center justify-between gap-4 px-5 pt-4 md:px-10 md:pt-6">
          <Link href="/casting" className={`${textLink} inline-flex min-h-11 items-center decoration-ink/40`}>
            Back to casting
          </Link>
          <nav aria-label="See it as another creator" className="flex gap-1.5">
            {others.map((o) => (
              <Link
                key={o}
                href={`/offer/${o}`}
                aria-label={`${getCreator(o)?.name}'s offer`}
                aria-current={o === id ? "page" : undefined}
                className="rounded-md outline-2 -outline-offset-2 outline-transparent aria-[current=page]:outline-[3px] aria-[current=page]:outline-offset-0 aria-[current=page]:outline-ink"
              >
                <Thumb id={o} className="size-11" />
              </Link>
            ))}
          </nav>
        </div>
        <p className="display px-5 pt-6 text-[clamp(3.2rem,6.4vw,6.2rem)] max-lg:pb-4 md:px-10 lg:pt-10">
          {firstName}, you&apos;ve got an offer
        </p>
        <div className="relative h-[52vw] max-h-80 min-h-0 lg:h-auto lg:max-h-none lg:flex-1">
          <Figure id={id} className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </aside>

      <main className="flex flex-col bg-wall px-5 pt-8 pb-8 md:px-10 lg:px-16 lg:pt-16">
        <div className="mx-auto flex w-full max-w-[620px] flex-1 flex-col">
          <h1 className="text-lg">
            <span className="font-bold">{brief.brand}</span> wants you for {brief.product}
          </h1>

          {!offer && !error && (
            <div role="status" className="mt-6">
              <span className="sr-only">Opening the offer</span>
              <div className="h-24 w-56 animate-pulse rounded-md bg-floor" />
              <div className="mt-6 h-32 animate-pulse rounded-md bg-floor" />
            </div>
          )}
          {error && (
            <p className="mt-6 font-semibold text-alert" role="alert">
              {error} Reload the page to try again.
            </p>
          )}

          {offer && (
            <>
              <p className="display mt-5 text-[clamp(5.5rem,11vw,8.5rem)]">{euro(offer.fee)}</p>
              <p className="mt-4 font-semibold">
                {offer.fairness === "below"
                  ? `That's ${euro(creator.fee - offer.fee)} below your usual ${euro(creator.fee)}. You can ask for more.`
                  : offer.fairness === "above"
                    ? `That's above your usual ${euro(creator.fee)}.`
                    : "That's your usual fee, in full."}
              </p>

              <blockquote className="mt-8 text-xl leading-relaxed">{offer.pitch}</blockquote>

              <dl className="mt-8 grid grid-cols-2 gap-5 border-y border-line py-5">
                <div>
                  <dt className="text-sm text-soft">What you&apos;d make</dt>
                  <dd className="mt-0.5 font-semibold">{offer.deliverables.join(" and ")}</dd>
                </div>
                <div>
                  <dt className="text-sm text-soft">Post by</dt>
                  <dd className="mt-0.5 font-semibold">{offer.postBy}</dd>
                </div>
              </dl>

              <h2 className="mt-8 text-lg font-bold">Ideas in your style</h2>
              <ul className="mt-3 space-y-2">
                {offer.ideas.map((idea) => (
                  <li key={idea} className="rounded-md bg-floor px-4 py-3 leading-snug">
                    {idea}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-soft">Use one, change one or bring your own.</p>

              <div ref={actions} className="sticky bottom-0 -mx-5 mt-auto bg-wall px-5 pt-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-lg:border-t max-lg:border-line max-lg:pt-3 md:-mx-10 md:px-10 lg:static lg:mx-0 lg:px-0 lg:pt-10 max-lg:mt-8" aria-live="polite">
                {answer ? (
                  <AnswerNote answer={answer} brand={brief.brand} note={store.notes[id]} onUndo={clearAnswer} />
                ) : suggesting ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      answerWith("suggested");
                    }}
                  >
                    <label htmlFor="note" className="font-bold">
                      What would you change?
                    </label>
                    <textarea
                      id="note"
                      rows={3}
                      required
                      autoFocus
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="I'd rather film it at my own set, not on the main stage."
                      className="mt-2 block w-full resize-none rounded-md border-[1.5px] border-ink/25 p-3 text-base placeholder:text-soft/80 focus:border-ink focus:outline-none"
                    />
                    <div className="mt-3 flex gap-3">
                      <button className={`${button.primary} flex-1 px-3`}>Send suggestion</button>
                      <button type="button" className={`${button.quiet} px-5`} onClick={() => setSuggesting(false)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-[1.5fr_1fr] gap-3 sm:grid-cols-[1.4fr_1fr_auto]">
                    <button className={`${button.primary} max-sm:col-span-2`} onClick={() => answerWith("accepted")}>
                      Accept offer
                    </button>
                    <button className={`${button.quiet} px-3 whitespace-nowrap`} onClick={() => setSuggesting(true)}>
                      Suggest a change
                    </button>
                    <button className={`${button.quiet} px-5`} onClick={() => answerWith("declined")}>
                      Decline
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function AnswerNote({ answer, brand, note, onUndo }: { answer: Answer; brand: string; note?: string; onUndo: () => void }) {
  const [title, text] = {
    accepted: ["Offer accepted", `${brand} can see your yes in their campaign plan.`],
    suggested: ["Suggestion sent", note ? `You wrote: “${note}”` : `${brand} can see it in their campaign plan.`],
    declined: ["Offer declined", `${brand} will look for someone else.`],
  }[answer];
  return (
    <div className={`rounded-xl p-5 ${answer === "accepted" ? "bg-key" : "bg-floor"}`}>
      <p className="display text-4xl">{title}</p>
      <p className="mt-2 leading-snug">{text}</p>
      <div className="mt-3 flex flex-wrap gap-x-6">
        <Link href="/campaign" className={`${textLink} inline-flex min-h-11 items-center`}>
          See the campaign
        </Link>
        <button className={`${textLink} min-h-11`} onClick={onUndo}>
          Change my answer
        </button>
      </div>
    </div>
  );
}
