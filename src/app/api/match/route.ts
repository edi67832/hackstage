// POST { brief } → { lineup, cut, source }  Ranks every listed creator for a brief. Business accounts only.
// Scores come from lib/scoring.ts only; the AI just rewords the reasons.
import { polishReasons } from "@/lib/ai";
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";
import { matchCreators } from "@/lib/scoring";
import type { Brief } from "@/lib/types";

export const maxDuration = 30;

export async function POST(request: Request) {
  const { error } = await requireUser("business");
  if (error) return error;
  const body = await request.json().catch(() => null);
  const brief = body?.brief as Brief | undefined;
  if (!brief || typeof brief.budget !== "number" || !Array.isArray(brief.interests)) {
    return Response.json({ error: "Send a brief from /api/brief." }, { status: 400 });
  }
  const lang = body?.lang === "ro" ? "ro" : "en";
  const { lineup, cut } = matchCreators(brief, await repo.listListedCreators());
  const { value, source } = await polishReasons(brief, [...lineup, ...cut], lang);
  return Response.json({
    lineup: value.slice(0, lineup.length),
    cut: value.slice(lineup.length),
    source,
  });
}
