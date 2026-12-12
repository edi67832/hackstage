// Creator scout interview pitches & status updates stored in Supabase.
// GET   → { requests }
// POST  { ...application } → { request }
// PATCH { eventId, status, counterNote? } → { request }
import { getEvent } from "@/data/events";
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import type { ScoutApplication, ScoutApplicationStatus } from "@/lib/types";

const STATUSES = new Set<ScoutApplicationStatus>(["requested", "accepted", "declined", "suggested"]);

export async function GET() {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  const requests = await repo.listScoutApplications(user.id);
  return Response.json({ requests });
}

export async function POST(request: Request) {
  const { user, error } = await requireUser("creator");
  if (error) return error;

  const body = await request.json().catch(() => null);
  const eventId = typeof body?.eventId === "string" ? body.eventId.trim() : "";
  const pitch = typeof body?.pitch === "string" ? body.pitch.trim().slice(0, 2000) : "";

  const event = getEvent(eventId);
  if (!event || !event.scoutSlot) {
    return Response.json({ error: "Open event slot not found." }, { status: 404 });
  }
  if (pitch.length < 5) {
    return Response.json({ error: "Write a short pitch for the scout." }, { status: 400 });
  }

  const attached = body?.attachedProfile;
  if (!attached || typeof attached.name !== "string") {
    return Response.json({ error: "Attached artist profile is required." }, { status: 400 });
  }

  const app: ScoutApplication = {
    eventId: event.id,
    pitch,
    attachedProfile: {
      name: String(attached.name).slice(0, 120),
      handle: String(attached.handle ?? "").slice(0, 60),
      specialization: String(attached.specialization ?? "").slice(0, 160),
      setup: String(attached.setup ?? "").slice(0, 60),
      city: String(attached.city ?? "").slice(0, 80),
      spotifyListeners: Math.max(0, Math.round(Number(attached.spotifyListeners) || 0)),
      localBuzz: String(attached.localBuzz ?? "").slice(0, 500),
      demoTitle: String(attached.demoTitle ?? "").slice(0, 160),
    },
    fitScore: Math.min(100, Math.max(0, Math.round(Number(body?.fitScore) || 75))),
    scoutVerdict: typeof body?.scoutVerdict === "string" ? body.scoutVerdict.slice(0, 300) : "",
    scoutNotes: Array.isArray(body?.scoutNotes)
      ? body.scoutNotes.filter((n: unknown): n is string => typeof n === "string").slice(0, 5)
      : [],
    offerFee: event.scoutSlot.feeEur,
    status: "requested",
    submittedAt:
      typeof body?.submittedAt === "string" && body.submittedAt.trim()
        ? body.submittedAt.trim().slice(0, 40)
        : new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
  };

  const saved = await repo.upsertScoutApplication(user.id, app);
  return Response.json({ request: saved });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireUser("creator");
  if (error) return error;

  const body = await request.json().catch(() => null);
  const eventId = typeof body?.eventId === "string" ? body.eventId.trim() : "";
  const status = body?.status as ScoutApplicationStatus;
  const counterNote = typeof body?.counterNote === "string" ? body.counterNote.trim().slice(0, 500) : undefined;

  if (!eventId || !STATUSES.has(status)) {
    return Response.json({ error: "Invalid status update." }, { status: 400 });
  }

  const updated = await repo.updateScoutApplicationStatus(user.id, eventId, status, counterNote);
  if (!updated) {
    return Response.json({ error: "Request not found." }, { status: 404 });
  }
  return Response.json({ request: updated });
}
