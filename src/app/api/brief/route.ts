// POST { text } → { brief, source }  Reads a brand's brief written in plain words.
import { readBrief } from "@/lib/ai";

export const maxDuration = 30;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 2000) : "";
  if (text.length < 10) {
    return Response.json({ error: "Write a sentence or two about your launch." }, { status: 400 });
  }
  const lang = body?.lang === "ro" ? "ro" : "en";
  const { value, source } = await readBrief(text, lang);
  return Response.json({ brief: value, source });
}
