// POST { brief } → { lineup, cut, source }  Ranks the demo creators for a brief.
// Scores come from lib/scoring.ts only; the AI just rewords the reasons.
import { CREATORS } from "@/data/creators";
import { polishReasons } from "@/lib/ai";
import { matchCreators } from "@/lib/scoring";
import type { Brief } from "@/lib/types";

export const maxDuration = 30;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const brief = body?.brief as Brief | undefined;
  if (!brief || typeof brief.budget !== "number" || !Array.isArray(brief.interests)) {
    return Response.json({ error: "Send a brief from /api/brief." }, { status: 400 });
  }
  const lang = body?.lang === "ro" ? "ro" : "en";
  const { lineup, cut } = matchCreators(brief, CREATORS);
  const { value, source } = await polishReasons(brief, [...lineup, ...cut], lang);
  return Response.json({
    lineup: value.slice(0, lineup.length),
    cut: value.slice(lineup.length),
    source,
  });
}
