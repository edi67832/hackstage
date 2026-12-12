// POST { brief, creatorId } → { offer, source }  The offer as the creator sees it.
import { getCreator } from "@/data/creators";
import { writeOffer } from "@/lib/ai";
import type { Brief } from "@/lib/types";

export const maxDuration = 30;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const brief = body?.brief as Brief | undefined;
  const creator = typeof body?.creatorId === "string" ? getCreator(body.creatorId) : undefined;
  if (!brief || !creator) {
    return Response.json({ error: "Send a brief and a creatorId." }, { status: 400 });
  }
  const lang = body?.lang === "ro" ? "ro" : "en";
  const { value, source } = await writeOffer(brief, creator, lang);
  return Response.json({ offer: value, source });
}
