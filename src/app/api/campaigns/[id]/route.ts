// GET → { campaign }  One sent campaign with its creators and their answers. Business accounts only.
// Opening it marks the creators' answers as seen.
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export async function GET(_request: Request, ctx: RouteContext<"/api/campaigns/[id]">) {
  const { user, error } = await requireUser("business");
  if (error) return error;
  const { id } = await ctx.params;
  const campaign = await repo.getCampaignForBusiness(id, user.id);
  if (!campaign) return Response.json({ error: "We couldn't find that campaign." }, { status: 404 });
  await repo.markAnswersSeen(id, user.id);
  return Response.json({ campaign });
}
