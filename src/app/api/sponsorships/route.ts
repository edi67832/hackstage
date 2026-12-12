// Concert opening-slot sponsorships stored in Supabase.
// GET    → { sponsorships }
// POST   { eventId, brandName, product, amountEur, deliverable, perkCode? } → { sponsorship }  (business only)
// DELETE { eventId } → { ok: true }  (sponsoring business only)
import { getEvent } from "@/data/events";
import { requireUser } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";
import * as repo from "@/lib/server/repo";

export async function GET() {
  const sponsorships = await repo.listSlotSponsorships();
  return Response.json({ sponsorships });
}

export async function POST(request: Request) {
  const limited = rateLimit(request, "sponsorships", 20, 5 * 60 * 1000);
  if (limited) return limited;
  const { user, error } = await requireUser("business");
  if (error) return error;

  const body = await request.json().catch(() => null);
  const eventId = typeof body?.eventId === "string" ? body.eventId.trim() : "";
  const brandName = typeof body?.brandName === "string" ? body.brandName.trim().slice(0, 80) : "";
  const product = typeof body?.product === "string" ? body.product.trim().slice(0, 100) : "";
  const deliverable = typeof body?.deliverable === "string" ? body.deliverable.trim().slice(0, 240) : "";
  const rawPerk = typeof body?.perkCode === "string" ? body.perkCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24) : "";
  const amountEur = Math.round(Number(body?.amountEur));

  const event = getEvent(eventId);
  if (!event || !event.scoutSlot) {
    return Response.json({ error: "Open concert slot not found." }, { status: 404 });
  }
  if (event.scoutSlot.slotMode !== "sponsored") {
    return Response.json(
      { error: "This venue uses fan-backed opener selection rather than brand sponsorship." },
      { status: 400 },
    );
  }
  if (!brandName) {
    return Response.json({ error: "Enter your brand name." }, { status: 400 });
  }
  if (!product) {
    return Response.json({ error: "Enter the product or drop you're featuring." }, { status: 400 });
  }
  if (deliverable.length < 5) {
    return Response.json({ error: "Describe what the opening artist posts in exchange." }, { status: 400 });
  }
  if (!Number.isFinite(amountEur) || amountEur < event.scoutSlot.feeEur || amountEur > 50000) {
    return Response.json(
      { error: `Sponsorship must cover at least the artist's €${event.scoutSlot.feeEur} opening fee.` },
      { status: 400 },
    );
  }

  const saved = await repo.upsertSlotSponsorship({
    eventId: event.id,
    businessId: user.id,
    brandName,
    product,
    amountEur,
    deliverable,
    perkCode: rawPerk,
  });
  if (saved === "taken") {
    return Response.json({ error: "Another brand is already sponsoring this opening slot." }, { status: 409 });
  }
  return Response.json({ sponsorship: saved });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireUser("business");
  if (error) return error;

  const url = new URL(request.url);
  const body = await request.json().catch(() => null);
  const eventId =
    (typeof body?.eventId === "string" ? body.eventId.trim() : "") ||
    (url.searchParams.get("eventId")?.trim() ?? "");

  if (!eventId) {
    return Response.json({ error: "Missing eventId." }, { status: 400 });
  }

  const deleted = await repo.deleteSlotSponsorship(eventId, user.id);
  if (!deleted) {
    return Response.json({ error: "Sponsorship not found for your account." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
