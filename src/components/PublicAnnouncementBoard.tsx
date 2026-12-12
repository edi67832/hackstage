"use client";

// Below the brief on the business side: the briefs posted for every creator to see.
// Pick one to read the replies and to write to creators who would fit it.
import { useState } from "react";
import { CREATORS } from "@/data/creators";
import { euro, formatFollowers } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import { matchCreators } from "@/lib/scoring";
import { useStore } from "@/lib/store";
import { CheckIcon, Thumb, button, chip, wrap } from "./ui";

export function PublicAnnouncementBoard() {
  const { tr, say, day, plural } = usePhrases();
  const store = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [writingTo, setWritingTo] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const list = store.publicAnnouncements;
  if (list.length === 0) return null;

  const active = list.find((a) => a.id === selectedId) ?? list[0];
  const suggestions = matchCreators(active.brief, CREATORS).lineup.slice(0, 5);

  return (
    <section id="public-announcements" className="scroll-mt-4 bg-floor" aria-labelledby="open-campaigns">
      <div className={`${wrap} py-12 md:py-16`}>
        <h2 id="open-campaigns" className="display t2">
          {tr("Posted to all creators")}
        </h2>
        <p className="mt-3 max-w-[60ch] text-lg text-soft">{tr("Any verified creator can reply to these. You can also write to the ones who fit best.")}</p>

        {list.length > 1 && (
          <div role="group" aria-label={tr("Posted campaigns")} className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            {list.map((ann) => (
              <button
                key={ann.id}
                type="button"
                aria-pressed={ann.id === active.id}
                onClick={() => {
                  setSelectedId(ann.id);
                  setWritingTo(null);
                }}
                className={`${chip} bg-wall`}
              >
                {say(ann.brief.product)}
                {ann.artistResponses.length > 0 && <span className="ml-2 bg-key px-1.5 text-sm text-ink tabular-nums">{ann.artistResponses.length}</span>}
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 grid gap-x-14 gap-y-10 bg-wall p-5 md:p-8 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <h3 className="display t3">
              {say(active.brief.product)}, {active.brief.brand}
            </h3>
            <p className="mt-2 leading-relaxed text-soft">{say(active.description)}</p>
            <p className="mt-3 font-semibold">
              {tr("{budget} for {creators}, posted {date}", {
                budget: euro(active.brief.budget),
                creators: plural(active.brief.creatorsWanted, "creatorPlain"),
                date: day(active.postedAt),
              })}
            </p>

            <h4 className="mt-8 font-bold">
              {tr("Creator replies")} ({active.artistResponses.length})
            </h4>
            {active.artistResponses.length === 0 ? (
              <p className="mt-2 text-soft">{tr("Nobody has replied yet. Writing to someone who fits is the quickest way to start.")}</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {active.artistResponses.map((resp) => (
                  <li key={resp.artistId} className="py-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-bold">
                        {resp.artistName} <span className="font-normal text-soft">{resp.artistHandle}</span>
                      </p>
                      <p className="display t3">{euro(resp.proposedFee)}</p>
                    </div>
                    <p className="mt-1 leading-relaxed">{resp.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h4 className="font-bold">{tr("Creators who would fit")}</h4>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {suggestions.map((m) => {
                const c = m.creator;
                const invite = active.privateInvites.find((i) => i.creatorId === c.id);
                const key = `${active.id}:${c.id}`;
                return (
                  <li key={c.id} className="py-3.5">
                    <div className="flex items-center gap-4">
                      <Thumb id={c.id} className="size-14" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">
                          {c.name} <span className="ml-1 bg-key px-1.5 tabular-nums">{m.fit}</span>
                        </p>
                        <p className="text-soft">{tr("{followers} followers, usually {fee}", { followers: formatFollowers(c.followers), fee: euro(c.fee) })}</p>
                      </div>
                      {invite ? (
                        <p className="flex items-center gap-1.5 font-semibold text-key-deep">
                          <CheckIcon /> {tr("Written to")}
                        </p>
                      ) : (
                        writingTo !== key && (
                          <button
                            type="button"
                            aria-label={tr("Write to {name}", { name: c.name })}
                            onClick={() => {
                              setWritingTo(key);
                              setDraft(
                                tr("Hey {name}, we just published a public campaign for {product} ({brand}) — would you help us promote it?", {
                                  name: c.name.split(" ")[0],
                                  product: say(active.brief.product),
                                  brand: active.brief.brand,
                                }),
                              );
                            }}
                            className={`${button.quiet} ${button.small}`}
                          >
                            {tr("Write")}
                          </button>
                        )
                      )}
                    </div>
                    {writingTo === key && (
                      <form
                        className="mt-3"
                        onSubmit={(e) => {
                          e.preventDefault();
                          store.sendPrivateInvite(active.id, c.id, draft);
                          setWritingTo(null);
                          setDraft("");
                        }}
                      >
                        <textarea
                          required
                          autoFocus
                          rows={3}
                          aria-label={tr("Your message to {name}", { name: c.name })}
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          className="field resize-none"
                        />
                        <div className="mt-2.5 flex gap-2.5">
                          <button type="submit" className={`${button.primary} ${button.small}`}>
                            {tr("Send message")}
                          </button>
                          <button type="button" onClick={() => setWritingTo(null)} className={`${button.quiet} ${button.small}`}>
                            {tr("Cancel")}
                          </button>
                        </div>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
