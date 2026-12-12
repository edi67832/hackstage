// All Claude calls live here. Server-only: the key never reaches the browser.
// Every function has a fallback, so the app works with no key or no wifi.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Brief, Campaign, Creator, Match, Offer } from "./types";
import type { Lang } from "./i18n";
import { INTERESTS, PLATFORMS, VIBES } from "./vocab";
import { parseBriefLocally } from "./parse-local";
import { dateFrom, fallbackCampaign, fallbackOffer, launchStart, offerFee } from "./templates";

const MODEL = "claude-opus-5-5";
const TIMEOUT_MS = 12000;

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
  return client;
}

/** Runs the AI call; on any error, refusal or timeout, returns the fallback. */
async function withFallback<T>(label: string, run: () => Promise<T | null>, fallback: () => T) {
  if (!aiEnabled()) return { value: fallback(), source: "fallback" as const };
  try {
    const value = await Promise.race([
      run(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS)),
    ]);
    if (value) return { value, source: "ai" as const };
    console.warn(`[ai] ${label}: empty or timed out, using fallback`);
  } catch (err) {
    if (err instanceof Anthropic.APIError) console.warn(`[ai] ${label}: API ${err.status}`, err.message);
    else console.warn(`[ai] ${label}:`, err);
  }
  return { value: fallback(), source: "fallback" as const };
}

async function ask<S extends z.ZodType>(system: string, user: string, schema: S): Promise<z.infer<S> | null> {
  const response = await getClient().messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(schema) },
    system,
    messages: [{ role: "user", content: user }],
  });
  if (response.stop_reason === "refusal") return null;
  return response.parsed_output ?? null;
}

function voice(lang: Lang) {
  const language = lang === "ro" ? "plain, warm Romanian (with proper diacritics)" : "plain, warm English";
  return `You write for CREATORMATCH, an app that matches brands with creators. Write in ${language} for creators and musicians, not marketers. Short sentences. No jargon, no hype words, no emoji.`;
}

// ---------- 1. Read the brief ----------

const BriefSchema = z.object({
  brand: z.string(),
  product: z.string(),
  summary: z.string(),
  budget: z.number(),
  ageMin: z.number(),
  ageMax: z.number(),
  country: z.string().nullable(),
  platforms: z.array(z.enum(PLATFORMS)),
  interests: z.array(z.enum(INTERESTS)),
  vibe: z.array(z.enum(VIBES)),
  creatorsWanted: z.number(),
});

export function readBrief(text: string, lang: Lang = "en") {
  return withFallback(
    "readBrief",
    async () => {
      const out = await ask(
        `${voice(lang)}\nTurn a brand's description of its campaign into structured fields. Only use the allowed interest and vibe words; pick the closest ones. Budget is in euros (if missing, use 5000). If no age range is given, use 18 to 30. country is the country name in English, or null. creatorsWanted defaults to 3. summary is one sentence starting with the brand name, saying who they want to reach.`,
        text,
        BriefSchema,
      );
      if (!out) return null;
      const { ageMin, ageMax, ...rest } = out;
      return { ...rest, audienceAge: [ageMin, ageMax] as [number, number] } satisfies Brief;
    },
    () => parseBriefLocally(text),
  );
}

// ---------- 2. Reword match reasons ----------

const ReasonsSchema = z.object({
  creators: z.array(
    z.object({ id: z.string(), headline: z.string(), reasons: z.array(z.string()) }),
  ),
});

export function polishReasons(brief: Brief, matches: Match[], lang: Lang = "en") {
  return withFallback(
    "polishReasons",
    async () => {
      const facts = matches.map((m) => ({
        id: m.creator.id,
        name: m.creator.name,
        niche: m.creator.niche,
        fit: m.fit,
        audienceAge: m.creator.audienceAge,
        audienceInterests: m.creator.audienceInterests,
        engagementPercent: m.creator.engagement,
        fee: m.creator.fee,
        draftHeadline: m.headline,
        draftReasons: m.reasons,
      }));
      const out = await ask(
        `${voice(lang)}\nRewrite each creator's headline (max 6 words) and exactly 3 reasons (max 12 words each) so they sound human and specific. Use only facts given; never invent numbers, names or audiences. If the fit is below 55, explain plainly why they are not right for this brand. Keep every id.`,
        JSON.stringify({ brief: { product: brief.product, interests: brief.interests, vibe: brief.vibe }, creators: facts }),
        ReasonsSchema,
      );
      if (!out) return null;
      const byId = new Map(out.creators.map((c) => [c.id, c]));
      return matches.map((m) => {
        const p = byId.get(m.creator.id);
        return p && p.reasons.length ? { ...m, headline: p.headline, reasons: p.reasons.slice(0, 3) } : m;
      });
    },
    () => matches,
  );
}

// ---------- 3. Write the offer for one creator ----------

const OfferSchema = z.object({ pitch: z.string(), ideas: z.array(z.string()) });

export function writeOffer(brief: Brief, creator: Creator, lang: Lang = "en") {
  const base = fallbackOffer(brief, creator);
  return withFallback<Offer>(
    "writeOffer",
    async () => {
      const out = await ask(
        `${voice(lang)}\nWrite a brand's message to one creator, in a tone that fits the creator's own style. pitch: 2 to 3 sentences, addressed by first name, saying why their fans fit and that the creator keeps creative control. ideas: exactly 3 content ideas, max 14 words each, that this creator would actually make. Do not mention money.`,
        JSON.stringify({ brief, creator }),
        OfferSchema,
      );
      if (!out) return null;
      return { ...base, pitch: out.pitch, ideas: out.ideas.slice(0, 3) };
    },
    () => base,
  );
}

// ---------- 4. Build the campaign ----------

const CampaignSchema = z.object({
  title: z.string(),
  concept: z.string(),
  pieces: z.array(z.object({ creatorId: z.string(), idea: z.string() })),
});

export function buildCampaign(brief: Brief, creators: Creator[], lang: Lang = "en") {
  const base = fallbackCampaign(brief, creators);
  return withFallback<Campaign>(
    "buildCampaign",
    async () => {
      const out = await ask(
        `${voice(lang)}\nPlan one campaign that ties these creators together. title: 2 to 4 words, memorable. concept: 2 sentences about the shared idea. pieces: one per creator id, each idea max 14 words and in that creator's style.`,
        JSON.stringify({ brief, creators }),
        CampaignSchema,
      );
      if (!out) return null;
      const start = launchStart();
      const ideas = new Map(out.pieces.map((p) => [p.creatorId, p.idea]));
      return {
        title: out.title,
        concept: out.concept,
        pieces: base.pieces.map((p, i) => ({ ...p, idea: ideas.get(p.creatorId) ?? p.idea, date: dateFrom(start, i * 2) })),
        spent: creators.reduce((s, c) => s + offerFee(brief, c), 0),
      };
    },
    () => base,
  );
}
