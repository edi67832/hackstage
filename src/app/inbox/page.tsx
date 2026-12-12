"use client";

// The creator's offers, newest first. New ones are marked until the creator opens them.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Status } from "@/components/CampaignBoard";
import { Shell } from "@/components/Shell";
import { Thumb, button, wrap } from "@/components/ui";
import { euro, shortDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getJson, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { SentOffer } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/vocab";

export default function InboxPage() {
  const { user, unread } = useSession();
  const store = useStore();
  const { lang } = store;
  const copy = t(lang).inbox;
  const [offers, setOffers] = useState<SentOffer[] | null>(null);
  const [error, setError] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyMsg, setReplyMsg] = useState("");
  const [replyFee, setReplyFee] = useState("");
  const isCreator = user?.role === "creator";

  const creatorId = store.verifiedProfile?.id ?? user?.id ?? "creator";
  const creatorName = store.verifiedProfile?.name ?? user?.username ?? "Verified Creator";
  const creatorHandle = store.verifiedProfile?.handle ?? `@${user?.username ?? "creator"}`;

  // Reload when the notification count changes, so a new offer appears on its own.
  useEffect(() => {
    if (!isCreator) return;
    getJson<{ offers: SentOffer[] }>("/api/creator/offers")
      .then(({ offers }) => setOffers(offers))
      .catch((e) => setError(e instanceof Error ? e.message : copy.loadError));
  }, [isCreator, unread, copy.loadError]);

  const first = user?.username.split(/[._-]/)[0] ?? "";
  const firstName = first.charAt(0).toUpperCase() + first.slice(1);

  return (
    <Shell current="inbox" role="creator">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h1 className="display text-[clamp(3.4rem,7vw,6.5rem)]">
            {unread > 0 ? copy.newOffers(firstName, unread) : copy.title}
          </h1>
          {user?.creatorId && <Thumb id={user.creatorId} className="size-20 md:size-24" />}
        </div>
        <p className="mt-5 max-w-[58ch] leading-relaxed text-soft">
          {copy.intro}
        </p>

        {/* Public Business Campaigns — any creator can view and reply even if not privately selected */}
        <section className="mt-10" aria-labelledby="open-campaigns-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 id="open-campaigns-heading" className="display text-4xl">
                Public business campaigns ({store.publicAnnouncements.length})
              </h2>
              <p className="mt-1 text-sm text-soft">
                Open announcements from businesses. You can reply to any of them even if you weren&apos;t privately
                invited.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {store.publicAnnouncements.map((ann) => {
              const myReply = ann.creatorResponses.find((r) => r.creatorId === creatorId);
              const isOpen = replyingTo === ann.id;
              const perCreator = Math.round(ann.brief.budget / Math.max(1, ann.brief.creatorsWanted));

              return (
                <article key={ann.id} className="flex flex-col rounded-2xl border border-line bg-wall p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-soft">
                        {ann.brief.brand} · Posted {ann.postedAt}
                      </p>
                      <h3 className="display mt-1 text-3xl">{ann.brief.product}</h3>
                    </div>
                    <div className="text-right">
                      <p className="display text-3xl tabular-nums">{euro(ann.brief.budget)}</p>
                      <p className="text-xs text-soft">~{euro(perCreator)} / creator</p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-soft">{ann.description}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                    {ann.brief.platforms.map((p) => (
                      <span key={p} className="rounded-full bg-floor px-2.5 py-0.5 font-semibold">
                        {PLATFORM_LABEL[p]}
                      </span>
                    ))}
                    {ann.brief.vibe.map((v) => (
                      <span key={v} className="rounded-full border border-line px-2.5 py-0.5 capitalize text-soft">
                        {v}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto pt-4">
                    {myReply ? (
                      <div className="rounded-xl bg-key/25 p-3 text-xs">
                        <p className="font-bold">
                          Reply sent ({euro(myReply.proposedFee)}) · {myReply.sentAt}
                        </p>
                        <p className="mt-1 text-ink/80">&ldquo;{myReply.message}&rdquo;</p>
                      </div>
                    ) : isOpen ? (
                      <form
                        className="space-y-2.5"
                        onSubmit={(e) => {
                          e.preventDefault();
                          store.respondToAnnouncement(ann.id, {
                            creatorId,
                            creatorName,
                            creatorHandle,
                            message: replyMsg.trim(),
                            proposedFee: Math.max(50, Number(replyFee) || perCreator),
                          });
                          setReplyingTo(null);
                          setReplyMsg("");
                          setReplyFee("");
                        }}
                      >
                        <textarea
                          required
                          rows={2}
                          value={replyMsg}
                          onChange={(e) => setReplyMsg(e.target.value)}
                          placeholder={`Pitch ${ann.brief.brand} on how you'd promote ${ann.brief.product}...`}
                          className="block w-full resize-none rounded-lg border border-ink/25 p-2.5 text-xs focus:border-ink focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="flex items-center gap-1.5 text-xs font-semibold">
                            Fee (€)
                            <input
                              type="number"
                              min={50}
                              value={replyFee}
                              onChange={(e) => setReplyFee(e.target.value)}
                              className="w-20 rounded-md border border-ink/25 px-2 py-1 text-xs"
                            />
                          </label>
                          <button type="submit" className={`${button.primary} min-h-9 flex-1 px-3 text-xs`}>
                            Send reply
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyingTo(null)}
                            className={`${button.quiet} min-h-9 px-3 text-xs`}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingTo(ann.id);
                          setReplyFee(String(store.verifiedProfile?.fee ?? perCreator));
                          setReplyMsg(
                            `Hi ${ann.brief.brand}, I'm ${creatorName} (${creatorHandle}). I saw your public campaign for ${ann.brief.product} and my crowd fits it really well — I'd love to collaborate!`,
                          );
                        }}
                        className={`${button.primary} min-h-10 w-full text-xs`}
                      >
                        Reply to this campaign
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <h2 className="display mt-14 text-4xl">Direct offers</h2>
        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {error}
          </p>
        )}
        {!offers && !error && <div role="status" className="mt-8 h-40 animate-pulse rounded-xl bg-floor" />}

        {offers && offers.length === 0 && (
          <div className="mt-10 max-w-[50ch] rounded-xl bg-floor p-6 md:p-8">
            <p className="display text-4xl">{copy.emptyTitle}</p>
            <p className="mt-3 leading-relaxed text-soft">
              {copy.emptyBody}
            </p>
          </div>
        )}

        {offers && offers.length > 0 && (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {offers.map((o) => (
              <li key={o.id}>
                <Link href={`/inbox/${o.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-4 py-5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm text-soft">
                      {!o.seenByCreator && <span className="size-2.5 rounded-full bg-alert" aria-label={copy.new} />}
                      {shortDate(o.createdAt, lang)} · {copy.postBy(o.offer.postBy)}
                    </p>
                    <h2 className={`mt-1 text-xl group-hover:underline md:text-2xl ${o.seenByCreator ? "font-semibold" : "font-extrabold"}`}>
                      {copy.wantsYou(o.brand, o.product)}
                    </h2>
                    <div className="mt-2 text-sm">
                      <Status status={o.status} />
                    </div>
                  </div>
                  <p className="display text-5xl md:text-6xl">{euro(o.offer.fee)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}
