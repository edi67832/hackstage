// GET → { offers }  Every offer sent to the signed-in creator, newest first. Creator accounts only.
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export async function GET() {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  if (user.isDeveloper) {
    await repo.ensureDevAccountSeeded(user.id, user.creatorId);
  }
  return Response.json({ offers: await repo.listOffersForCreator(user.creatorId!) });
}
