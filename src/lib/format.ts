import type { Lang } from "./i18n";

export function formatFollowers(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}K`;
  return String(n);
}

export function euro(n: number) {
  return `€${n.toLocaleString("en-GB")}`;
}

/** "music, nightlife and festivals" / "muzică, viață de noapte și festivaluri" */
export function list(items: string[], lang: Lang = "en") {
  if (items.length < 2) return items.join("");
  const joiner = lang === "ro" ? " și " : " and ";
  return `${items.slice(0, -1).join(", ")}${joiner}${items[items.length - 1]}`;
}
