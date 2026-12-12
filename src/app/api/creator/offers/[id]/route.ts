// Creator accounts only, and only for offers sent to this creator.
// GET → { offer, creator }                            Opens the offer and marks it read.
// POST { answer, note } → { offer }                   Answers it: accepted, declined, suggested, or pending to undo.
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import type { OfferStatus } from "@/lib/types";

const ANSWERS: OfferStatus[] = ["accepted", "declined", "suggested", "pending"];

export async function GET(_request: Request, ctx: RouteContext<"/api/creator/offers/[id]">) {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  const { id } = await ctx.params;
  const offer = await repo.openOfferForCreator(id, user.creatorId!);
  if (!offer) return Response.json({ error: "We couldn't find that offer." }, { status: 404 });
  return Response.json({ offer, creator: await repo.getCreator(offer.creatorId) });
}

export async function POST(request: Request, ctx: RouteContext<"/api/creator/offers/[id]">) {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  const { id } = await ctx.params;
  const body = await request.json().catch(() => null);
  const answer = ANSWERS.find((a) => a === body?.answer);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "";
  if (!answer) return Response.json({ error: "Answer with accepted, declined or suggested." }, { status: 400 });
  if (answer === "suggested" && !note) return Response.json({ error: "Write what you'd change." }, { status: 400 });
  const offer = await repo.answerOffer(id, user.creatorId!, answer, note);
  if (!offer) return Response.json({ error: "We couldn't find that offer." }, { status: 404 });
  if (offer === "posted") return Response.json({ error: "This one is already posted, so the answer can't change." }, { status: 409 });
  return Response.json({ offer });
}
