// Six months of fictional history so the dashboards have something to show while testing:
// two extra demo businesses, one campaign per business per month, posts, views and revenue.
// Everything here is marked `demo: true`. It's deterministic: the same seed gives the same history.
import { randomUUID } from "node:crypto";
import { CREATORS } from "@/data/creators";
import { fallbackCampaign, fallbackOffer } from "@/lib/templates";
import type { Brief, Creator, OfferStatus, SentCampaign, SentOffer } from "@/lib/types";
import type { Interest, Vibe } from "@/lib/vocab";

export const DEMO_BUSINESSES = [
  { username: "demo.business", brand: "Halcyon", products: ["Pulse speaker", "Echo headphones", "Drift Mini", "Night Bus playlist", "Pulse Max", "Drift case"], interests: ["music", "festivals", "electronic"] },
  { username: "vela.drinks", brand: "Vela", products: ["Vela Lime", "Vela Zero", "Vela Berry", "Vela Cold Brew", "Vela Mint", "Vela Summer pack"], interests: ["food", "festivals", "lifestyle"] },
  { username: "urban.thread", brand: "Urban Thread", products: ["Spring drop", "Festival capsule", "Denim week", "Studio tees", "Winter layers", "Holiday drop"], interests: ["fashion", "lifestyle", "art"] },
] as const satisfies readonly { username: string; brand: string; products: readonly string[]; interests: readonly Interest[] }[];

const MONTHS_BACK = 5; // this month plus five before it

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Seeded = { campaigns: SentCampaign[]; offers: SentOffer[] };

/** Builds the history for the given business ids (same order as DEMO_BUSINESSES). */
export function buildHistory(businessIds: string[], now = new Date()): Seeded {
  const rand = rng(20261212);
  const between = (a: number, b: number) => a + rand() * (b - a);
  const pickN = <T,>(list: T[], n: number) => [...list].sort(() => rand() - 0.5).slice(0, n);
  const out: Seeded = { campaigns: [], offers: [] };

  DEMO_BUSINESSES.forEach((biz, b) => {
    const businessId = businessIds[b];
    if (!businessId) return;
    for (let back = MONTHS_BACK; back >= 0; back--) {
      // The two smaller brands skip a month now and then.
      if (b > 0 && rand() < 0.15) continue;
      const monthStart = new Date(now.getFullYear(), now.getMonth() - back, 1, 10);
      const created = new Date(monthStart);
      created.setDate(1 + Math.floor(between(0, back === 0 ? Math.max(1, now.getDate() - 7) : 18)));
      if (created > now) created.setTime(now.getTime() - 6 * 864e5);

      const cast = pickN(CREATORS, 4 + Math.floor(rand() * 3));
      const product = biz.products[MONTHS_BACK - back];
      const brief = demoBrief(biz.brand, product, [...biz.interests], cast);
      const plan = fallbackCampaign(brief, cast);
      plan.pieces.forEach((p, i) => (p.date = shortDate(addDays(created, 8 + i * 2))));

      const campaignId = randomUUID();
      let spent = 0;
      for (const c of cast) {
        const fee = Math.max(100, Math.round((c.fee * between(0.8, 1.1)) / 50) * 50);
        const roll = rand();
        const status: OfferStatus = roll < 0.12 ? "declined" : "accepted";
        const postedAt = addDays(created, Math.floor(between(4, 13)));
        const posted = status === "accepted" && postedAt < now;
        if (posted) spent += fee;
        const base = fallbackOffer(brief, c);
        const answeredAt = addDays(created, 1);
        out.offers.push({
          id: randomUUID(),
          campaignId,
          businessId,
          creatorId: c.id,
          brand: biz.brand,
          product,
          offer: { ...base, fee, fairness: fee > c.fee ? "above" : fee === c.fee ? "fair" : "below", postBy: shortDate(addDays(created, 14)) },
          status,
          note: "",
          createdAt: created.toISOString(),
          answeredAt: (answeredAt < now ? answeredAt : now).toISOString(),
          seenByCreator: true,
          seenByBusiness: true,
          post: posted
            ? {
                platform: c.platforms[0],
                url: `https://example.com/demo-post/${c.id}-${created.getMonth() + 1}`,
                views: Math.round((c.followers * between(0.4, 2.2) * (c.engagement / 7)) / 10) * 10,
                postedAt: postedAt.toISOString(),
                viewsUpdatedAt: postedAt.toISOString(),
              }
            : null,
          demo: true,
        });
      }
      out.campaigns.push({
        id: campaignId,
        businessId,
        brief,
        campaign: { ...plan, spent },
        creatorIds: cast.map((c) => c.id),
        createdAt: created.toISOString(),
        // The newest campaign has no revenue yet, so the dashboard can ask for it.
        revenue: back === 0 || spent === 0 ? null : Math.round((spent * between(1.4, 3.8)) / 10) * 10,
        demo: true,
      });
    }
  });
  return out;
}

function demoBrief(brand: string, product: string, interests: Interest[], cast: Creator[]): Brief {
  const budget = Math.round(cast.reduce((s, c) => s + c.fee, 0) / 100) * 100;
  return {
    brand,
    product,
    summary: `${brand} is launching ${product} for fans aged 18 to 30.`,
    budget,
    audienceAge: [18, 30],
    country: "Romania",
    platforms: ["tiktok", "instagram"],
    interests,
    vibe: ["energetic", "authentic"] as Vibe[],
    creatorsWanted: cast.length,
  };
}

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 864e5);
const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
