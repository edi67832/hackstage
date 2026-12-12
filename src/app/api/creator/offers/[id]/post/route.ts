// POST { platform, url, views } → { offer }  The creator marks an accepted offer as posted, or updates its views.
// From the first time, the fee counts as earned (creator) and spent (business). Creator accounts only.
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import { PLATFORMS } from "@/lib/vocab";

export async function POST(request: Request, ctx: RouteContext<"/api/creator/offers/[id]/post">) {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  const { id } = await ctx.params;
  const body = await request.json().catch(() => null);
  const platform = PLATFORMS.find((p) => p === body?.platform);
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  const views = Number(body?.views);

  if (!platform) return Response.json({ error: "Choose where you posted it." }, { status: 400 });
  let parsed: URL | null = null;
  try {
    parsed = new URL(url);
  } catch {}
  if (!parsed || !["http:", "https:"].includes(parsed.protocol) || url.length > 500) {
    return Response.json({ error: "Paste the full link to the post, starting with https://" }, { status: 400 });
  }
  if (!Number.isFinite(views) || views < 0 || views > 1e10) {
    return Response.json({ error: "Enter the number of views (0 or more)." }, { status: 400 });
  }

  const offer = await repo.recordPost(id, user.creatorId!, { platform, url, views: Math.round(views) });
  if (!offer) return Response.json({ error: "We couldn't find that offer." }, { status: 404 });
  if (offer === "not-accepted") return Response.json({ error: "Accept the offer before you mark it as posted." }, { status: 409 });
  return Response.json({ offer });
}
