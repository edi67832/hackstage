// Public + signed-in event ticket orders and live event counts.
// GET  → { tickets, counts, acceptedOpeningActs }
// POST { eventId, quantity } → { ticket }
import { getEvent } from "@/data/events";
import { getUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export async function GET() {
  const user = await getUser();
  const [tickets, counts, acceptedOpeningActs] = await Promise.all([
    user ? repo.listTicketOrders(user.id) : Promise.resolve([]),
    repo.getEventTicketCounts(),
    repo.listAcceptedOpeningActs(),
  ]);
  return Response.json({ tickets, counts, acceptedOpeningActs });
}

export async function POST(request: Request) {
  const user = await getUser();
  const body = await request.json().catch(() => null);
  const eventId = typeof body?.eventId === "string" ? body.eventId.trim() : "";
  const quantity = typeof body?.quantity === "number" ? Math.round(body.quantity) : 0;

  const event = getEvent(eventId);
  if (!event) {
    return Response.json({ error: "Event not found." }, { status: 404 });
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 6) {
    return Response.json({ error: "Choose between 1 and 6 tickets." }, { status: 400 });
  }

  const ticket = await repo.createTicketOrder({
    userId: user?.id ?? null,
    eventId: event.id,
    quantity,
    priceEur: event.priceEur,
  });
  return Response.json({ ticket });
}
