// Seeded public business announcements (open campaigns).
// Any verified artist can browse and respond to these even without a private invite.
import type { PublicAnnouncement } from "@/lib/types";

export const SEED_ANNOUNCEMENTS: PublicAnnouncement[] = [
  {
    id: "ann-pulse-earbuds",
    postedBy: "Pulse Audio RO",
    postedAt: "11 Dec",
    description:
      "Launching noise-cancelling festival earbuds for Romanian music fans aged 18–26. Looking for authentic musicians, DJs, or concert creators to film a real soundcheck or backstage clip.",
    brief: {
      brand: "Pulse Audio",
      product: "Festival Earbuds",
      summary: "Authentic backstage & soundcheck clips for festival-ready earbuds.",
      budget: 2400,
      audienceAge: [18, 26],
      country: "Romania",
      platforms: ["tiktok", "instagram"],
      interests: ["music", "festivals", "electronic", "nightlife"],
      vibe: ["energetic", "authentic", "bold"],
      creatorsWanted: 3,
    },
    privateInvites: [],
    artistResponses: [],
  },
  {
    id: "ann-velvet-soda",
    postedBy: "Velvet Craft Soda",
    postedAt: "10 Dec",
    description:
      "Opening our winter pop-up bar near Control Club & Expirat in Bucharest. We want indie singers, guitarists, or lifestyle creators to feature our zero-sugar botanical drinks at rehearsal or gigs.",
    brief: {
      brand: "Velvet Craft Soda",
      product: "Winter Botanical Launch",
      summary: "Indie rehearsal & gig moments featuring craft botanical sodas.",
      budget: 1800,
      audienceAge: [18, 28],
      country: "Romania",
      platforms: ["instagram", "tiktok"],
      interests: ["music", "pop", "lifestyle", "nightlife"],
      vibe: ["authentic", "aesthetic", "chill"],
      creatorsWanted: 3,
    },
    privateInvites: [],
    artistResponses: [],
  },
  {
    id: "ann-kicks-cluj",
    postedBy: "Nordic Streetwear",
    postedAt: "9 Dec",
    description:
      "Dropping a limited skate & stage sneaker capsule in Cluj and Bucharest. Open to hip-hop creators, bands, and street culture creators who want paid promo + free tour gear.",
    brief: {
      brand: "Nordic Streetwear",
      product: "Stage Runner Capsule",
      summary: "High-energy stage & street clips wearing the new sneaker drop.",
      budget: 2800,
      audienceAge: [16, 26],
      country: "Romania",
      platforms: ["tiktok", "instagram", "youtube"],
      interests: ["music", "hiphop", "fashion", "sports"],
      vibe: ["edgy", "bold", "energetic"],
      creatorsWanted: 4,
    },
    privateInvites: [],
    artistResponses: [],
  },
];
