"use client";

// What a creator can say yes to. First the offers sent to them by name, newest first,
// then the briefs posted for everyone, which they can reply to with their own fee.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Status } from "@/components/CampaignBoard";
import { Shell } from "@/components/Shell";
import { CheckIcon, PageTitle, button, wrap } from "@/components/ui";
import { euro, list, shortDate } from "@/lib/format";
import { VIBE_LABEL, t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { getJson, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { PublicAnnouncement, SentOffer } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/vocab";

export default function InboxPage() {
  const { lang, tr, say, day } = usePhrases();
  const { user, unread } = useSession();
  const store = useStore();
  const copy = t(lang).inbox;
  const [offers, setOffers] = useState<SentOffer[] | null>(null);
  const [error, setError] = useState("");
  const isCreator = user?.role === "creator";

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
      <div className={`${wrap} pt-8 pb-16 md:pt-12`}>
        <PageTitle title={unread > 0 ? copy.newOffers(firstName, unread) : copy.title}>{copy.intro}</PageTitle>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {say(error)}
          </p>
        )}
        {!offers && !error && <div role="status" className="mt-9 h-40 animate-pulse bg-floor" />}

        {offers && offers.length === 0 && (
          <div className="mt-9 max-w-[60ch] bg-stage p-6 md:p-9">
            <h2 className="display t2">{copy.emptyTitle}</h2>
            <p className="mt-3 text-lg leading-relaxed">{copy.emptyBody}</p>
          </div>
        )}

        {offers && offers.length > 0 && (
          <ul className="mt-9 divide-y divide-line border-y-[1.5px] border-ink">
            {offers.map((o) => (
              <li key={o.id} className={o.seenByCreator ? "" : "bg-stage"}>
                <Link
                  href={`/inbox/${o.id}`}
                  className={`group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-4 md:grid-cols-[1fr_12rem_8rem] ${o.seenByCreator ? "hover:bg-floor" : "px-4 md:px-5"}`}
                >
                  <div className="min-w-0">
                    <h2 className={`text-lg leading-snug group-hover:underline ${o.seenByCreator ? "font-semibold" : "font-extrabold"}`}>
                      {copy.wantsYou(o.brand, o.product)}
                      {!o.seenByCreator && <span className="ml-2 bg-ink px-2 py-0.5 text-sm text-white">{copy.new}</span>}
                    </h2>
                    <p className={o.seenByCreator ? "text-soft" : ""}>
                      {shortDate(o.createdAt, lang)}, {copy.postBy(day(o.offer.postBy))}
                    </p>
                  </div>
                  <div className="max-md:order-3 max-md:col-span-2">
                    <Status mine status={o.post ? "posted" : o.status} />
                  </div>
                  <p className="display t2 text-right tabular-nums">{euro(o.offer.fee)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {store.publicAnnouncements.length > 0 && (
          <section className="mt-16" aria-labelledby="open-briefs">
            <h2 id="open-briefs" className="display t2">
              {tr("Open to every creator")}
            </h2>
            <p className="mt-3 max-w-[60ch] text-lg leading-relaxed text-soft">{tr("Brands posted these for anyone. Reply with your idea and your fee.")}</p>
            <ul className="mt-6 divide-y divide-line border-y-[1.5px] border-ink">
              {store.publicAnnouncements.map((ann) => (
                <OpenBrief key={ann.id} ann={ann} platforms={list(ann.brief.platforms.map((p) => PLATFORM_LABEL[p]), lang)} vibe={list(ann.brief.vibe.map((v) => VIBE_LABEL[lang][v]), lang)} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </Shell>
  );
}

/** One public brief, with the reply form folded away until it's wanted. */
function OpenBrief({ ann, platforms, vibe }: { ann: PublicAnnouncement; platforms: string; vibe: string }) {
  const { tr, say, day } = usePhrases();
  const { user } = useSession();
  const store = useStore();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [fee, setFee] = useState("");

  const me = {
    artistId: store.verifiedProfile?.id ?? user?.id ?? "creator",
    artistName: store.verifiedProfile?.name ?? user?.username ?? tr("Verified creator"),
    artistHandle: store.verifiedProfile?.handle ?? `@${user?.username ?? "creator"}`,
  };
  const { brief } = ann;
  const each = Math.round(brief.budget / Math.max(1, brief.creatorsWanted));
  const mine = ann.artistResponses.find((r) => r.artistId === me.artistId);

  return (
    <li className="grid gap-x-12 gap-y-4 py-6 md:grid-cols-[1.5fr_1fr]">
      <div>
        <h3 className="display t3">
          {say(brief.product)}, {brief.brand}
        </h3>
        <p className="mt-2 max-w-[66ch] leading-relaxed">{say(ann.description)}</p>
        <p className="mt-2 text-soft">{tr("On {platforms}. Should feel {vibe}.", { platforms, vibe })}</p>
      </div>
      <div>
        <p className="text-lg font-bold">{tr("About {fee} each", { fee: euro(each) })}</p>
        <p className="text-soft">{tr("{budget} in total, posted {date}", { budget: euro(brief.budget), date: day(ann.postedAt) })}</p>
        {mine ? (
          <div className="mt-3 bg-key p-4">
            <p className="flex items-center gap-2 font-bold">
              <CheckIcon />
              {tr("You replied, asking {fee}", { fee: euro(mine.proposedFee) })}
            </p>
            <p className="mt-1 leading-snug">{mine.message}</p>
          </div>
        ) : open ? (
          <form
            className="mt-3 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              store.respondToAnnouncement(ann.id, { ...me, message: message.trim(), proposedFee: Math.max(50, Number(fee) || each) });
              setOpen(false);
            }}
          >
            <label className="block font-semibold">
              {tr("Your message")}
              <textarea required autoFocus rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="field mt-1.5 resize-none" />
            </label>
            <label className="block font-semibold">
              {tr("Fee (€)")}
              <input type="number" inputMode="numeric" min={50} value={fee} onChange={(e) => setFee(e.target.value)} className="field mt-1.5 !w-32" />
            </label>
            <div className="flex gap-2.5">
              <button type="submit" className={`${button.primary} ${button.small}`}>
                {tr("Send reply")}
              </button>
              <button type="button" onClick={() => setOpen(false)} className={`${button.quiet} ${button.small}`}>
                {tr("Cancel")}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            className={`${button.quiet} ${button.small} mt-3`}
            onClick={() => {
              setOpen(true);
              setFee(String(store.verifiedProfile?.fee ?? each));
              setMessage(
                tr("Hi {brand}, I'm {name} ({handle}). I saw your public campaign for {product} and my crowd fits it really well — I'd love to collaborate!", {
                  brand: brief.brand,
                  name: me.artistName,
                  handle: me.artistHandle,
                  product: say(brief.product),
                }),
              );
            }}
          >
            {tr("Reply")}
          </button>
        )}
      </div>
    </li>
  );
}
