"use client";

// Screen 4: one brief became a whole campaign. Set like the poster
// for the campaign itself: title, the idea, then each creator's date.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, Screen, Wordmark, button, euro } from "@/components/ui";
import { getCreator } from "@/data/creators";
import { post, useStore } from "@/lib/store";
import type { Campaign } from "@/lib/types";

export default function CampaignScreen() {
  const store = useStore();
  const router = useRouter();
  const { brief, picked, campaign, answers } = store;
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!store.ready) return;
    if (!brief || picked.length === 0) {
      router.replace(brief ? "/lineup" : "/");
      return;
    }
    if (campaign) return;
    let cancelled = false;
    post<{ campaign: Campaign }>("/api/campaign", { brief, creatorIds: picked })
      .then(({ campaign }) => !cancelled && store.update({ campaign }))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "Couldn't build the campaign."));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- build once per pick
  }, [store.ready, brief, picked, campaign]);

  if (!brief) return null;

  async function copy() {
    if (!campaign || !brief) return;
    const lines = [
      `${campaign.title} (${brief.brand} ${brief.product})`,
      campaign.concept,
      "",
      ...campaign.pieces.map((p) => `${p.date}: ${getCreator(p.creatorId)?.name}, ${p.idea} (${p.format})`),
      "",
      `Budget: ${euro(campaign.spent)} of ${euro(brief.budget)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Your browser blocked copying. Select the text instead.");
    }
  }

  return (
    <Screen>
      <header className="flex items-center justify-between pt-6">
        <Wordmark />
        <Link href="/lineup" className="text-sm text-haze underline-offset-4 hover:underline">
          Change lineup
        </Link>
      </header>

      {!campaign && !error && (
        <p className="mt-24 text-center text-haze" role="status">
          Writing your campaign…
        </p>
      )}
      {error && (
        <p className="mt-10 text-center text-pink" role="alert">
          {error}
        </p>
      )}

      {campaign && (
        <>
          <p className="mt-10 text-haze">
            {brief.brand} presents {brief.product}
          </p>
          <h1 className="billing font-display mt-1 text-[4.6rem] leading-[0.82] font-black uppercase text-sun">
            {campaign.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed">{campaign.concept}</p>

          <ol className="mt-10 flex flex-col border-t border-line">
            {campaign.pieces.map((piece) => {
              const c = getCreator(piece.creatorId);
              if (!c) return null;
              const answer = answers[c.id];
              return (
                <li key={piece.creatorId} className="flex gap-4 border-b border-line py-5">
                  <p className="font-display w-16 shrink-0 text-2xl leading-none font-extrabold text-pink">
                    {piece.date}
                  </p>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Avatar creator={c} size={28} />
                      <p className="font-semibold">{c.name}</p>
                    </div>
                    <p className="mt-2 leading-snug">{piece.idea}</p>
                    <p className="mt-2 text-sm text-haze">
                      {piece.format}.{" "}
                      {answer === "accepted" ? (
                        <span className="font-semibold text-mint">Said yes</span>
                      ) : answer === "suggested" ? (
                        <span className="font-semibold text-sun">Suggested a change</span>
                      ) : answer === "declined" ? (
                        <span className="font-semibold text-pink">Declined</span>
                      ) : (
                        <Link href={`/offer/${c.id}`} className="underline underline-offset-4">
                          Offer sent
                        </Link>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          <Budget spent={campaign.spent} total={brief.budget} />

          <div className="mt-10 flex flex-col gap-3">
            <button className={`${button.primary} w-full`} onClick={copy}>
              {copied ? "Campaign copied" : "Copy campaign"}
            </button>
            <button
              className={`${button.quiet} w-full`}
              onClick={() => {
                store.reset();
                router.push("/");
              }}
            >
              Start a new brief
            </button>
          </div>
        </>
      )}
    </Screen>
  );
}

function Budget({ spent, total }: { spent: number; total: number }) {
  const share = Math.min(1, spent / Math.max(total, 1));
  return (
    <section className="mt-8" aria-label="Budget">
      <div className="flex items-baseline justify-between">
        <p className="font-display text-3xl font-extrabold">{euro(spent)}</p>
        <p className="text-sm text-haze">of {euro(total)}, {euro(Math.max(0, total - spent))} left</p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-stage">
        <div className="h-full rounded-full bg-sun" style={{ width: `${share * 100}%` }} />
      </div>
    </section>
  );
}
