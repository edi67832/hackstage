"use client";

// The creator's offers, newest first. New ones are marked until the creator opens them.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Status } from "@/components/CampaignBoard";
import { Shell } from "@/components/Shell";
import { Thumb, wrap } from "@/components/ui";
import { euro, shortDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getJson, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { SentOffer } from "@/lib/types";

export default function InboxPage() {
  const { user, unread } = useSession();
  const { lang } = useStore();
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
