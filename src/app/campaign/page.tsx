"use client";

// The finished campaign: the picked cast together on one set,
// then who posts what and when, and where the money goes.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupShot } from "@/components/GroupShot";
import { paperOf } from "@/components/Portrait";
import { Shell } from "@/components/Shell";
import { Thumb, button, textLink, wrap } from "@/components/ui";
import { getCreator } from "@/data/creators";
import { euro } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import { post, useStore } from "@/lib/store";
import { offerFee } from "@/lib/templates";
import type { Campaign } from "@/lib/types";

// Literal class names, so Tailwind can see them.
const COLUMNS = ["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3", "md:grid-cols-4", "md:grid-cols-5"];

export default function CampaignPage() {
  const store = useStore();
  const router = useRouter();
  const { brief, picked, campaign, answers, notes, lang } = store;
  const copy = t(lang).campaign;
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!store.ready) return;
    if (!brief || picked.length === 0) {
      router.replace(brief ? "/casting" : "/");
      return;
    }
    if (campaign) return;
    let cancelled = false;
    post<{ campaign: Campaign }>("/api/campaign", { brief, creatorIds: picked, lang })
      .then(({ campaign }) => !cancelled && store.update({ campaign }))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : copy.loadError));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- build once per set of picks
  }, [store.ready, brief, picked, campaign, attempt]);

  if (!brief || picked.length === 0) return <Shell current="campaign">{null}</Shell>;

  const paper = paperOf(picked[0]);
  const cast = picked.flatMap((id) => getCreator(id) ?? []);
  // A creator who declined isn't paid, so their share goes back in the budget.
  const paid = cast.filter((c) => answers[c.id] !== "declined").map((c) => ({ creator: c, fee: offerFee(brief, c) }));
  const spent = paid.reduce((sum, p) => sum + p.fee, 0);
  const left = brief.budget - spent;
  // The photo shows who is still in. If everyone said no, keep the original cast.
  const inShot = paid.length > 0 ? paid.map((p) => p.creator.id) : picked;

  async function copyPlan() {
    if (!campaign || !brief) return;
    const lines = [
      `${campaign.title} (${brief.product} ${copy.by} ${brief.brand})`,
      campaign.concept,
      "",
      ...campaign.pieces
        .filter((p) => answers[p.creatorId] !== "declined")
        .map((p) => `${p.date}: ${getCreator(p.creatorId)?.name}. ${p.idea} (${p.format})`),
      "",
      copy.budgetLine(euro(spent), euro(brief.budget)),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(copy.planCopied);
    } catch {
      setCopied(copy.copyBlocked);
    }
    setTimeout(() => setCopied(""), 2200);
  }

  return (
    <Shell current="campaign">
      <section className="overflow-hidden" style={{ background: paper, ["--paper" as string]: paper }}>
        <div className="roll" />
        <div className={`${wrap} grid items-end gap-x-10 pt-9 md:pt-14 lg:min-h-[34rem] lg:grid-cols-2`}>
          <div className="self-center lg:pb-14">
            {campaign ? (
              <>
                <h1 className="display text-[clamp(4.6rem,9.5vw,9rem)]">{campaign.title}</h1>
                <p className="mt-6 max-w-[46ch] text-lg leading-relaxed md:mt-8">{campaign.concept}</p>
              </>
            ) : error ? (
              <div role="alert">
                <p className="text-lg font-bold">{error}</p>
                <button
                  className={`${button.ink} mt-4`}
                  onClick={() => {
                    setError("");
                    setAttempt((a) => a + 1);
                  }}
                >
                  {copy.tryAgain}
                </button>
              </div>
            ) : (
              <p role="status" className="display text-[clamp(3.4rem,6vw,5.5rem)]">
                {copy.writing}
              </p>
            )}
          </div>
          <GroupShot
            ids={inShot}
            overlap={inShot.length > 1 ? 0.3 : 0}
            className={`mx-auto mt-8 w-full lg:mt-0 ${inShot.length === 1 ? "max-w-[360px]" : inShot.length === 2 ? "max-w-[560px]" : "max-w-[680px] px-[4%]"}`}
          />
        </div>
      </section>

      {campaign && (
        <div className={`${wrap} py-12 md:py-20`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="display text-[clamp(2.8rem,4.6vw,4.4rem)]">{copy.whoPostsWhat}</h2>
            <Link href="/casting" className={`${textLink} inline-flex min-h-11 items-center`}>
              {copy.changeCast}
            </Link>
          </div>

          <ol className={`mt-8 grid gap-x-6 gap-y-9 ${COLUMNS[campaign.pieces.length] ?? "md:grid-cols-5"}`}>
            {campaign.pieces.map((piece) => {
              const c = getCreator(piece.creatorId);
              if (!c) return null;
              const answer = answers[c.id];
              const declined = answer === "declined";
              return (
                <li key={piece.creatorId} className="flex flex-col border-t-2 border-ink pt-4">
                  <div className={declined ? "opacity-50" : ""}>
                    <div className="flex items-start justify-between gap-3">
                      <p className={`display text-5xl ${declined ? "line-through" : ""}`}>{piece.date}</p>
                      <Thumb id={c.id} className="size-14" />
                    </div>
                    <h3 className="mt-3 text-lg font-bold">{c.name}</h3>
                    <p className="mt-1 leading-relaxed">{piece.idea}</p>
                    <p className="mt-2 text-sm text-soft">{piece.format}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 text-sm">
                    <Status answer={answer} lang={lang} />
                    {answer === "suggested" && notes[c.id] && <p className="order-last w-full leading-snug">“{notes[c.id]}”</p>}
                    <Link href={declined ? "/casting" : `/offer/${c.id}`} className={`${textLink} inline-flex min-h-11 items-center`}>
                      {declined ? copy.pickSomeoneElse : copy.seeOffer}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>

          <section aria-labelledby="budget" className="mt-14 md:mt-20">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h2 id="budget" className="display text-[clamp(2.8rem,4.6vw,4.4rem)]">
                {copy.ofBudget(euro(spent), euro(brief.budget))}
              </h2>
              <p className={left < 0 ? "font-semibold text-alert" : "text-soft"}>
                {left < 0 ? copy.overBudget(euro(-left)) : left === 0 ? copy.allSpent : copy.leftToSpend(euro(left))}
              </p>
            </div>
            <div className="mt-5 flex h-12 gap-[3px] overflow-hidden rounded-md bg-floor" aria-hidden="true">
              {paid.map((p) => (
                <div key={p.creator.id} style={{ background: paperOf(p.creator.id), width: `${(p.fee / Math.max(brief.budget, spent)) * 100}%` }} />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm">
              {paid.map((p) => (
                <li key={p.creator.id} className="flex items-center gap-2">
                  <span className="size-3 rounded-sm" style={{ background: paperOf(p.creator.id) }} />
                  {p.creator.name} {euro(p.fee)}
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-12 flex flex-wrap gap-3">
            <button className={`${button.primary} max-md:w-full`} onClick={copyPlan} aria-live="polite">
              {copied || copy.copyPlan}
            </button>
            <button
              className={`${button.quiet} max-md:w-full`}
              onClick={() => {
                store.reset();
                router.push("/");
              }}
            >
              {copy.startNewBrief}
            </button>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Status({ answer, lang }: { answer?: "accepted" | "declined" | "suggested"; lang: Lang }) {
  const copy = t(lang).campaign;
  if (answer === "accepted") return <p className="inline-flex rounded-full bg-key px-3 py-1 font-semibold">{copy.statusAccepted}</p>;
  if (answer === "suggested") return <p className="inline-flex rounded-full bg-ink px-3 py-1 font-semibold text-white">{copy.statusSuggested}</p>;
  if (answer === "declined") return <p className="inline-flex rounded-full bg-floor px-3 py-1 font-semibold">{copy.statusDeclined}</p>;
  return <p className="inline-flex rounded-full bg-floor px-3 py-1 font-semibold">{copy.statusWaiting}</p>;
}
