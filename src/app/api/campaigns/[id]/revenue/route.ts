// POST { revenue } → { revenue }  What this campaign brought in, in EUR (null to clear). Business accounts only.
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export async function POST(request: Request, ctx: RouteContext<"/api/campaigns/[id]/revenue">) {
  const { user, error } = await requireUser("business");
  if (error) return error;
  const { id } = await ctx.params;
  const body = await request.json().catch(() => null);
  const revenue = body?.revenue === null ? null : Number(body?.revenue);
  if (revenue !== null && (!Number.isFinite(revenue) || revenue < 0 || revenue > 1e10)) {
    return Response.json({ error: "Enter an amount in euros (0 or more)." }, { status: 400 });
  }
  const saved = await repo.setCampaignRevenue(id, user.id, revenue === null ? null : Math.round(revenue));
  if (!saved) return Response.json({ error: "We couldn't find that campaign." }, { status: 404 });
  return Response.json({ revenue: saved.revenue });
}
