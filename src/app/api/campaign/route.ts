// POST { brief, creatorIds } → { campaign, source }  Drafts a plan for the picked creators. Business accounts only.
// Nothing is saved or sent here: POST /api/campaigns does that.
import { buildCampaign } from "@/lib/ai";
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import type { Brief } from "@/lib/types";

export const maxDuration = 30;

export async function POST(request: Request) {
  const { error } = await requireUser("business");
  if (error) return error;
  const body = await request.json().catch(() => null);
  const brief = body?.brief as Brief | undefined;
  const ids = Array.isArray(body?.creatorIds) ? body.creatorIds.filter((id: unknown) => typeof id === "string") : [];
  const creators = await repo.getCreators(ids);
  if (!brief || creators.length === 0) {
    return Response.json({ error: "Send a brief and at least one creatorId." }, { status: 400 });
  }
  const lang = body?.lang === "ro" ? "ro" : "en";
  const { value, source } = await buildCampaign(brief, creators, lang);
  return Response.json({ campaign: value, source });
}
