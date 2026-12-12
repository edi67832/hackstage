// GET → { stats }  The signed-in account's dashboard numbers for the last six months.
// Businesses get BusinessStats, creators get CreatorStats (see lib/types.ts).
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import { businessStats, creatorStats } from "@/lib/server/stats";

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  if (user.isDeveloper) {
    await repo.ensureDevAccountSeeded(user.id, user.creatorId);
  }
  const stats =
    user.role === "business"
      ? businessStats(await repo.businessActivity(user.id))
      : creatorStats(await repo.creatorActivity(user.creatorId!));
  return Response.json({ stats });
}
