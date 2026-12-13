// GET → { stats }  The signed-in account's dashboard numbers for the last six months.
// Businesses get BusinessStats, creators get CreatorStats (see lib/types.ts).
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import { businessStats, creatorStats } from "@/lib/server/stats";
import { isSupabaseConfigured } from "@/lib/server/supabase";

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  // Running locally without Supabase (no .env.local): show sample numbers so the dashboard can still be viewed.
  if (!isSupabaseConfigured() && process.env.NODE_ENV === "development") {
    const months = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
    const stats =
      user.role === "business"
        ? { role: "business", months: months.map((month, i) => ({ month, spent: [400, 900, 650, 1400, 1100, 1800][i], revenue: [900, 1500, 1300, 3200, 2600, 4100][i], views: [12000, 30000, 21000, 52000, 40000, 61000][i], creators: [1, 2, 2, 3, 3, 4][i] })), creators: [], committed: 450, missingRevenue: [] }
        : { role: "creator", months: months.map((month, i) => ({ month, earned: [200, 350, 300, 700, 500, 900][i], views: [8000, 15000, 11000, 26000, 19000, 33000][i], offers: [1, 2, 1, 3, 2, 4][i], partners: [1, 1, 1, 2, 2, 3][i] })), partners: [], toPost: [], pending: 1 };
    return Response.json({ stats });
  }
  if (user.isDeveloper) {
    await repo.ensureDevAccountSeeded(user.id, user.creatorId);
  }
  const stats =
    user.role === "business"
      ? businessStats(await repo.businessActivity(user.id))
      : creatorStats(await repo.creatorActivity(user.creatorId!));
  return Response.json({ stats });
}
