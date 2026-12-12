"use client";

// The draft campaign: the picked cast, the plan and the budget, then one button that
// sends every creator their offer. After that the campaign lives under Sent.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CampaignBoard } from "@/components/CampaignBoard";
import { Shell } from "@/components/Shell";
import { button } from "@/components/ui";
import { t } from "@/lib/i18n";
import { usePhrases } from "@/lib/phrases";
import { useSession } from "@/lib/session";
import { post, useStore } from "@/lib/store";
import { offerFee } from "@/lib/templates";
import type { Campaign } from "@/lib/types";

export default function CampaignPage() {
  const { say } = usePhrases();
  const store = useStore();
  const router = useRouter();
  const { user } = useSession();
  const { brief, picked, campaign, campaignLang, matches, lang } = store;
  const copy = t(lang).campaign;
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const isBusiness = user?.role === "business";
  const leaving = useRef(false);

  // The draft is done once its offers are sent: clear it as this page is hidden or removed,
  // and free the button for the next campaign.
  useEffect(() => () => {
    if (!leaving.current) return;
    leaving.current = false;
    setSending(false);
    store.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run on leaving only
  }, []);

  useEffect(() => {
    if (!store.ready || !isBusiness) return;
    if (!brief || picked.length === 0) {
      router.replace(brief ? "/casting" : "/studio/brief");
      return;
    }
    // A plan the AI wrote in the other language is written again.
    if (campaign && (!campaignLang || campaignLang === lang)) return;
    let cancelled = false;
    post<{ campaign: Campaign; source: "ai" | "fallback" }>("/api/campaign", { brief, creatorIds: picked, lang })
      .then(({ campaign, source }) => !cancelled && store.update({ campaign, campaignLang: source === "ai" ? lang : null }))
      .catch((e) => !cancelled && !campaign && setError(e instanceof Error ? e.message : copy.loadError));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- build once per set of picks
  }, [store.ready, isBusiness, brief, picked, campaign, campaignLang, lang, attempt]);

  if (!brief || picked.length === 0) return <Shell current="campaign">{null}</Shell>;

  const all = matches ? [...matches.lineup, ...matches.cut].map((m) => m.creator) : [];
  const cast = picked.flatMap((id) => all.filter((c) => c.id === id));
  const fees = Object.fromEntries(cast.map((c) => [c.id, offerFee(brief, c)]));

  async function send() {
    if (!campaign || !brief) return;
    setSending(true);
    setSendError("");
    try {
      const { id } = await post<{ id: string }>("/api/campaigns", { brief, campaign, creatorIds: picked, lang });
      // Leave first: clearing the draft while still here would bounce this page back to the brief.
      leaving.current = true;
      router.push(`/campaigns/${id}?sent=1`);
    } catch (e) {
      setSendError(e instanceof Error ? e.message : copy.sendError);
      setSending(false);
    }
  }

  const sendButton = (
    <button className={`${button.primary} max-md:w-full`} onClick={send} disabled={sending}>
      {sending ? copy.sending : copy.sendOffers(cast.length)}
    </button>
  );

  return (
    <Shell current="campaign">
      {campaign ? (
        <CampaignBoard
          brief={brief}
          campaign={campaign}
          creators={cast}
          fees={fees}
          changeCast
          headAction={sendButton}
          actions={(copyPlan, copied) => (
            <>
              {sendButton}
              <button className={`${button.quiet} max-md:w-full`} onClick={copyPlan} aria-live="polite">
                {copied || copy.copyPlan}
              </button>
              <button
                className={`${button.quiet} max-md:w-full`}
                onClick={() => {
                  store.reset();
                  router.push("/studio/brief");
                }}
              >
                {copy.startNewBrief}
              </button>
              {sendError && (
                <p role="alert" className="w-full font-semibold text-alert">
                  {say(sendError)}
                </p>
              )}
            </>
          )}
        />
      ) : (
        <section className="flex-1 bg-stage">
          <div className="mx-auto w-full max-w-[1320px] px-5 py-16 md:px-10">
            {error ? (
              <div role="alert">
                <p className="text-lg font-bold">{say(error)}</p>
                <button
                  className={`${button.primary} mt-4`}
                  onClick={() => {
                    setError("");
                    setAttempt((a) => a + 1);
                  }}
                >
                  {copy.tryAgain}
                </button>
              </div>
            ) : (
              <p role="status" className="display t1 animate-pulse">
                {copy.writing}
              </p>
            )}
          </div>
        </section>
      )}
    </Shell>
  );
}
