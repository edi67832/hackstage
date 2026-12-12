"use client";

// The creator's side: one offer, what it pays, and a real choice.
// The page stands on this creator's own backdrop colour, because it's their space.
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Figure, paperOf } from "@/components/Portrait";
import { button, textLink } from "@/components/ui";
import { euro } from "@/lib/format";
import { getJson, useRequireRole, useSession } from "@/lib/session";
import { post } from "@/lib/store";
import type { Creator, OfferStatus, Platform, SentOffer } from "@/lib/types";
import { PLATFORMS, PLATFORM_LABEL } from "@/lib/vocab";

export function OfferScreen() {
  const { id } = useParams<{ id: string }>();
  const user = useRequireRole("creator");
  const { refresh } = useSession();
  const [sent, setSent] = useState<SentOffer | null>(null);
  const [creator, setCreator] = useState<Creator | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [note, setNote] = useState("");
  const actions = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    getJson<{ offer: SentOffer; creator: Creator }>(`/api/creator/offers/${id}`)
      .then(({ offer, creator }) => {
        setSent(offer);
        setCreator(creator);
        refresh(); // opening it marked the offer as read
        // Coming from the dashboard's "Mark as posted": jump to the form once it's on the page.
        if (location.hash) requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth" }));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "We couldn't load this offer."));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per offer
  }, [Boolean(user), id]);

  if (!user) return <div className="min-h-dvh bg-floor" />;
  if (error && !sent) {
    return (
      <div className="min-h-dvh bg-floor px-5 py-12 md:px-10" role="alert">
        <p className="text-lg font-bold">{error}</p>
        <Link href="/inbox" className={`${textLink} mt-4 inline-flex min-h-11 items-center`}>
          Back to your offers
        </Link>
      </div>
    );
  }
  if (!sent || !creator) return <div className="min-h-dvh animate-pulse bg-floor" role="status" />;

  const offer = sent.offer;
  const firstName = creator.name.split(" ")[0];

  async function answerWith(status: OfferStatus) {
    setSaving(true);
    setError("");
    try {
      const { offer } = await post<{ offer: SentOffer }>(`/api/creator/offers/${id}`, { answer: status, note: note.trim() });
      setSent(offer);
      setSuggesting(false);
      // The reply is taller than the buttons it replaces: keep all of it in view.
      requestAnimationFrame(() => actions.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't save your answer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" style={{ background: paperOf(creator.id) }}>
      {/* Their side of the studio */}
      <aside className="flex flex-col lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center justify-between gap-4 px-5 pt-4 md:px-10 md:pt-6">
          <Link href="/inbox" className={`${textLink} inline-flex min-h-11 items-center decoration-ink/40`}>
            Back to your offers
          </Link>
        </div>
        <p className="display px-5 pt-6 text-[clamp(3.2rem,6.4vw,6.2rem)] max-lg:pb-4 md:px-10 lg:pt-10">
          {firstName}, you&apos;ve got an offer
        </p>
        <div className="relative h-[52vw] max-h-80 min-h-0 lg:h-auto lg:max-h-none lg:flex-1">
          <Figure id={creator.id} className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </aside>

      <main className="flex flex-col bg-wall px-5 pt-8 pb-8 md:px-10 lg:px-16 lg:pt-16">
        <div className="mx-auto flex w-full max-w-[620px] flex-1 flex-col">
          <h1 className="text-lg">
            <span className="font-bold">{sent.brand}</span> wants you for {sent.product}
          </h1>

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

          <div
            ref={actions}
            // Pinned to the bottom on phones only while the buttons are waiting for an answer.
            className={`${sent.status === "pending" ? "sticky bottom-0 max-lg:border-t max-lg:border-line max-lg:pt-3" : ""} -mx-5 mt-auto bg-wall px-5 pt-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-lg:mt-8 md:-mx-10 md:px-10 lg:static lg:mx-0 lg:px-0 lg:pt-10`}
            aria-live="polite"
          >
            {error && (
              <p role="alert" className="mb-3 font-semibold text-alert">
                {error}
              </p>
            )}
            {sent.status !== "pending" ? (
              <>
                <AnswerNote status={sent.status} brand={sent.brand} note={sent.note} busy={saving} locked={Boolean(sent.post)} onUndo={() => answerWith("pending")} />
                {sent.status === "accepted" && <PostForm sent={sent} creator={creator} onSaved={setSent} />}
              </>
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
                  <button className={`${button.primary} flex-1 px-3`} disabled={saving || !note.trim()}>
                    Send suggestion
                  </button>
                  <button type="button" className={`${button.quiet} px-5`} onClick={() => setSuggesting(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-[1.5fr_1fr] gap-3 sm:grid-cols-[1.4fr_1fr_auto]">
                <button className={`${button.primary} max-sm:col-span-2`} disabled={saving} onClick={() => answerWith("accepted")}>
                  Accept offer
                </button>
                <button className={`${button.quiet} px-3 whitespace-nowrap`} disabled={saving} onClick={() => setSuggesting(true)}>
                  Suggest a change
                </button>
                <button className={`${button.quiet} px-5`} disabled={saving} onClick={() => answerWith("declined")}>
                  Decline
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

/** After accepting: the link to the live post and its views. Saving it the first time counts the fee as earned. */
function PostForm({ sent, creator, onSaved }: { sent: SentOffer; creator: Creator; onSaved: (o: SentOffer) => void }) {
  const [platform, setPlatform] = useState<Platform>(sent.post?.platform ?? creator.platforms[0] ?? "tiktok");
  const [url, setUrl] = useState(sent.post?.url ?? "");
  const [views, setViews] = useState(sent.post ? String(sent.post.views) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const field = "mt-1.5 block w-full rounded-md border-[1.5px] border-ink/25 bg-wall px-3 py-2.5 text-base hover:border-ink focus:border-ink focus:outline-none";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const { offer } = await post<{ offer: SentOffer }>(`/api/creator/offers/${sent.id}/post`, { platform, url, views: Number(views) });
      onSaved(offer);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't save it.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id="post" onSubmit={save} className="mt-4 scroll-mt-6 rounded-xl border-[1.5px] border-ink p-5">
      <h2 className="font-bold">{sent.post ? "Your post" : "Posted it? Add the link"}</h2>
      <p className="mt-1 text-sm text-soft">
        {sent.post
          ? `Live since ${new Date(sent.post.postedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}. Update the views whenever you like.`
          : `Once it's live, the ${euro(sent.offer.fee)} counts as earned on your dashboard.`}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[9rem_1fr]">
        <label className="block text-sm font-semibold">
          Platform
          <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} className={field}>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {PLATFORM_LABEL[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Link to the post
          <input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.tiktok.com/@you/video/…" className={field} />
        </label>
      </div>
      <label className="mt-3 block text-sm font-semibold">
        Views so far
        <input type="number" inputMode="numeric" min={0} required value={views} onChange={(e) => setViews(e.target.value)} className={`${field} sm:w-48`} />
      </label>
      {error && (
        <p role="alert" className="mt-3 font-semibold text-alert">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button className={button.primary} disabled={busy}>
          {busy ? "Saving…" : sent.post ? "Update views" : "Mark as posted"}
        </button>
        {saved && (
          <p role="status" className="font-semibold text-key-deep">
            Saved
          </p>
        )}
        {sent.post && (
          <a href={sent.post.url} target="_blank" rel="noopener noreferrer" className={`${textLink} text-sm`}>
            Open the post
          </a>
        )}
      </div>
    </form>
  );
}

function AnswerNote({
  status,
  brand,
  note,
  busy,
  locked,
  onUndo,
}: {
  status: OfferStatus;
  brand: string;
  note: string;
  busy: boolean;
  locked: boolean;
  onUndo: () => void;
}) {
  const [title, text] = {
    accepted: locked ? ["Posted", `${brand} paid for this one, and its views count on both dashboards.`] : ["Offer accepted", `${brand} can see your yes in their campaign.`],
    suggested: ["Suggestion sent", note ? `You wrote: “${note}”` : `${brand} can see it in their campaign.`],
    declined: ["Offer declined", `${brand} will look for someone else.`],
    pending: ["", ""],
  }[status];
  return (
    <div className={`rounded-xl p-5 ${status === "accepted" ? "bg-key" : "bg-floor"}`}>
      <p className="display text-4xl">{title}</p>
      <p className="mt-2 leading-snug">{text}</p>
      <div className="mt-3 flex flex-wrap gap-x-6">
        <Link href="/inbox" className={`${textLink} inline-flex min-h-11 items-center`}>
          Back to your offers
        </Link>
        {!locked && (
          <button className={`${textLink} min-h-11`} onClick={onUndo} disabled={busy}>
            Change my answer
          </button>
        )}
      </div>
    </div>
  );
}
