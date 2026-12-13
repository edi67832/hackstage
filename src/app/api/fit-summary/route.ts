// POST { brief, creatorId, lang } → { summary, match, source }
// Generates a quick OpenAI summary of why a creator fits (or doesn't fit) a business campaign.
import { getCreator } from "@/data/creators";
import { summarizeCreatorFit } from "@/lib/ai";
import { matchCreators } from "@/lib/scoring";
import { requireUser } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";
import * as repo from "@/lib/server/repo";
import type { Brief } from "@/lib/types";

export const maxDuration = 30;

export async function POST(request: Request) {
  const limited = rateLimit(request, "fit_summary", 120, 5 * 60 * 1000);
  if (limited) return limited;

  const { error } = await requireUser("business");
  if (error) return error;

  const body = await request.json().catch(() => null);
  const brief = body?.brief as Brief | undefined;
  const creatorId = typeof body?.creatorId === "string" ? body.creatorId.trim() : "";
  if (!brief || typeof brief.budget !== "number" || !Array.isArray(brief.interests) || !creatorId) {
    return Response.json({ error: "Send a valid campaign brief and creatorId." }, { status: 400 });
  }

  const creator = getCreator(creatorId) ?? (await repo.getCreators([creatorId]))[0];
  if (!creator) {
    return Response.json({ error: "Creator not found." }, { status: 404 });
  }

  const lang = body?.lang === "ro" ? "ro" : "en";
  const scored = matchCreators(brief, [creator]);
  const match = scored.lineup[0] ?? scored.cut[0];
  if (!match) {
    return Response.json({ error: "Could not score creator against brief." }, { status: 400 });
  }

  const { value: summary, source } = await summarizeCreatorFit(brief, match, lang);
  return Response.json({ summary, match, source });
}
