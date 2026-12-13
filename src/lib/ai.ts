// All AI calls live here (OpenAI or Anthropic). Server-only: keys never reach the browser.
// Every function has a fallback, so the app works with no key or no wifi.
import dns from "node:dns";
import Anthropic from "@anthropic-ai/sdk";

// Avoid Node IPv6 Happy Eyeballs timeouts on networks with broken IPv6 routes.
dns.setDefaultResultOrder("ipv4first");
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Brief, Campaign, Creator, Match, Offer } from "./types";
import type { Lang } from "./i18n";
import { INTERESTS, PLATFORMS, VIBES } from "./vocab";
import { parseBriefLocally } from "./parse-local";
import { CUT_LINE } from "./scoring";
import { dateFrom, fallbackCampaign, fallbackOffer, launchStart, offerFee } from "./templates";

const ANTHROPIC_MODEL = "claude-opus-5-5";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const TIMEOUT_MS = 15000;

export const aiEnabled = () => Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);

let anthropicClient: Anthropic | null = null;
function getAnthropicClient() {
  anthropicClient ??= new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
  return anthropicClient;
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

async function askOpenAI<S extends z.ZodType>(
  system: string,
  user: string,
  schema: S,
  jsonShape: string,
): Promise<z.infer<S> | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.4,
      max_tokens: 2000,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `${system}\nReturn ONLY valid JSON matching this exact shape (no markdown, no extra keys):\n${jsonShape}`,
        },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    console.warn(`[ai] OpenAI HTTP ${res.status}`);
    return null;
  }

  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) return null;

  const parsed = schema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    console.warn("[ai] OpenAI schema validation failed:", parsed.error.issues[0]?.message);
    return null;
  }
  return parsed.data;
}

