"use client";

// Every campaign this business sent, newest first, with how many creators have answered.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { Thumb, button, wrap } from "@/components/ui";
import { shortDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { getJson, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { SentCampaign, SentOffer } from "@/lib/types";

type Row = SentCampaign & { offers: SentOffer[] };

export default function CampaignsPage() {
  const { say } = usePhrases();
  const { user, unread } = useSession();
  const { lang } = useStore();
  const copy = t(lang).sent;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const isBusiness = user?.role === "business";

  // Reload whenever the notification count changes, so new answers show up without a refresh.
  useEffect(() => {
    if (!isBusiness) return;
    getJson<{ campaigns: Row[] }>("/api/campaigns")
      .then(({ campaigns }) => setRows(campaigns))
      .catch((e) => setError(e instanceof Error ? e.message : copy.loadError));
  }, [isBusiness, unread, copy.loadError]);

  return (
    <Shell current="campaigns">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        <h1 className="display text-[clamp(3.4rem,7vw,6.5rem)]">{copy.title}</h1>
        <p className="mt-5 max-w-[58ch] leading-relaxed text-soft">{copy.intro}</p>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {say(error)}
          </p>
        )}
        {!rows && !error && <div role="status" className="mt-8 h-40 animate-pulse rounded-xl bg-floor" />}

        {rows && rows.length === 0 && (
          <div className="mt-10 max-w-[50ch] rounded-xl bg-floor p-6 md:p-8">
            <p className="display text-4xl">{copy.emptyTitle}</p>
            <p className="mt-3 leading-relaxed text-soft">{copy.emptyBody}</p>
            <Link href="/studio/brief" className={`${button.primary} mt-6`}>
              {copy.writeBrief}
            </Link>
          </div>
        )}

        {rows && rows.length > 0 && (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {rows.map((c) => {
              const count = (s: SentOffer["status"]) => c.offers.filter((o) => o.status === s).length;
              const fresh = c.offers.filter((o) => o.answeredAt && !o.seenByBusiness).length;
              return (
                <li key={c.id}>
                  <Link href={`/campaigns/${c.id}`} className="group grid gap-3 py-5 md:grid-cols-[1fr_auto] md:items-center">
                    <div className="min-w-0">
                      <p className="text-sm text-soft">
                        {copy.sentOn(say(c.brief.brand), shortDate(c.createdAt, lang))}
                      </p>
                      <h2 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold group-hover:underline">
                        {say(c.campaign.title)}
                        <span className="text-base font-normal text-soft">{copy.forProduct(say(c.brief.product))}</span>
                        {fresh > 0 && <span className="rounded-full bg-alert px-2.5 py-0.5 text-sm text-white">{copy.newAnswers(fresh)}</span>}
                      </h2>
                      <p className="mt-1 text-sm">
                        {copy.counts(count("accepted"), count("suggested"), count("declined"), count("pending"))}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {c.creatorIds.map((id) => (
                        <Thumb key={id} id={id} className="size-11" />
                      ))}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Shell>
  );
}
