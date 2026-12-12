"use client";

// One sent campaign, with each creator's answer as it comes in.
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CampaignBoard, type Answers } from "@/components/CampaignBoard";
import { Shell } from "@/components/Shell";
import { button, textLink, wrap } from "@/components/ui";
import { euro } from "@/lib/format";
import { t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { getJson, useSession } from "@/lib/session";
import { post, useStore } from "@/lib/store";
import type { Creator, SentCampaign, SentOffer } from "@/lib/types";

type Detail = SentCampaign & { offers: SentOffer[]; creators: Creator[] };

/** What the campaign brought in. It counts as revenue on the dashboard in the month the campaign was sent. */
function RevenueForm({
  campaignId,
  initial,
  paid,
  views,
  onSaved,
}: {
  campaignId: string;
  initial: number | null;
  paid: number;
  views: number;
  onSaved: (revenue: number | null) => void;
}) {
  const { say } = usePhrases();
  const copy = t(useStore().lang).sent;
  const [value, setValue] = useState(initial === null ? "" : String(initial));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const { revenue } = await post<{ revenue: number | null }>(`/api/campaigns/${campaignId}/revenue`, {
        revenue: value.trim() === "" ? null : Number(value),
      });
      onSaved(revenue);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.saveError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id="revenue" onSubmit={save} className="mb-6 w-full scroll-mt-6 rounded-xl bg-floor p-5 md:p-6">
      <h2 className="text-lg font-bold">{copy.revenueTitle}</h2>
      <p className="mt-1 text-sm text-soft">
        {copy.revenueHint(euro(paid), views.toLocaleString("en-GB"))}
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="block text-sm font-semibold">
          {copy.revenueLabel}
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setSaved(false);
            }}
            className="mt-1.5 block w-44 rounded-md border-[1.5px] border-ink/25 bg-wall px-3 py-2.5 text-base hover:border-ink focus:border-ink focus:outline-none"
          />
        </label>
        <button className={button.ink} disabled={busy}>
          {busy ? copy.saving : copy.saveRevenue}
        </button>
        {saved && (
          <p role="status" className="min-h-12 content-center font-semibold text-key-deep">
            {copy.saved}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 font-semibold text-alert">
          {say(error)}
        </p>
      )}
    </form>
  );
}

export function SentCampaignScreen() {
  const { say } = usePhrases();
  const { id } = useParams<{ id: string }>();
  const justSent = useSearchParams().get("sent") === "1";
  const { user, unread, refresh } = useSession();
  const { lang } = useStore();
  const copy = t(lang).sent;
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const isBusiness = user?.role === "business";

  // Reload when the notification count changes: a creator just answered.
  useEffect(() => {
    if (!isBusiness) return;
    getJson<{ campaign: Detail }>(`/api/campaigns/${id}`)
      .then(({ campaign }) => {
        setDetail(campaign);
        refresh(); // opening it marked the answers as seen
        // Coming from the dashboard's "Add revenue": jump to the form once it's on the page.
        if (location.hash) requestAnimationFrame(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth" }));
      })
      .catch((e) => setError(e instanceof Error ? e.message : copy.loadOneError));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh is stable
  }, [isBusiness, id, unread]);

  if (error || !detail) {
    return (
      <Shell current="campaigns">
        <div className={`${wrap} py-12`}>
          {error ? (
            <div role="alert">
              <p className="text-lg font-bold">{say(error)}</p>
              <Link href="/campaigns" className={`${textLink} mt-4 inline-flex min-h-11 items-center`}>
                {copy.back}
              </Link>
            </div>
          ) : (
            <div role="status" className="h-64 animate-pulse rounded-xl bg-floor" />
          )}
        </div>
      </Shell>
    );
  }

  const fees = Object.fromEntries(detail.offers.map((o) => [o.creatorId, o.offer.fee]));
  const answers: Answers = Object.fromEntries(detail.offers.map((o) => [o.creatorId, { status: o.status, note: o.note, post: o.post }]));
  const views = detail.offers.reduce((s, o) => s + (o.post?.views ?? 0), 0);
  const paid = detail.offers.reduce((s, o) => s + (o.post ? o.offer.fee : 0), 0);
  const waiting = detail.offers.filter((o) => o.status === "pending").length;

  return (
    <Shell current="campaigns">
      <CampaignBoard
        brief={detail.brief}
        campaign={detail.campaign}
        creators={detail.creators}
        fees={fees}
        answers={answers}
        intro={
          <p role="status" className="mb-6 inline-flex rounded-full bg-wall px-4 py-2 font-semibold">
            {justSent
              ? copy.justSent(detail.offers.length)
              : waiting > 0
                ? copy.waitingOn(waiting)
                : copy.allAnswered}
          </p>
        }
        actions={(copyPlan, copied) => (
          <>
            <RevenueForm
              campaignId={detail.id}
              initial={detail.revenue}
              paid={paid}
              views={views}
              onSaved={(revenue) => setDetail((d) => (d ? { ...d, revenue } : d))}
            />
            <button className={`${button.primary} max-md:w-full`} onClick={copyPlan} aria-live="polite">
              {copied || t(lang).campaign.copyPlan}
            </button>
            <Link href="/campaigns" className={`${button.quiet} max-md:w-full`}>
              {copy.all}
            </Link>
            <Link href="/studio/brief" className={`${button.quiet} max-md:w-full`}>
              {t(lang).campaign.startNewBrief}
            </Link>
          </>
        )}
      />
    </Shell>
  );
}