async function ask<S extends z.ZodType>(
  system: string,
  user: string,
  schema: S,
  jsonShape: string,
): Promise<z.infer<S> | null> {
  if (process.env.OPENAI_API_KEY) {
    return askOpenAI(system, user, schema, jsonShape);
  }
  const response = await getAnthropicClient().messages.parse({
    model: ANTHROPIC_MODEL,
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
  return `You write for CREATORMATCH, an app that matches brands with creators. Write in ${language} for artists and musicians, not marketers. Short sentences. No jargon, no hype words, no emoji.`;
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

const BRIEF_JSON_SHAPE = `{
  "brand": string,
  "product": string,
  "summary": string,
  "budget": number,
  "ageMin": number,
  "ageMax": number,
  "country": string | null,
  "platforms": (${PLATFORMS.map((p) => JSON.stringify(p)).join(" | ")})[],
  "interests": (${INTERESTS.map((i) => JSON.stringify(i)).join(" | ")})[],
  "vibe": (${VIBES.map((v) => JSON.stringify(v)).join(" | ")})[],
  "creatorsWanted": number
}`;

export function readBrief(text: string, lang: Lang = "en") {
  return withFallback(
    "readBrief",
    async () => {
      const out = await ask(
        `${voice(lang)}\nTurn a brand's description of its campaign into structured fields. Only use the allowed interest and vibe words; pick the closest ones. Budget is in euros (if missing, use 5000). If no age range is given, use 18 to 30. country is the country name in English, or null. creatorsWanted defaults to 3. summary is one sentence starting with the brand name, saying who they want to reach.`,
        text,
        BriefSchema,
        BRIEF_JSON_SHAPE,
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

const REASONS_JSON_SHAPE = `{ "creators": [{ "id": string, "headline": string, "reasons": [string, string, string] }] }`;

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
        REASONS_JSON_SHAPE,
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
const OFFER_JSON_SHAPE = `{ "pitch": string, "ideas": [string, string, string] }`;

export function writeOffer(brief: Brief, creator: Creator, lang: Lang = "en") {
  const base = fallbackOffer(brief, creator);
  return withFallback<Offer>(
    "writeOffer",
    async () => {
      const out = await ask(
        `${voice(lang)}\nWrite a brand's message to one creator, in a tone that fits the creator's own style. pitch: 2 to 3 sentences, addressed by first name, saying why their fans fit and that the creator keeps creative control. ideas: exactly 3 content ideas, max 14 words each, that this creator would actually make. Do not mention money.`,
        JSON.stringify({ brief, creator }),
        OfferSchema,
        OFFER_JSON_SHAPE,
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

const CAMPAIGN_JSON_SHAPE = `{ "title": string, "concept": string, "pieces": [{ "creatorId": string, "idea": string }] }`;

export function buildCampaign(brief: Brief, creators: Creator[], lang: Lang = "en") {
  const base = fallbackCampaign(brief, creators);
  return withFallback<Campaign>(
    "buildCampaign",
    async () => {
      const out = await ask(
        `${voice(lang)}\nPlan one campaign that ties these creators together. title: 2 to 4 words, memorable. concept: 2 sentences about the shared idea. pieces: one per creator id, each idea max 14 words and in that creator's style.`,
        JSON.stringify({ brief, creators }),
        CampaignSchema,
        CAMPAIGN_JSON_SHAPE,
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

// ---------- 5. Quick "Why it fits / Why it doesn't fit" summary ----------

export type FitSummary = {
  verdict: "fits" | "doesnt_fit";
  headline: string;
  summary: string;
  highlights: string[];
  watchOut: string;
};

const FitSummarySchema = z.object({
  verdict: z.enum(["fits", "doesnt_fit"]),
  headline: z.string(),
  summary: z.string(),
  highlights: z.array(z.string()).min(1).max(4),
  watchOut: z.string(),
});

const FIT_SUMMARY_JSON_SHAPE = `{
  "verdict": "fits" | "doesnt_fit",
  "headline": string,
  "summary": string,
  "highlights": [string, string, string],
  "watchOut": string
}`;

function fallbackFitSummary(brief: Brief, match: Match, lang: Lang): FitSummary {
  const fits = match.fit >= CUT_LINE;
  const c = match.creator;
  const first = c.name.split(" ")[0];
  if (lang === "ro") {
    return {
      verdict: fits ? "fits" : "doesnt_fit",
      headline: fits
        ? `${first} se potrivește pentru ${brief.product} (${match.fit}/100)`
        : `${first} nu e alegerea potrivită acum (${match.fit}/100)`,
      summary: fits
        ? `${c.name} are un scor de potrivire de ${match.fit}/100 pentru ${brief.brand} (${brief.product}). Publicul de ${c.audienceAge[0]}–${c.audienceAge[1]} ani și rata de reacții de ${c.engagement}% susțin bine brief-ul în bugetul de €${brief.budget}.`
        : `${c.name} are doar ${match.fit}/100 potrivire pentru ${brief.product}, sub pragul de ${CUT_LINE}. Publicul, stilul sau onorariul de €${c.fee} nu se aliniază suficient cu ce caută ${brief.brand}.`,
      highlights: match.reasons.slice(0, 3),
      watchOut: fits
        ? `Tariful estimat este €${c.fee} — confirmă formatul și calendarul înainte de trimitere.`
        : `Pentru acest brief, caută creatori cu interese mai apropiate de ${brief.interests.slice(0, 2).join(", ") || brief.product}.`,
    };
  }
  return {
    verdict: fits ? "fits" : "doesnt_fit",
    headline: fits
      ? `${first} is a strong fit for ${brief.product} (${match.fit}/100)`
      : `${first} is not the right fit here (${match.fit}/100)`,
    summary: fits
      ? `${c.name} scores ${match.fit}/100 for ${brief.brand}'s ${brief.product}. Their ${c.audienceAge[0]}–${c.audienceAge[1]} audience and ${c.engagement}% engagement align well with your brief and €${brief.budget} budget.`
      : `${c.name} scores ${match.fit}/100 for ${brief.product}, below the ${CUT_LINE} cut line. Their audience overlap, vibe, or €${c.fee} fee does not line up closely enough with what ${brief.brand} needs.`,
    highlights: match.reasons.slice(0, 3),
    watchOut: fits
      ? `Usual fee is €${c.fee} — align on format and posting dates before sending the offer.`
      : `You'll get stronger results from creators whose audience overlaps more directly with ${brief.interests.slice(0, 2).join(", ") || brief.product}.`,
  };
}

const fitSummaryServerCache = new Map<string, { value: FitSummary; expiresAt: number }>();
const FIT_CACHE_TTL_MS = 30 * 60 * 1000;

export async function summarizeCreatorFit(brief: Brief, match: Match, lang: Lang = "en") {
  const cacheKey = [
    match.creator.id,
    brief.brand,
    brief.product,
    brief.budget,
    brief.audienceAge.join("-"),
    brief.interests.join(","),
    brief.vibe.join(","),
    lang,
  ].join("|");
  const hit = fitSummaryServerCache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return { value: hit.value, source: "ai" as const };
  }

  const base = fallbackFitSummary(brief, match, lang);
  const fits = match.fit >= CUT_LINE;
  const result = await withFallback<FitSummary>(
    "summarizeCreatorFit",
    async () => {
      const payload = {
        brief: {
          brand: brief.brand,
          product: brief.product,
          summary: brief.summary,
          budgetEur: brief.budget,
          creatorsWanted: brief.creatorsWanted,
          targetAge: brief.audienceAge,
          country: brief.country,
          platforms: brief.platforms,
          interests: brief.interests,
          vibe: brief.vibe,
        },
        creator: {
          name: match.creator.name,
          handle: match.creator.handle,
          city: match.creator.city,
          niche: match.creator.niche,
          bio: match.creator.bio,
          followers: match.creator.followers,
          engagementPercent: match.creator.engagement,
          audienceAge: match.creator.audienceAge,
          audienceInterests: match.creator.audienceInterests,
          platforms: match.creator.platforms,
          vibe: match.creator.vibe,
          feeEur: match.creator.fee,
        },
        scoring: {
          fitScore: match.fit,
          cutLine: CUT_LINE,
          verdictMustBe: fits ? "fits" : "doesnt_fit",
          partsOutOf100: {
            audience: Math.round(match.parts.audience * 100),
            content: Math.round(match.parts.content * 100),
            engagement: Math.round(match.parts.engagement * 100),
            budget: Math.round(match.parts.budget * 100),
            brand: Math.round(match.parts.brand * 100),
          },
          draftReasons: match.reasons,
        },
      };

      const out = await ask(
        `${voice(lang)}\nGive a business owner a quick, honest summary of ${
          fits ? "why this creator FITS" : "why this creator DOES NOT FIT"
        } this campaign. Use ONLY the facts provided; never invent numbers or claims.\n- verdict MUST be "${
          fits ? "fits" : "doesnt_fit"
        }".\n- headline: max 8 words, crisp takeaway.\n- summary: 2 concise sentences explaining clearly ${
          fits ? "why they fit" : "why they don't fit"
        }.\n- highlights: 3 short bullet points (max 14 words each) backing up the verdict.\n- watchOut: 1 short sentence (${
          fits ? "one practical caveat or thing to align on" : "what kind of creator or adjustment would work better"
        }).`,
        JSON.stringify(payload),
        FitSummarySchema,
        FIT_SUMMARY_JSON_SHAPE,
      );
      if (!out) return null;
      return {
        verdict: fits ? "fits" : "doesnt_fit",
        headline: out.headline,
        summary: out.summary,
        highlights: out.highlights.slice(0, 3),
        watchOut: out.watchOut,
      };
    },
    () => base,
  );

  if (result.source === "ai") {
    fitSummaryServerCache.set(cacheKey, { value: result.value, expiresAt: Date.now() + FIT_CACHE_TTL_MS });
  }
  return result;
}
