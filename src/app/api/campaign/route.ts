// POST { brief, creatorIds } → { campaign, source }  Ties the picked creators into one plan.
import { getCreator } from "@/data/creators";
import { buildCampaign } from "@/lib/ai";
import type { Brief, Creator } from "@/lib/types";

export const maxDuration = 30;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const brief = body?.brief as Brief | undefined;
  const ids: unknown[] = Array.isArray(body?.creatorIds) ? body.creatorIds : [];
  const creators = ids
    .map((id) => (typeof id === "string" ? getCreator(id) : undefined))
    .filter((c): c is Creator => Boolean(c));
  if (!brief || creators.length === 0) {
    return Response.json({ error: "Send a brief and at least one creatorId." }, { status: 400 });
  }
  const lang = body?.lang === "ro" ? "ro" : "en";
  const { value, source } = await buildCampaign(brief, creators, lang);
  return Response.json({ campaign: value, source });
}
