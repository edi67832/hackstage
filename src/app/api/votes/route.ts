// Ticket-backed "Vote Your Opener" live crowd signal backed by Supabase.
// Fan votes help the concert organizer & scout make the final opening act decision.
// GET  → { nomineesByEvent, totalVotes, totalTickets }
// POST { eventId, ticketId, nomineeId } → { nomineesByEvent, totalVotes, totalTickets, votedNomineeId }
import { getEvent } from "@/data/events";
import { BASE_OPENER_NOMINEES } from "@/data/nominees";
import { rateLimit } from "@/lib/server/rate-limit";
import * as repo from "@/lib/server/repo";
import type { OpenerNominee } from "@/lib/types";

async function buildSnapshot() {
  const [studioNominees, voteCounts, ticketCounts] = await Promise.all([
    repo.listStudioNomineesByEvent(),
    repo.getOpenerVoteCounts(),
    repo.getEventTicketCounts(),
  ]);

  const eventIds = new Set([...Object.keys(BASE_OPENER_NOMINEES), ...Object.keys(studioNominees)]);
  const nomineesByEvent: Record<string, OpenerNominee[]> = {};

  for (const eventId of eventIds) {
    const ev = getEvent(eventId);
    if (!ev?.scoutSlot || ev.scoutSlot.slotMode !== "voting") continue;
    const base = BASE_OPENER_NOMINEES[eventId] ?? [];
    const studio = studioNominees[eventId] ?? [];
    const seenNames = new Set<string>();
    const combined: Omit<OpenerNominee, "votes">[] = [];
    for (const n of [...studio, ...base]) {
      const key = n.name.trim().toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      combined.push(n);
    }

    const counts = voteCounts.byEventAndNominee[eventId] ?? {};
    nomineesByEvent[eventId] = combined
      .map((n) => ({ ...n, votes: counts[n.id] ?? 0 }))
      .sort((a, b) => b.votes - a.votes);
  }

  const totalTickets = Object.values(ticketCounts).reduce((sum, n) => sum + n, 0);
  return { nomineesByEvent, totalVotes: voteCounts.totalVotes, totalTickets };
}

export async function GET() {
  return Response.json(await buildSnapshot());
}

export async function POST(request: Request) {
  const limited = rateLimit(request, "opener_votes", 30, 5 * 60 * 1000);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const eventId = typeof body?.eventId === "string" ? body.eventId.trim() : "";
  const ticketId = typeof body?.ticketId === "string" ? body.ticketId.trim() : "";
  const nomineeId = typeof body?.nomineeId === "string" ? body.nomineeId.trim() : "";

  const event = getEvent(eventId);
  if (!event || !event.scoutSlot) {
    return Response.json({ error: "Open concert slot not found." }, { status: 404 });
  }
  if (event.scoutSlot.slotMode !== "voting") {
    return Response.json(
      { error: "This venue's opening slot is brand-sponsored rather than fan-voted." },
      { status: 400 },
    );
  }
  if (!ticketId || !nomineeId) {
    return Response.json({ error: "A valid ticket and artist selection are required." }, { status: 400 });
  }

  const snapshot = await buildSnapshot();
  const nominee = (snapshot.nomineesByEvent[eventId] ?? []).find((n) => n.id === nomineeId);
  if (!nominee) {
    return Response.json({ error: "Artist nominee not found for this concert." }, { status: 404 });
  }

  const result = await repo.castOpenerVote({
    eventId,
    ticketId,
    nomineeId: nominee.id,
    nomineeName: nominee.name,
  });
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  const updated = await buildSnapshot();
  return Response.json({ ...updated, votedNomineeId: nominee.id });
}
