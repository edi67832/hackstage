// Business accounts only.
// GET → { campaigns }                              Every campaign this business sent, newest first, with its offers.
// POST { brief, campaign, creatorIds, lang } → { id }  Saves the campaign and sends one offer to each creator.
import { writeOffer } from "@/lib/ai";
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import type { Brief, Campaign } from "@/lib/types";

export const maxDuration = 60;

export async function GET() {
  const { user, error } = await requireUser("business");
  if (error) return error;
  if (user.isDeveloper) {
    await repo.ensureDevAccountSeeded(user.id, user.creatorId);
  }
  return Response.json({ campaigns: await repo.listCampaignsForBusiness(user.id) });
}

export async function POST(request: Request) {
  const { user, error } = await requireUser("business");
  if (error) return error;
  const body = await request.json().catch(() => null);
  const brief = body?.brief as Brief | undefined;
  const campaign = body?.campaign as Campaign | undefined;
  const ids: string[] = Array.isArray(body?.creatorIds)
    ? [...new Set<string>(body.creatorIds.filter((id: unknown) => typeof id === "string"))]
    : [];
  const creators = await repo.getCreators(ids);
  if (!brief?.brand || !brief.product || !campaign?.pieces || creators.length === 0) {
    return Response.json({ error: "Send a brief, a campaign and at least one creator." }, { status: 400 });
  }

  const lang = body?.lang === "ro" ? "ro" : "en";
  // Each offer is written for its creator (by the AI when it's on, from templates when it's not).
  const offers = await Promise.all(creators.map(async (c) => ({ creator: c, offer: (await writeOffer(brief, c, lang)).value })));
  const saved = await repo.createCampaign(
    { businessId: user.id, brief, campaign, creatorIds: creators.map((c) => c.id), revenue: null },
    offers.map(({ creator, offer }) => ({
      businessId: user.id,
      creatorId: creator.id,
      brand: brief.brand,
      product: brief.product,
      offer: { ...offer, creatorId: creator.id },
      status: "pending",
      note: "",
      answeredAt: null,
      seenByCreator: false,
      seenByBusiness: true,
      post: null,
    })),
  );
  return Response.json({ id: saved.id });
}
