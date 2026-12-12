"use client";

// Every campaign this business sent, newest first, with how many creators have answered.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { Thumb, button, wrap } from "@/components/ui";
import { getJson, useSession } from "@/lib/session";
import type { SentCampaign, SentOffer } from "@/lib/types";

type Row = SentCampaign & { offers: SentOffer[] };

export default function CampaignsPage() {
  const { user, unread } = useSession();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const isBusiness = user?.role === "business";

  // Reload whenever the notification count changes, so new answers show up without a refresh.
  useEffect(() => {
    if (!isBusiness) return;
    getJson<{ campaigns: Row[] }>("/api/campaigns")
      .then(({ campaigns }) => setRows(campaigns))
      .catch((e) => setError(e instanceof Error ? e.message : "We couldn't load your campaigns."));
  }, [isBusiness, unread]);

  return (
    <Shell current="campaigns">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        <h1 className="display text-[clamp(3.4rem,7vw,6.5rem)]">Sent campaigns</h1>
        <p className="mt-5 max-w-[58ch] leading-relaxed text-soft">Every offer you sent, and what each creator said.</p>

        {error && (
          <p role="alert" className="mt-8 font-semibold text-alert">
            {error}
          </p>
        )}
        {!rows && !error && <div role="status" className="mt-8 h-40 animate-pulse rounded-xl bg-floor" />}

        {rows && rows.length === 0 && (
          <div className="mt-10 max-w-[50ch] rounded-xl bg-floor p-6 md:p-8">
            <p className="display text-4xl">Nothing sent yet</p>
            <p className="mt-3 leading-relaxed text-soft">Write a brief, pick your cast and send them offers. Their answers show up here.</p>
            <Link href="/studio/brief" className={`${button.primary} mt-6`}>
              Write a brief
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
                        {c.brief.brand} · sent {new Date(c.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </p>
                      <h2 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold group-hover:underline">
                        {c.campaign.title}
                        <span className="text-base font-normal text-soft">for {c.brief.product}</span>
                        {fresh > 0 && <span className="rounded-full bg-alert px-2.5 py-0.5 text-sm text-white">{fresh} new</span>}
                      </h2>
                      <p className="mt-1 text-sm">
                        {count("accepted")} yes · {count("suggested")} want a change · {count("declined")} no · {count("pending")} waiting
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
