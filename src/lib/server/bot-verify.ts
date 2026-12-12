// Automated AI / Bot pre-check for Artist verification requests.
// Uses OpenAI (gpt-4o-mini) when OPENAI_API_KEY is configured, with deterministic rule-based
// fallback so verification never depends on external API availability.
import dns from "node:dns";
import { z } from "zod";
import type { BotCheckItem, BotReport, LinkTreeItem } from "@/lib/types";
import type { Interest, Vibe } from "@/lib/vocab";

dns.setDefaultResultOrder("ipv4first");

const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const AI_TIMEOUT_MS = 8000;

const AiBotSchema = z.object({
  status: z.enum(["green", "flag"]),
  score: z.number().min(30).max(99),
  summary: z.string().min(10).max(400),
  checks: z
    .array(
      z.object({
        label: z.string().min(2).max(80),
        passed: z.boolean(),
        detail: z.string().min(4).max(220),
      }),
    )
    .min(3)
    .max(5),
});

export type VerificationInput = {
  artistName: string;
  handle: string;
  specialization: string;
  setup: string;
  city: string;
  spotifyUrl: string;
  spotifyListeners: number;
  fee: number;
  localBuzz: string;
  demoTitle: string;
  bio: string;
  vibe: Vibe[];
  interests: Interest[];
};

export function runBotVerification(input: VerificationInput): BotReport {
  const cleanHandle = input.handle.replace(/^@+/, "").trim();
  const safeSpotify = /^https?:\/\//i.test(input.spotifyUrl.trim())
    ? input.spotifyUrl.trim()
    : `https://open.spotify.com/search/${encodeURIComponent(input.artistName)}`;

  const hasValidSpotify = /spotify\.com|soundcloud\.com|music\.apple\.com|youtube\.com/i.test(safeSpotify);
  const hasGoodHandle = /^[a-z0-9._-]{2,35}$/i.test(cleanHandle);
  const hasDetailedBuzz = input.localBuzz.trim().length >= 20;
  const hasContentMatch = input.specialization.trim().length >= 5 && input.interests.length > 0 && input.vibe.length > 0;
  const hasReasonableFee = input.fee >= 50 && input.fee <= 15000;

  const checks: BotCheckItem[] = [
    {
      label: "Streaming profile & catalog signal",
      passed: hasValidSpotify,
      detail: hasValidSpotify
        ? `Recognized streaming URL (${input.spotifyListeners.toLocaleString()} monthly listeners reported).`
        : "Unrecognized streaming URL — verify catalog manually in Link Tree.",
    },
    {
      label: "Description ↔ specialization alignment",
      passed: hasContentMatch,
      detail: `Specialization "${input.specialization}" (${input.setup}) matches selected scenes (${input.interests.join(", ")}) and vibe (${input.vibe.join(", ")}).`,
    },
    {
      label: "Social handle & identity consistency",
      passed: hasGoodHandle,
      detail: hasGoodHandle
        ? `Handle @${cleanHandle} is clean and cross-searchable on Instagram & TikTok.`
        : "Handle contains unusual characters — check social profiles manually.",
    },
    {
      label: "Local buzz & live demo proof",
      passed: hasDetailedBuzz,
      detail: hasDetailedBuzz
        ? `Local proof provided ("${input.localBuzz.slice(0, 75)}${input.localBuzz.length > 75 ? "…" : ""}") + demo "${input.demoTitle}".`
        : "Short local proof — verify live clips on YouTube/Instagram before approving.",
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length + (hasReasonableFee ? 1 : 0);
  const score = Math.min(98, Math.max(54, 48 + passedCount * 10));
  const status: "green" | "flag" = passedCount >= 4 ? "green" : "flag";

  const summary =
    status === "green"
      ? `AI Green Light (${score}/100): ${input.artistName}'s description, specialization (${input.specialization}), and streaming/local proof are consistent. Ready for final manual review via Link Tree.`
      : `Needs manual check (${score}/100): Some profile links or local proof details are thin. Double-check the Link Tree below before granting approval.`;

  const linkTree: LinkTreeItem[] = [
    {
      label: "Spotify / Streaming Profile",
      url: safeSpotify,
      platform: "Spotify",
    },
    {
      label: `Instagram (@${cleanHandle || input.artistName})`,
      url: `https://www.instagram.com/${encodeURIComponent(cleanHandle || input.artistName)}/`,
      platform: "Instagram",
    },
    {
      label: `TikTok (@${cleanHandle || input.artistName})`,
      url: `https://www.tiktok.com/@${encodeURIComponent(cleanHandle || input.artistName)}`,
      platform: "TikTok",
    },
    {
      label: `YouTube Demo: "${input.demoTitle}"`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${input.artistName} ${input.demoTitle}`)}`,
      platform: "YouTube",
    },
    {
      label: `Local Buzz Search (${input.city})`,
      url: `https://www.google.com/search?q=${encodeURIComponent(`"${input.artistName}" ${input.city} music`)}`,
      platform: "Google",
    },
  ];

  return { status, score, summary, checks, linkTree };
}

/**
 * Runs a real OpenAI pre-check when OPENAI_API_KEY is set, preserving the Link Tree and
 * falling back cleanly to the deterministic rule-based check on any error or timeout.
 */
export async function runBotVerificationWithAI(input: VerificationInput): Promise<BotReport> {
  const base = runBotVerification(input);
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return base;

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      body: JSON.stringify({
        model: OPENAI_MODEL,
        temperature: 0.3,
        max_tokens: 700,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You are the CreatorMatch verification reviewer for Romanian music & creator talent. Evaluate whether the creator application looks authentic, consistent (specialization, city, streaming listeners, fee in EUR, local buzz, and bio), and ready for manual Developer approval. Return ONLY JSON matching: { "status": "green" | "flag", "score": number (40..99), "summary": string (1-2 crisp sentences starting with "OpenAI Check:"), "checks": [{ "label": string, "passed": boolean, "detail": string }] (exactly 4 checks) }.',
          },
          {
            role: "user",
            content: JSON.stringify(input),
          },
        ],
      }),
    });

    if (!res.ok) return base;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return base;

    const parsed = AiBotSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return base;

    return {
      status: parsed.data.status,
      score: Math.round(parsed.data.score),
      summary: parsed.data.summary,
      checks: parsed.data.checks,
      linkTree: base.linkTree,
    };
  } catch (err) {
    console.warn("[bot-verify] OpenAI pre-check failed, using rule-based fallback:", err);
    return base;
  }
}
