"use client";

// Developer-only Verification Review Queue (/dev).
// Shows all incoming artist verification requests, each with the automated AI/Bot Pre-Check report,
// a curated Link Tree for manual verification, and Approve (creates the real account) / Reject buttons.
import { useCallback, useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { CheckIcon, button, wrap } from "@/components/ui";
import { euro, formatFollowers } from "@/lib/format";
import { getJson, useSession } from "@/lib/session";
import { post } from "@/lib/store";
import type { VerificationRequest, VerificationRequestStatus } from "@/lib/types";

type Filter = "pending" | "approved" | "rejected" | "all";

export default function DevReviewQueuePage() {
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
        <div className={`${wrap} py-16 text-center`}>
          <h1 className="display text-4xl">Developer access only</h1>
          <p className="mt-2 text-soft">This verification queue is restricted to the developer account.</p>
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
      <div className={`${wrap} py-8 md:py-12`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full bg-ink px-3 py-1 text-xs font-bold text-key">
              DEVELOPER MODERATION · MANUAL GREEN LIGHT
            </span>
            <h1 className="display mt-3 text-[clamp(2.8rem,5.8vw,4.8rem)]">Creator verification queue</h1>
            <p className="mt-2 max-w-[62ch] text-soft">
              Every creator signup runs through the automated AI pre-check first, then lands here with a verification
              Link Tree. Accounts are created <strong>only</strong> after you click Approve.
            </p>
          </div>
          <button type="button" onClick={load} className={button.quiet}>
            Refresh queue
          </button>
        </div>

        {/* Filter pills */}
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter verification requests">
          {(["pending", "approved", "rejected", "all"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors ${
                filter === f ? "bg-ink text-white" : "bg-floor text-ink hover:bg-line/70"
              }`}
            >
              {f} ({counts[f]})
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-6 font-semibold text-alert">
            {error}
          </p>
        )}

        {!requests && !error && <div role="status" className="mt-8 h-48 animate-pulse rounded-2xl bg-floor" />}

        {requests && visible.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-line bg-floor/50 p-10 text-center">
            <p className="text-lg font-bold">No {filter === "all" ? "" : filter} verification requests</p>
            <p className="mt-1 text-sm text-soft">New creator signups from /signup will appear here automatically.</p>
          </div>
        )}

        <div className="mt-8 space-y-6">
          {visible.map((req) => (
            <article key={req.id} className="overflow-hidden rounded-2xl border-2 border-line bg-wall">
              {/* Header row */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-floor/50 p-5 md:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={req.status} />
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        req.botReport.status === "green" ? "bg-key text-ink" : "bg-alert text-white"
                      }`}
                    >
                      {req.botReport.status === "green"
                        ? `AI Green Light · ${req.botReport.score}/100`
                        : `AI Flagged · ${req.botReport.score}/100`}
                    </span>
                    <span className="text-xs text-soft">
                      Username: <strong className="text-ink">{req.username}</strong> · Email:{" "}
                      <strong className="text-ink">{req.email}</strong>
                    </span>
                  </div>
                  <h2 className="display mt-2 text-4xl">{req.artistName}</h2>
                  <p className="mt-1 text-sm font-semibold">
                    {req.handle} · {req.specialization} · {req.setup} · {req.city}
                  </p>
                </div>

                <div className="text-right text-sm">
                  <p className="font-bold tabular-nums">{formatFollowers(req.spotifyListeners)} Spotify/mo</p>
                  <p className="text-xs text-soft">Usual fee: {euro(req.fee)}</p>
                </div>
              </div>

              {/* Body: Left = AI Pre-Check Report + Profile details | Right = Manual Verification Link Tree + Decision */}
              <div className="grid gap-6 p-5 md:p-6 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="space-y-4">
                  <div className="rounded-xl bg-floor p-4 text-sm">
                    <p className="text-xs font-bold uppercase tracking-wide text-soft">Automated AI / Bot Pre-Check Report</p>
                    <p className="mt-1.5 font-semibold leading-snug">{req.botReport.summary}</p>
                    <ul className="mt-3 space-y-2 text-xs">
                      {req.botReport.checks.map((chk) => (
                        <li key={chk.label} className="flex items-start gap-2 rounded-lg bg-wall p-2.5">
                          <span
                            className={`mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              chk.passed ? "bg-key text-ink" : "bg-alert text-white"
                            }`}
                          >
                            {chk.passed ? <CheckIcon className="size-3" /> : "!"}
                          </span>
                          <div>
                            <p className="font-bold">{chk.label}</p>
                            <p className="text-soft">{chk.detail}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-2">
                    <div className="rounded-xl border border-line p-3.5">
                      <p className="font-bold text-ink">Local buzz &amp; proof</p>
                      <p className="mt-1 text-soft">{req.localBuzz}</p>
                    </div>
                    <div className="rounded-xl border border-line p-3.5">
                      <p className="font-bold text-ink">Bio &amp; live demo</p>
                      <p className="mt-1 text-soft">
                        <strong>{req.demoTitle}</strong> — {req.bio}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Manual Review Link Tree + Approve / Reject */}
                <div className="flex flex-col justify-between gap-5 rounded-xl border border-line bg-floor/40 p-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-soft">
                      Manual Verification Link Tree
                    </p>
                    <p className="mt-1 text-xs text-soft">
                      Open these links to manually confirm the creator&apos;s real content matches their description:
                    </p>
                    <ul className="mt-3 space-y-2">
                      {req.botReport.linkTree.map((item) => (
                        <li key={item.label}>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between gap-2 rounded-lg border border-ink/15 bg-wall px-3.5 py-2.5 text-xs font-bold text-ink hover:border-ink hover:bg-key/20"
                          >
                            <span className="truncate">{item.label}</span>
                            <span className="shrink-0 text-soft">↗</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {req.status === "pending" ? (
                    <div className="space-y-2 border-t border-line pt-4">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => decide(req.id, "approve")}
                        className={`${button.primary} w-full text-sm`}
                      >
                        {busyId === req.id ? "Creating account…" : "Approve & Create Account (Green Light)"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => decide(req.id, "reject")}
                        className={`${button.quiet} w-full text-sm`}
                      >
                        Reject request
                      </button>
                    </div>
                  ) : req.status === "approved" ? (
                    <div className="rounded-lg bg-key p-3.5 text-xs">
                      <p className="font-bold">Green light granted — account created!</p>
                      <p className="mt-0.5">
                        <strong>{req.username}</strong> can now log in, and approval email was sent to{" "}
                        <strong>{req.email}</strong>.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-wall p-3.5 text-xs text-soft">
                      <p className="font-bold text-alert">Request rejected</p>
                      <p className="mt-0.5">No account was created. Rejection email sent to {req.email}.</p>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </Shell>
  );
}

function StatusPill({ status }: { status: VerificationRequestStatus }) {
  if (status === "approved") {
    return <span className="rounded-full bg-key px-3 py-0.5 text-xs font-bold text-ink">Approved</span>;
  }
  if (status === "rejected") {
    return <span className="rounded-full bg-alert px-3 py-0.5 text-xs font-bold text-white">Rejected</span>;
  }
  return <span className="rounded-full bg-ink px-3 py-0.5 text-xs font-bold text-white">Pending review</span>;
}
