// Fallback writing for offers and campaigns, used when the AI is off or slow.
// Built only from the brief and creator data, so nothing is invented.
import type { Brief, Campaign, Creator, Offer } from "./types";
import { perCreatorBudget } from "./scoring";
import { PLATFORM_LABEL } from "./vocab";

const IDEAS: Record<string, string[]> = {
  electronic: [
    "POV: the 30 seconds before your drop, heard through {product}",
    "Soundcheck to sunrise: one set, one pair of {product}",
    "Make a 15-second loop using only sounds from the festival grounds",
  ],
  music: [
    "Play an unreleased song to the first five people who walk past",
    "The song you'd play if the whole field went quiet",
    "Your pre-show ritual, start to finish",
  ],
  festivals: [
    "Festival day, packed into 30 seconds",
    "What's really in your festival bag",
    "Find your friends in the crowd without your phone signal",
  ],
  dance: [
    "A 10-second routine the crowd can learn before the chorus",
    "Dance battle with whoever is wearing {product}",
    "Teach the move, then drop it on the main stage",
  ],
  hiphop: [
    "Freestyle over a beat only your earbuds can hear",
    "The verse you wrote on the drive to the festival",
    "Crowd call-and-response, filmed from the front row",
  ],
  lifestyle: [
    "A day at the festival, from tent to main stage",
    "Three things you never leave home without",
    "Get ready with me: festival edition",
  ],
  film: [
    "A one-minute film: the moment before the lights go down",
    "The festival, shot like a movie trailer",
    "Faces in the crowd when the song they love comes on",
  ],
  default: [
    "Show {product} in the moment your fans would actually use it",
    "Behind the scenes of your weekend",
    "Answer your fans' favourite question with {product} in hand",
  ],
};

// Most specific style first: a DJ gets electronic ideas, not generic music ones.
const IDEA_PRIORITY = ["electronic", "hiphop", "dance", "film", "festivals", "music", "lifestyle"];

function ideasFor(c: Creator, brief: Brief): string[] {
  const key = IDEA_PRIORITY.find((k) => c.tags.includes(k as Creator["tags"][number])) ?? "default";
  return IDEAS[key].map((s) => s.replaceAll("{product}", brief.product));
}

export function offerFee(brief: Brief, c: Creator): number {
  const share = Math.floor(perCreatorBudget(brief) / 50) * 50;
  return Math.min(c.fee, Math.max(share, 100));
}

export function dateFrom(start: Date, plusDays: number): string {
  const d = new Date(start);
  d.setDate(d.getDate() + plusDays);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function launchStart(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 21);
  return d;
}

export function deliverablesFor(c: Creator): string[] {
  const main = c.platforms.includes("tiktok")
    ? "1 TikTok video"
    : c.platforms.includes("instagram")
      ? "1 Instagram Reel"
      : "1 YouTube Short";
  const stories = c.platforms.includes("instagram") ? "2 Instagram stories" : `1 extra post on ${PLATFORM_LABEL[c.platforms[0]]}`;
  return [main, stories];
}

export function pitchFor(brief: Brief, c: Creator): string {
  const [firstName] = c.name.split(" ");
  return `Hi ${firstName}, ${brief.brand} is launching ${brief.product} and your fans are exactly who it's for. We'd love it in your style, not ours. Here are a few starting points. Change anything.`;
}

export function fallbackOffer(brief: Brief, c: Creator): Offer {
  const fee = offerFee(brief, c);
  return {
    creatorId: c.id,
    fee,
    fairness: fee >= c.fee ? (fee > c.fee ? "above" : "fair") : "below",
    pitch: pitchFor(brief, c),
    ideas: ideasFor(c, brief),
    deliverables: deliverablesFor(c),
    postBy: dateFrom(launchStart(), 7),
  };
}

export function fallbackCampaign(brief: Brief, creators: Creator[]): Campaign {
  const start = launchStart();
  const pieces = creators.map((c, i) => ({
    creatorId: c.id,
    idea: ideasFor(c, brief)[0],
    format: deliverablesFor(c).join(" and "),
    date: dateFrom(start, i * 2),
  }));
  const isDemo = brief.product === "Drift";
  return {
    title: isDemo ? "Hear it first" : `${brief.product}, out loud`,
    concept: isDemo
      ? "Every festival has one moment everyone remembers: the second before the song drops. Each creator shows theirs, heard through Drift."
      : `Each creator shows ${brief.product} in the moment their fans would actually use it, in their own style.`,
    pieces,
    spent: creators.reduce((sum, c) => sum + offerFee(brief, c), 0),
  };
}
