"use client";

// Shown right below the Brief form on the Business side:
// Lists published public announcements, artist replies, and "Artists that might be interested"
// with an inline private message option ("Hey, can you help us promote this?").
import { useState } from "react";
import { getArtistMeta } from "@/data/artists-meta";
import { CREATORS } from "@/data/creators";
import { euro, formatFollowers } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import { CUT_LINE, matchCreators } from "@/lib/scoring";
import { useStore } from "@/lib/store";
import type { Match } from "@/lib/types";
import { FitSummarySheet } from "./FitSummarySheet";
import { Thumb, VerifiedBadge, button, wrap } from "./ui";

export function PublicAnnouncementBoard() {
  const { tr, rich, say, day, plural } = usePhrases();
  const store = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messagingKey, setMessagingKey] = useState<string | null>(null);
  const [draftMsg, setDraftMsg] = useState("");
  const [fitTarget, setFitTarget] = useState<Match | null>(null);

  const list = store.publicAnnouncements;
  if (list.length === 0) return null;

  const active = list.find((a) => a.id === selectedId) ?? list[0];
  const suggestions = matchCreators(active.brief, CREATORS).lineup.slice(0, 6);

  return (
    <section id="public-announcements" className={`${wrap} py-12 md:py-16`} aria-labelledby="pub-ann-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex rounded-full bg-key px-3 py-1 text-xs font-bold text-ink">
            {tr("Public campaigns · Visible to all creators")}
          </span>
          <h2 id="pub-ann-heading" className="display mt-3 text-[clamp(2.4rem,4.8vw,4rem)]">
            {tr("Your live announcements")}
          </h2>
          <p className="mt-2 max-w-[58ch] text-soft">
            {tr("Every published announcement is visible to all verified creators so anyone can apply — and below you can also message creators who might be a great fit privately.")}
          </p>
        </div>
      </div>

      {/* Selector pills if multiple announcements exist */}
      {list.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {list.map((ann) => (
            <button
              key={ann.id}
              type="button"
              onClick={() => {
                setSelectedId(ann.id);
                setMessagingKey(null);
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                ann.id === active.id ? "bg-ink text-white" : "bg-floor text-ink hover:bg-line/70"
              }`}
            >
              {say(ann.brief.product)} ({ann.brief.brand})
              {ann.artistResponses.length > 0 && (
                <span className="ml-2 rounded-full bg-key px-2 py-0.5 text-xs font-bold text-ink">
                  {ann.artistResponses.length}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Active Public Announcement card */}
      <div className="mt-6 rounded-2xl border-2 border-ink bg-wall p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-soft">
              {tr("Public announcement · Posted {date} by {name}", { date: day(active.postedAt), name: active.postedBy })}
            </p>
            <h3 className="display mt-1.5 text-4xl">
              {say(active.brief.product)} — {active.brief.brand}
            </h3>
            <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-soft">{say(active.description)}</p>
          </div>
          <div className="text-right">
            <p className="display text-4xl tabular-nums">{euro(active.brief.budget)}</p>
            <p className="text-xs font-semibold text-soft">
              {tr("Budget")} · {plural(active.brief.creatorsWanted, "creatorWanted")}
            </p>
          </div>
        </div>

        {/* Incoming public responses from creators */}
        <div className="mt-6">
          <h4 className="text-lg font-bold">
            {tr("Creator replies")} ({active.artistResponses.length})
          </h4>
          {active.artistResponses.length === 0 ? (
            <p className="mt-2 rounded-xl bg-floor p-4 text-sm text-soft">
              {rich(
                "No creator replies yet. Verified creators can see this announcement in their **Open Campaigns** feed and reply even if you don't invite them privately.",
              )}
            </p>
          ) : (
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {active.artistResponses.map((resp) => (
                <li key={resp.artistId} className="rounded-xl border border-key bg-key/15 p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold">{resp.artistName}</p>
                      <p className="text-xs text-soft">
                        {resp.artistHandle} · {tr("Replied {date}", { date: day(resp.sentAt) })}
                      </p>
                    </div>
                    <span className="rounded-full bg-wall px-3 py-1 text-xs font-bold tabular-nums">
                      {euro(resp.proposedFee)}
                    </span>
                  </div>
                  <p className="mt-2 leading-relaxed">&ldquo;{resp.message}&rdquo;</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Creators that might be interested (optional private outreach) */}
        <div className="mt-8 border-t border-line pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h4 className="display text-3xl">{tr("Creators that might be interested")}</h4>
              <p className="mt-1 text-sm text-soft">
                {tr("Matched by fit score for this announcement. Optionally send a private message to invite them directly.")}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((m) => {
              const c = m.creator;
              const meta = getArtistMeta(c);
              const existingInvite = active.privateInvites.find((i) => i.creatorId === c.id);
              const key = `${active.id}:${c.id}`;
              const isEditing = messagingKey === key;

              return (
                <article key={c.id} className="flex flex-col rounded-xl border border-line bg-floor/50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Thumb id={c.id} className="size-12 rounded-lg" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h5 className="font-bold leading-tight">{c.name}</h5>
                          {meta.verified && <VerifiedBadge compact />}
                        </div>
                        <p className="text-xs text-soft">
                          {say(meta.specialization)} · {say(c.city)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="display block text-3xl leading-none">{m.fit}</span>
                      <span className="text-[11px] font-semibold text-soft">{tr("fit")}</span>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-soft">
                    {tr("{followers} followers · usual fee {fee}", { followers: formatFollowers(c.followers), fee: euro(c.fee) })} ·{" "}
                    {say(m.headline)}
                  </p>

                  <div className="mt-auto space-y-2 pt-4">
                    {existingInvite ? (
                      <>
                        <div className="rounded-lg bg-key/30 p-2.5 text-xs">
                          <p className="font-bold">{tr("Private message sent ({date})", { date: day(existingInvite.sentAt) })}</p>
                          <p className="mt-0.5 line-clamp-2 text-ink/80">&ldquo;{existingInvite.message}&rdquo;</p>
                        </div>
                        <button
                          type="button"
                          data-no-bounce="true"
                          onClick={() => setFitTarget(m)}
                          className={`${button.quiet} min-h-9 w-full bg-wall px-3 text-xs`}
                        >
                          {m.fit >= CUT_LINE ? tr("Why it fits →") : tr("Why it doesn't fit →")}
                        </button>
                      </>
                    ) : isEditing ? (
                      <form
                        className="space-y-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          store.sendPrivateInvite(active.id, c.id, draftMsg);
                          setMessagingKey(null);
                          setDraftMsg("");
                        }}
                      >
                        <textarea
                          required
                          rows={2}
                          value={draftMsg}
                          onChange={(e) => setDraftMsg(e.target.value)}
                          className="block w-full resize-none rounded-lg border border-ink/25 bg-wall p-2 text-xs focus:border-ink focus:outline-none"
                        />
                        <div className="flex gap-2">
                          <button type="submit" className={`${button.primary} min-h-8 flex-1 px-3 text-xs`}>
                            {tr("Send message")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setMessagingKey(null)}
                            className={`${button.quiet} min-h-8 px-3 text-xs`}
                          >
                            {tr("Cancel")}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          data-no-bounce="true"
                          onClick={() => setFitTarget(m)}
                          className="inline-flex min-h-9 flex-1 items-center justify-center rounded-full border border-ink/20 bg-wall px-3 text-xs font-semibold whitespace-nowrap text-ink transition-colors hover:border-ink hover:bg-floor"
                        >
                          {m.fit >= CUT_LINE ? tr("Why it fits →") : tr("Why it doesn't fit →")}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMessagingKey(key);
                            setDraftMsg(
                              tr("Hey {name}, we just published a public campaign for {product} ({brand}) — would you help us promote it?", {
                                name: c.name.split(" ")[0],
                                product: say(active.brief.product),
                                brand: active.brief.brand,
                              }),
                            );
                          }}
                          className={`${button.quiet} min-h-9 flex-1 bg-wall px-3 text-xs whitespace-nowrap`}
                        >
                          {tr("Message privately")}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
      {fitTarget && (
        <FitSummarySheet
          key={`${active.id}:${fitTarget.creator.id}`}
          brief={active.brief}
          creator={fitTarget.creator}
          initialMatch={fitTarget}
          onClose={() => setFitTarget(null)}
        />
      )}
    </section>
  );
}
