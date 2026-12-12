// Developer-only Live Opener Leaderboard & 1-click Opening Act confirmation.
// GET    → { events, totalVotes, totalTickets }
// POST   { eventId, nomineeId } → { events, totalVotes, totalTickets, confirmed }
// DELETE { eventId } → { events, totalVotes, totalTickets }
import { EVENTS, getEvent } from "@/data/events";
import { BASE_OPENER_NOMINEES } from "@/data/nominees";
import { getUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export type DevOpenerCandidate = {
  id: string;
  name: string;
  handle: string;
  specialization: string;
  city: string;
  votes: number;
  fromStudio: boolean;
  pitch?: string;
  fitScore?: number;
  scoutVerdict?: string;
  pitchStatus?: string;
};

export type DevOpenerEventSummary = {
  eventId: string;
  title: string;
  venue: string;
  city: string;
  date: string;
  slotMode: "voting" | "sponsored";
  scoutName: string;
  feeEur: number;
  ticketCount: number;
  totalVotes: number;
  confirmedOpener: repo.ConfirmedOpener | null;
  candidates: DevOpenerCandidate[];
};

async function buildDevOpenersSnapshot() {
  const [pitchesByEvent, voteCounts, ticketCounts, confirmedByEvent] = await Promise.all([
    repo.listAllScoutPitchesByEvent(),
    repo.getOpenerVoteCounts(),
    repo.getEventTicketCounts(),
    repo.getConfirmedOpeners(),
  ]);

  const events: DevOpenerEventSummary[] = [];

  for (const ev of EVENTS) {
    if (!ev.scoutSlot) continue;
    const isVoting = ev.scoutSlot.slotMode === "voting";
    const pitches = pitchesByEvent[ev.id] ?? [];
    const base = isVoting ? (BASE_OPENER_NOMINEES[ev.id] ?? []) : [];
    const confirmed = confirmedByEvent[ev.id] ?? null;

    // Show every voting event, plus any sponsored event that has incoming studio pitches or a confirmed opener.
    if (!isVoting && pitches.length === 0 && !confirmed) continue;

    const counts = voteCounts.byEventAndNominee[ev.id] ?? {};
    const seenNames = new Set<string>();
    const candidates: DevOpenerCandidate[] = [];

    for (const p of pitches) {
      const key = p.attachedProfile.name.trim().toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      candidates.push({
        id: p.nomineeId,
        name: p.attachedProfile.name,
        handle: p.attachedProfile.handle,
        specialization: p.attachedProfile.specialization,
        city: p.attachedProfile.city,
        votes: counts[p.nomineeId] ?? 0,
        fromStudio: true,
        pitch: p.pitch,
        fitScore: p.fitScore,
        scoutVerdict: p.scoutVerdict,
        pitchStatus: p.status,
      });
    }

    for (const b of base) {
      const key = b.name.trim().toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      candidates.push({
        id: b.id,
        name: b.name,
        handle: b.handle,
        specialization: b.specialization,
        city: b.city,
        votes: counts[b.id] ?? 0,
        fromStudio: false,
      });
    }

    candidates.sort((a, b) => b.votes - a.votes || Number(b.fromStudio) - Number(a.fromStudio));
    const eventTotalVotes = candidates.reduce((sum, c) => sum + c.votes, 0);

    events.push({
      eventId: ev.id,
      title: ev.title,
      venue: ev.venue,
      city: ev.city,
      date: ev.date,
      slotMode: ev.scoutSlot.slotMode,
      scoutName: ev.scoutSlot.scoutName,
      feeEur: ev.scoutSlot.feeEur,
      ticketCount: ticketCounts[ev.id] ?? 0,
      totalVotes: eventTotalVotes,
      confirmedOpener: confirmed,
      candidates,
    });
  }

  const totalTickets = Object.values(ticketCounts).reduce((sum, n) => sum + n, 0);
  return { events, totalVotes: voteCounts.totalVotes, totalTickets };
}

export async function GET() {
  const user = await getUser();
  if (!user?.isDeveloper) {
    return Response.json({ error: "Developer access required." }, { status: 403 });
  }
  return Response.json(await buildDevOpenersSnapshot());
}

export async function POST(request: Request) {
  const user = await getUser();
  if (!user?.isDeveloper) {
    return Response.json({ error: "Developer access required." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const eventId = typeof body?.eventId === "string" ? body.eventId.trim() : "";
  const nomineeId = typeof body?.nomineeId === "string" ? body.nomineeId.trim() : "";

  const ev = getEvent(eventId);
  if (!ev?.scoutSlot) {
    return Response.json({ error: "Event not found." }, { status: 404 });
  }

  const snapshot = await buildDevOpenersSnapshot();
  const evSummary = snapshot.events.find((e) => e.eventId === eventId);
  const candidate = evSummary?.candidates.find((c) => c.id === nomineeId);
  if (!candidate) {
    return Response.json({ error: "Candidate not found for this concert." }, { status: 404 });
  }

  const confirmed = await repo.confirmOpeningAct(eventId, {
    id: candidate.id,
    name: candidate.name,
    specialization: candidate.specialization,
  });

  const updated = await buildDevOpenersSnapshot();
  return Response.json({ ...updated, confirmed });
}

export async function DELETE(request: Request) {
  const user = await getUser();
  if (!user?.isDeveloper) {
    return Response.json({ error: "Developer access required." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const eventId = typeof body?.eventId === "string" ? body.eventId.trim() : "";
  if (!eventId || !getEvent(eventId)) {
    return Response.json({ error: "Event not found." }, { status: 404 });
  }

  await repo.clearConfirmedOpeningAct(eventId);
  const updated = await buildDevOpenersSnapshot();
  return Response.json(updated);
}
