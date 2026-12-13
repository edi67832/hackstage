// POST { text } → { brief, source }  Reads a brand's brief written in plain words and saves it to the DB. Business accounts only.
import { readBrief } from "@/lib/ai";
import { requireUser } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";
import * as repo from "@/lib/server/repo";

export const maxDuration = 30;

export async function POST(request: Request) {
  const limited = rateLimit(request, "brief", 120, 5 * 60 * 1000);
  if (limited) return limited;
  const { user, error } = await requireUser("business");
  if (error) return error;
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 2000) : "";
  if (text.length < 10) {
    return Response.json({ error: "Write a sentence or two about your launch." }, { status: 400 });
  }
  const lang = body?.lang === "ro" ? "ro" : "en";
  const { value, source } = await readBrief(text, lang);
  await repo.saveBriefSubmission(user.id, text, value, source);
  return Response.json({ brief: value, source });
}
