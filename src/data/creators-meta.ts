// Creator-side metadata for all 20 creators: specialization, setup, ratings, reviews,
// Spotify proof, local buzz, and headliner scout representation.
import type { CreatorMeta, Creator } from "@/lib/types";

const META: Record<string, CreatorMeta> = {
  "david-radu": {
    verified: true,
    specialization: "Electronic DJ & live modular synth",
    setup: "Solo + lighting tech",
    rating: 4.9,
    reviewCount: 42,
    spotifyListeners: 48500,
    localBuzz: "Sold out 3 warehouse nights in Bucharest & Control Club resident",
    scoutName: "Andrei Vasile",
    scoutEmail: "andrei.vasile@creatormatch.demo",
    scoutPhone: "+40 721 000 104",
    reviews: [
      { id: "r1", author: "Mara Ionescu", role: "Verified fan", rating: 5, text: "The transition into the second hour had the whole hall jumping. Insane sound control.", date: "Nov 2026" },
      { id: "r2", author: "Control Club Booking", role: "Venue partner", rating: 5, text: "Zero ego, arrives early for soundcheck, brings a loyal crowd every single time.", date: "Oct 2026" },
    ],
  },
  "bianca-neagu": {
    verified: true,
    specialization: "Acoustic & electric guitar, indie-pop vocals",
    setup: "Solo (guitar) or 3-piece acoustic trio",
    rating: 4.9,
    reviewCount: 38,
    spotifyListeners: 31200,
    localBuzz: "Known across Bucharest high schools & Expirat Friday acoustic sessions",
    scoutName: "Elena Muresan",
    scoutEmail: "elena.muresan@creatormatch.demo",
    scoutPhone: "+40 744 000 218",
    reviews: [
      { id: "r3", author: "Stefan D.", role: "Verified fan", rating: 5, text: "Her live guitar tone is even warmer than on Spotify. Everyone sang the chorus back.", date: "Nov 2026" },
      { id: "r4", author: "Expirat Halele Carol", role: "Venue partner", rating: 5, text: "Holds a room of 400 people completely quiet with just one guitar and a loop pedal.", date: "Oct 2026" },
    ],
  },
  "vlad-munteanu": {
    verified: true,
    specialization: "Hip-hop vocals & live beat-driven rap",
    setup: "4-piece crew (MC, DJ, live drums, hype)",
    rating: 4.8,
    reviewCount: 51,
    spotifyListeners: 89400,
    localBuzz: "Constanta beachfront cyphers & 200k streams on 'Valul Nou'",
    scoutName: "Radu Petrescu",
    scoutEmail: "radu.petrescu@creatormatch.demo",
    scoutPhone: "+40 733 000 309",
    reviews: [
      { id: "r5", author: "Cristi M.", role: "Verified fan", rating: 5, text: "The 4-piece setup with a live drummer makes his tracks hit ten times harder live.", date: "Nov 2026" },
      { id: "r6", author: "Arenele Romane Team", role: "Event organizer", rating: 4.8, text: "Always brings an opening act from the local scene and genuinely shares the spotlight.", date: "Sep 2026" },
    ],
  },
  "lucas-florea": {
    verified: true,
    specialization: "Ambient electronic & field-recording live set",
    setup: "Solo (live hardware rig)",
    rating: 4.8,
    reviewCount: 19,
    spotifyListeners: 14800,
    localBuzz: "Bucharest conservatory & underground art-space regular",
    scoutName: "Matei Dragan",
    scoutEmail: "matei.dragan@creatormatch.demo",
    scoutPhone: "+40 722 000 519",
    reviews: [
      { id: "r7", author: "Ioana P.", role: "Verified fan", rating: 5, text: "Warmup set felt like a film soundtrack. Perfect opener before a main electronic act.", date: "Nov 2026" },
    ],
  },
  "ilinca-dobre": {
    verified: true,
    specialization: "Stage choreography & live dance crew",
    setup: "Team of 4 dancers",
    rating: 4.9,
    reviewCount: 33,
    spotifyListeners: 9200,
    localBuzz: "Choreographed 6 viral Bucharest music videos & festival flashmobs",
    scoutName: "Sorina Popa",
    scoutEmail: "sorina.popa@creatormatch.demo",
    scoutPhone: "+40 755 000 412",
    reviews: [
      { id: "r8", author: "Nora V.", role: "Verified fan", rating: 5, text: "Their 4-person stage routine turned a regular pop concert into a full arena show.", date: "Nov 2026" },
    ],
  },
  "alexia-stan": {
    verified: true,
    specialization: "Festival host, backstage storytelling & live DJ warmups",
    setup: "Solo host & creator",
    rating: 4.7,
    reviewCount: 27,
    localBuzz: "Cluj-Napoca student festivals & Form Space regular host",
    reviews: [
      { id: "r9", author: "Form Space Cluj", role: "Venue partner", rating: 4.8, text: "Knows how to warm up a crowd and brings her whole Cluj community with her.", date: "Oct 2026" },
    ],
  },
  "tudor-marin": {
    verified: true,
    specialization: "Tour documentary & live concert visual direction",
    setup: "2-person film & audio crew",
    rating: 4.8,
    reviewCount: 24,
    localBuzz: "Documented Electric Castle & Untold indie stages since 2019",
    reviews: [
      { id: "r10", author: "Mihai R.", role: "Verified fan", rating: 5, text: "His aftermovies are the reason I discovered three local bands this year.", date: "Oct 2026" },
    ],
  },
  "teodora-lazar": {
    verified: true,
    specialization: "Music video direction & live stage visuals (VJ)",
    setup: "Solo VJ / 3-person film unit",
    rating: 4.9,
    reviewCount: 21,
    localBuzz: "Directed 12 indie music videos for Bucharest & Cluj emerging acts",
    reviews: [
      { id: "r11", author: "Quantic Club", role: "Venue partner", rating: 5, text: "Her live projections elevate any opening act to headliner quality.", date: "Nov 2026" },
    ],
  },
  "rares-costache": {
    verified: true,
    specialization: "Punk/skate guitar riffs & street culture curation",
    setup: "Duo (guitar + bass)",
    rating: 4.7,
    reviewCount: 29,
    spotifyListeners: 11400,
    localBuzz: "Cluj skatepark sessions & local college rock nights",
    reviews: [
      { id: "r12", author: "Danut K.", role: "Verified fan", rating: 4.8, text: "Raw energy, zero pretense. They got a mosh pit going in 90 seconds.", date: "Oct 2026" },
    ],
  },
  "daria-popescu": {
    verified: true,
    specialization: "Campus acoustic sets & student event host",
    setup: "Solo (ukulele & vocals)",
    rating: 4.9,
    reviewCount: 31,
    spotifyListeners: 6400,
    localBuzz: "Everyone at West University Timisoara knows her Friday dorm sessions",
    scoutName: "Ioana Stan",
    scoutEmail: "ioana.stan@creatormatch.demo",
    scoutPhone: "+40 766 000 627",
    reviews: [
      { id: "r13", author: "Alina T.", role: "Verified fan", rating: 5, text: "Super relatable on stage, makes a 500-person crowd feel like a living room.", date: "Nov 2026" },
    ],
  },
  "maria-ene": {
    verified: true,
    specialization: "Stage styling & festival look direction",
    setup: "Solo stylist + assistant",
    rating: 4.7,
    reviewCount: 22,
    localBuzz: "Styles Bucharest pop acts for headline nights and press shoots",
    reviews: [
      { id: "r14", author: "Bianca N.", role: "Collaborating creator", rating: 5, text: "Built my entire tour wardrobe in two days without breaking the budget.", date: "Oct 2026" },
    ],
  },
  "ana-gheorghe": {
    verified: true,
    specialization: "Live concert photography & tour press kits",
    setup: "Solo photographer",
    rating: 4.9,
    reviewCount: 35,
    localBuzz: "Official pit photographer for Sibiu & Bucharest indie venues",
    reviews: [
      { id: "r15", author: "David Radu", role: "Headliner", rating: 5, text: "Delivered 60 edited live shots before we even left the venue.", date: "Nov 2026" },
    ],
  },
  "mihai-lungu": {
    verified: true,
    specialization: "Stand-up warmups & live crowd comedy",
    setup: "Solo performer",
    rating: 4.8,
    reviewCount: 47,
    localBuzz: "Iasi student comedy clubs & national college tour opener",
    reviews: [
      { id: "r16", author: "Vlad C.", role: "Verified fan", rating: 5, text: "Warming up a concert crowd with 10 minutes of crowd work was genius.", date: "Sep 2026" },
    ],
  },
};

export function getCreatorMeta(creator: Creator): CreatorMeta {
  const existing = META[creator.id];
  if (existing) return existing;
  return {
    verified: true,
    specialization: creator.niche,
    setup: "Solo creator",
    rating: 4.6,
    reviewCount: 14,
    localBuzz: `Active across the ${creator.city} scene`,
    reviews: [
      {
        id: `r-${creator.id}`,
        author: `${creator.city} Local Stage`,
        role: "Event partner",
        rating: 4.6,
        text: `Consistent, professional, and genuinely connected with their ${creator.city} audience.`,
        date: "Oct 2026",
      },
    ],
  };
}
