"use client";

// A campaign on one set: the cast together, who posts what and when, and where the money goes.
// Used for the draft (before offers go out) and for a sent campaign, where each creator's answer shows.
import Link from "next/link";
import { useState } from "react";
import { euro } from "@/lib/format";
import { t } from "@/lib/i18n";
import { useLooks } from "@/lib/looks";
import { usePhrases } from "@/lib/phrases";
import { useStore } from "@/lib/store";
import type { Brief, Campaign, Creator, OfferStatus, Post } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/vocab";
import { GroupShot } from "./GroupShot";
import { CheckIcon, Thumb, textLink, wrap } from "./ui";

// Literal class names, so Tailwind can see them.
const COLUMNS = ["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3", "md:grid-cols-4", "md:grid-cols-5"];

export type Answers = Record<string, { status: OfferStatus; note: string; post?: Post | null }>;

export function CampaignBoard({
  brief,
  campaign,
  creators,
  fees,
  answers,
  intro,
  actions,
  changeCast = false,
  headAction,
}: {
  brief: Brief;
  campaign: Campaign;
  creators: Creator[];
  fees: Record<string, number>;
  /** Left out for a draft: nothing has been sent yet. */
  answers?: Answers;
  intro?: React.ReactNode;
  actions?: (copy: () => Promise<void>, copied: string) => React.ReactNode;
  changeCast?: boolean;
  /** The main action, also at the top so it shows without scrolling. */
  headAction?: React.ReactNode;
}) {
  const { paperOf } = useLooks();
  const { say, day } = usePhrases();
  const { lang } = useStore();
  const text = t(lang).campaign;
  const [copied, setCopied] = useState("");
  const byId = new Map(creators.map((c) => [c.id, c]));
  const declined = (id: string) => answers?.[id]?.status === "declined";
  // A creator who declined isn't paid, so their share goes back in the budget.
  const paid = creators.filter((c) => !declined(c.id)).map((c) => ({ creator: c, fee: fees[c.id] ?? 0 }));
  const spent = paid.reduce((sum, p) => sum + p.fee, 0);
  const left = brief.budget - spent;
  // The photo shows who is still in. If everyone said no, keep the original cast.
  const inShot = paid.length > 0 ? paid.map((p) => p.creator.id) : creators.map((c) => c.id);
  const paper = paperOf(creators[0]?.id ?? "");

  async function copy() {
    const lines = [
      `${say(campaign.title)} (${say(brief.product)} ${text.by} ${say(brief.brand)})`,
      say(campaign.concept),
      "",
      ...campaign.pieces.filter((p) => !declined(p.creatorId)).map((p) => `${day(p.date)}: ${byId.get(p.creatorId)?.name}. ${say(p.idea)} (${say(p.format)})`),
      "",
      text.budgetLine(euro(spent), euro(brief.budget)),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(text.planCopied);
    } catch {
      setCopied(text.copyBlocked);
    }
    setTimeout(() => setCopied(""), 2200);
  }

  return (
    <>
      <section className="overflow-hidden" style={{ background: paper }}>
        <div className={`${wrap} grid items-end gap-x-10 pt-9 md:pt-12 lg:min-h-[30rem] lg:grid-cols-2`}>
          <div className="self-center lg:pb-12">
            {intro}
            <h1 className="display t1">{say(campaign.title)}</h1>
            <p className="mt-5 max-w-[46ch] text-lg leading-relaxed md:mt-6">{say(campaign.concept)}</p>
            {headAction && <div className="mt-7">{headAction}</div>}
          </div>
          <GroupShot
            ids={inShot}
            overlap={inShot.length > 1 ? 0.3 : 0}
            className={`mx-auto mt-8 w-full lg:mt-0 ${inShot.length === 1 ? "max-w-[360px]" : inShot.length === 2 ? "max-w-[560px]" : "max-w-[680px] px-[4%]"}`}
          />
        </div>
      </section>

      <div className={`${wrap} py-12 md:py-20`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="display t2">{text.whoPostsWhat}</h2>
          {changeCast && (
            <Link href="/casting" className={`${textLink} inline-flex min-h-11 items-center`}>
              {text.changeCast}
            </Link>
          )}
        </div>

        <ol className={`mt-8 grid gap-x-6 gap-y-9 ${COLUMNS[campaign.pieces.length] ?? "md:grid-cols-5"}`}>
          {campaign.pieces.map((piece) => {
            const c = byId.get(piece.creatorId);
            if (!c) return null;
            const answer = answers?.[c.id];
            const out = declined(c.id);
            return (
              <li key={piece.creatorId} className="flex flex-col border-t-[1.5px] border-ink pt-4">
                <div className={out ? "opacity-50" : ""}>
                  <div className="flex items-start justify-between gap-3">
                    <p className={`display t2 whitespace-nowrap ${out ? "line-through" : ""}`}>{day(piece.date)}</p>
                    <Thumb id={c.id} className="size-14" />
                  </div>
                  <h3 className="mt-3 text-lg font-bold">{c.name}</h3>
                  <p className="mt-1 leading-relaxed">{say(piece.idea)}</p>
                  <p className="mt-2 text-soft">
                    {say(piece.format)}, {euro(fees[c.id] ?? 0)}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Status status={answers ? (answer?.post ? "posted" : (answer?.status ?? "pending")) : undefined} />
                  {answer?.status === "suggested" && answer.note && <p className="w-full leading-snug">“{answer.note}”</p>}
                  {answer?.post && (
                    <p className="w-full leading-snug">
                      {text.viewsOn(answer.post.views.toLocaleString("en-GB"), PLATFORM_LABEL[answer.post.platform])}.{" "}
                      <a href={answer.post.url} target="_blank" rel="noopener noreferrer" className={textLink}>
                        {text.openPost}
                      </a>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <section aria-labelledby="budget" className="mt-14 md:mt-20">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="budget" className="display t2">
              {text.ofBudget(euro(spent), euro(brief.budget))}
            </h2>
            <p className={left < 0 ? "font-semibold text-alert" : "text-soft"}>
              {left < 0 ? text.overBudget(euro(-left)) : left === 0 ? text.allSpent : text.leftToSpend(euro(left))}
            </p>
          </div>
          <div className="mt-5 flex h-14 border-[1.5px] border-ink bg-wall" aria-hidden="true">
            {paid.map((p) => (
              <div key={p.creator.id} className="border-r-[1.5px] border-ink last:border-r-0" style={{ background: paperOf(p.creator.id), width: `${(p.fee / Math.max(brief.budget, spent)) * 100}%` }} />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">
            {paid.map((p) => (
              <li key={p.creator.id} className="flex items-center gap-2">
                <span className="size-3.5 border-[1.5px] border-ink" style={{ background: paperOf(p.creator.id) }} />
                {p.creator.name} {euro(p.fee)}
              </li>
            ))}
          </ul>
        </section>

        {actions && <div className="mt-12 flex flex-wrap gap-3">{actions(copy, copied)}</div>}
      </div>
    </>
  );
}

/** Where an offer stands. Green is a yes; everything else stays quiet. */
/** mine: the creator is looking at their own answer. */
export function Status({ status, mine = false }: { status?: OfferStatus | "posted"; mine?: boolean }) {
  const { lang } = useStore();
  const text = t(lang).campaign;
  const base = "inline-flex items-center gap-1.5 px-2 py-0.5 font-semibold";
  if (status === "posted" || status === "accepted") {
    return (
      <p className={`${base} bg-key`}>
        <CheckIcon className="size-4" />
        {status === "posted" ? text.statusPosted : mine ? text.mine.accepted : text.statusAccepted}
      </p>
    );
  }
  if (status === "suggested") return <p className={`${base} bg-stage`}>{mine ? text.mine.suggested : text.statusSuggested}</p>;
  if (status === "declined") return <p className={`${base} bg-floor text-soft`}>{mine ? text.mine.declined : text.statusDeclined}</p>;
  if (status === "pending") return <p className={`${base} bg-floor`}>{mine ? text.mine.pending : text.statusWaiting}</p>;
  return <p className={`${base} border-[1.5px] border-dashed border-ink/45 text-soft`}>{text.statusNotSent}</p>;
}
