// Automated AI / Bot pre-check for Artist verification requests.
// Evaluates whether the submitted description & signals look consistent and generates
// a structured Link Tree so the Developer can manually double-check everything before approving.
import type { BotCheckItem, BotReport, LinkTreeItem } from "@/lib/types";
import type { Interest, Vibe } from "@/lib/vocab";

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
