// The words the matcher understands. Creators are tagged with these,
// and both the AI and the offline parser map a brief onto them.

export const INTERESTS = [
  "music",
  "electronic",
  "hiphop",
  "pop",
  "nightlife",
  "festivals",
  "dance",
  "fashion",
  "beauty",
  "lifestyle",
  "fitness",
  "sports",
  "gaming",
  "tech",
  "food",
  "travel",
  "comedy",
  "art",
  "photography",
  "film",
  "student life",
  "sustainability",
  "cars",
] as const;
export type Interest = (typeof INTERESTS)[number];

export const VIBES = [
  "energetic",
  "chill",
  "funny",
  "aesthetic",
  "edgy",
  "authentic",
  "glam",
  "nerdy",
  "wholesome",
  "bold",
] as const;
export type Vibe = (typeof VIBES)[number];

export const PLATFORMS = ["tiktok", "instagram", "youtube"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
};

/** Extra words people type that mean one of our interests. */
export const INTEREST_SYNONYMS: Record<string, Interest> = {
  techno: "electronic",
  edm: "electronic",
  house: "electronic",
  dj: "electronic",
  rap: "hiphop",
  "hip-hop": "hiphop",
  "hip hop": "hiphop",
  party: "nightlife",
  parties: "nightlife",
  clubbing: "nightlife",
  clubs: "nightlife",
  festival: "festivals",
  concert: "music",
  concerts: "music",
  songs: "music",
  style: "fashion",
  outfits: "fashion",
  makeup: "beauty",
  skincare: "beauty",
  gym: "fitness",
  workout: "fitness",
  football: "sports",
  skate: "sports",
  games: "gaming",
  gamers: "gaming",
  gadgets: "tech",
  phones: "tech",
  cooking: "food",
  drinks: "food",
  trips: "travel",
  memes: "comedy",
  funny: "comedy",
  students: "student life",
  university: "student life",
  campus: "student life",
  eco: "sustainability",
  green: "sustainability",
  design: "art",
  movies: "film",
};

export const COUNTRY_WORDS: Record<string, string> = {
  romania: "Romania",
  romanian: "Romania",
  bucharest: "Romania",
  cluj: "Romania",
};
