"use client";

// Every campaign this business sent, newest first, with how many creators have answered.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { PageTitle, Thumb, button, wrap } from "@/components/ui";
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
      <div className={`${wrap} pt-8 pb-16 md:pt-12`}>
        <PageTitle
          title={copy.title}
          aside={
            <Link href="/studio/brief" className={button.primary}>
              {copy.writeBrief}
            </Link>
          }
        >
          {copy.intro}
        </PageTitle>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {say(error)}
          </p>
        )}
        {!rows && !error && <div role="status" className="mt-8 h-40 animate-pulse bg-floor" />}

        {rows && rows.length === 0 && (
          <div className="mt-10 max-w-[54ch] bg-stage p-6 md:p-9">
            <h2 className="display t2">{copy.emptyTitle}</h2>
            <p className="mt-3 text-lg leading-relaxed">{copy.emptyBody}</p>
          </div>
        )}

        {rows && rows.length > 0 && (
          <ul className="mt-9 divide-y divide-line border-y-[1.5px] border-ink">
            {rows.map((c) => {
              const count = (s: SentOffer["status"]) => c.offers.filter((o) => o.status === s).length;
              const fresh = c.offers.filter((o) => o.answeredAt && !o.seenByBusiness).length;
              return (
                <li key={c.id}>
                  <Link href={`/campaigns/${c.id}`} className="group grid gap-3 py-5 md:grid-cols-[1fr_auto] md:items-center">
                    <div className="min-w-0">
                      <p className="text-soft">
                        {copy.sentOn(say(c.brief.brand), shortDate(c.createdAt, lang))}
                      </p>
                      <h2 className="display t3 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 group-hover:underline">
                        {say(c.campaign.title)}
                        <span className="font-sans text-base font-normal tracking-normal text-soft">{copy.forProduct(say(c.brief.product))}</span>
                        {fresh > 0 && <span className="bg-alert px-2 py-0.5 font-sans text-sm tracking-normal text-white">{copy.newAnswers(fresh)}</span>}
                      </h2>
                      <p className="mt-1.5">
                        {copy.counts(count("accepted"), count("suggested"), count("declined"), count("pending"))}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {c.creatorIds.map((id) => (
                        <Thumb key={id} id={id} className="size-14" />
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
