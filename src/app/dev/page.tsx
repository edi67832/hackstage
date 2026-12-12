"use client";

// Developer-only Verification Review Queue (/dev).
// Shows all incoming artist verification requests, each with the automated AI/Bot Pre-Check report,
// a curated Link Tree for manual verification, and Approve (creates the real account) / Reject buttons.
import { useCallback, useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { CheckIcon, PageTitle, button, chip, textLink, wrap } from "@/components/ui";
import { euro, formatFollowers } from "@/lib/format";
import { usePhrases, type Phrase } from "@/lib/phrases";
import { getJson, useSession } from "@/lib/session";
import { post } from "@/lib/store";
import type { VerificationRequest } from "@/lib/types";

type Filter = "pending" | "approved" | "rejected" | "all";

const NONE: Record<Filter, Phrase> = {
  pending: "No pending verification requests",
  approved: "No approved verification requests",
  rejected: "No rejected verification requests",
  all: "No verification requests",
};

export default function DevReviewQueuePage() {
  const { tr, rich, say } = usePhrases();
  const { user } = useSession();
  const [requests, setRequests] = useState<VerificationRequest[] | null>(null);
  const [filter, setFilter] = useState<Filter>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const { requests } = await getJson<{ requests: VerificationRequest[] }>("/api/verification-requests");
      setRequests(requests);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load verification requests.");
    }
  }, []);

  useEffect(() => {
    if (!user?.isDeveloper) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch queue once for developer
    load();
  }, [user?.isDeveloper, load]);

  async function decide(id: string, action: "approve" | "reject") {
    setBusyId(id);
    setError("");
    try {
      const { request } = await post<{ request: VerificationRequest }>(`/api/verification-requests/${id}`, { action });
      setRequests((prev) => prev?.map((r) => (r.id === id ? request : r)) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save decision.");
    } finally {
      setBusyId(null);
    }
  }

  if (user && !user.isDeveloper) {
    return (
      <Shell current="dev" role="any">
        <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
          <PageTitle title={tr("Developer access only")}>{tr("This verification queue is restricted to the developer account.")}</PageTitle>
        </div>
      </Shell>
    );
  }

  const all = requests ?? [];
  const counts: Record<Filter, number> = {
    pending: all.filter((r) => r.status === "pending").length,
    approved: all.filter((r) => r.status === "approved").length,
    rejected: all.filter((r) => r.status === "rejected").length,
    all: all.length,
  };
  const visible = filter === "all" ? all : all.filter((r) => r.status === filter);

  return (
    <Shell current="dev" role="any">
      <div className={`${wrap} pt-6 pb-16 md:pt-10`}>
        <PageTitle
          title={tr("Creators to check")}
          aside={
            <button type="button" onClick={load} className={button.quiet}>
              {tr("Refresh")}
            </button>
          }
        >
          {tr("An automatic check runs first. Open the links, make sure the person is real, then approve. Their account only exists after that.")}
        </PageTitle>

        <div className="mt-8 flex flex-wrap gap-1.5" role="group" aria-label={tr("Filter verification requests")}>
          {(["pending", "approved", "rejected", "all"] as Filter[]).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={chip}>
              <span className="inline-block first-letter:uppercase">{tr(f)}</span>&nbsp;({counts[f]})
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-6 font-semibold text-alert">
            {say(error)}
          </p>
        )}

        {!requests && !error && <div role="status" className="mt-8 h-48 animate-pulse bg-floor" />}

        {requests && visible.length === 0 && (
          <div className="mt-8 border-t-2 border-ink pt-6">
            <p className="display t3">{tr(NONE[filter])}</p>
            <p className="mt-2 text-soft">{tr("New creators show up here as soon as they sign up.")}</p>
          </div>
        )}

        {visible.length > 0 && (
          <ul className="mt-8 border-t-2 border-ink">
            {visible.map((req) => (
              <li key={req.id} className="grid gap-x-14 gap-y-8 border-b border-line py-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <div>
                  <h2 className="display t2">{req.artistName}</h2>
                  <p className="mt-2 text-lg">
                    {say(req.specialization)}, {say(req.setup)}, {say(req.city)}
                  </p>
                  <p className="mt-1 text-soft">{say(req.bio)}</p>

                  <dl className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                    <Fact name={tr("Social handle")}>{req.handle}</Fact>
                    <Fact name={tr("Username")}>{req.username}</Fact>
                    <Fact name={tr("Email")}>{req.email}</Fact>
                    <Fact name={tr("Spotify listeners/mo")}>{formatFollowers(req.spotifyListeners)}</Fact>
                    <Fact name={tr("Usual fee (€)")}>{euro(req.fee)}</Fact>
                    <Fact name={tr("Live demo / track title")}>{req.demoTitle}</Fact>
                    <div className="sm:col-span-2">
                      <Fact name={tr("Where people already know you")}>{say(req.localBuzz)}</Fact>
                    </div>
                  </dl>
                </div>

                <div className="space-y-7">
                  <section aria-label={tr("Automatic check")}>
                    <h3 className="display t3">{tr("Automatic check: {score} of 100", { score: req.botReport.score })}</h3>
                    <ul className="mt-3 space-y-3">
                      {req.botReport.checks.map((chk) => (
                        <li key={chk.label} className="flex items-start gap-3">
                          <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${chk.passed ? "bg-key" : "bg-alert text-white"}`}>
                            {chk.passed ? <CheckIcon className="size-3.5" /> : "!"}
                            <span className="sr-only">{chk.passed ? tr("Passed") : tr("Needs a look")}</span>
                          </span>
                          <div>
                            <p className="font-semibold">{say(chk.label)}</p>
                            <p className="text-soft">{say(chk.detail)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section aria-label={tr("Links to open")}>
                    <h3 className="display t3">{tr("Links to open")}</h3>
                    <ul className="mt-1">
                      {req.botReport.linkTree.map((item) => (
                        <li key={item.label}>
                          <a href={item.url} target="_blank" rel="noreferrer" className={`${textLink} inline-flex min-h-11 items-center`}>
                            {say(item.label)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>

                  {req.status === "pending" ? (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={busyId === req.id} onClick={() => decide(req.id, "approve")} className={button.yes}>
                        {busyId === req.id ? tr("Creating account…") : tr("Approve")}
                      </button>
                      <button type="button" disabled={busyId === req.id} onClick={() => decide(req.id, "reject")} className={button.quiet}>
                        {tr("Reject request")}
                      </button>
                    </div>
                  ) : req.status === "approved" ? (
                    <div className="bg-key p-5">
                      <p className="display t3">{tr("Approved")}</p>
                      <p className="mt-1.5">
                        {rich("**{username}** can log in now. Let them know at **{email}**.", { username: req.username, email: req.email })}
                      </p>
                    </div>
                  ) : (
                    <div className="bg-floor p-5">
                      <p className="display t3 text-alert">{tr("Request rejected")}</p>
                      <p className="mt-1.5">{tr("No account was created. Let them know at {email}.", { email: req.email })}</p>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-soft">{name}</dt>
      <dd className="font-semibold break-words">{children}</dd>
    </div>
  );
}
