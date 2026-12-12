import type { Lang } from "./i18n";

export function formatFollowers(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}K`;
  return String(n);
}

export function euro(n: number) {
  return `€${n.toLocaleString("en-GB")}`;
}

/** 1,284 · 12.9K · 4.2M */
export function compact(n: number) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${+(n / 1000).toFixed(1)}K`;
  return n.toLocaleString("en-GB");
}

/** €1,284 · €12.9K */
export function euroCompact(n: number) {
  return `€${compact(n)}`;
}

/** "12 Dec" / "12 dec." */
export function shortDate(iso: string, lang: Lang = "en") {
  return new Date(iso).toLocaleDateString(lang === "ro" ? "ro-RO" : "en-GB", { day: "numeric", month: "short" });
}

/** "2026-12" → "Dec" or "December 2026" / "dec." or "decembrie 2026" */
export function monthName(key: string, long = false, lang: Lang = "en") {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(lang === "ro" ? "ro-RO" : "en-GB", long ? { month: "long", year: "numeric" } : { month: "short" });
}

/** "music, nightlife and festivals" / "muzică, viață de noapte și festivaluri" */
export function list(items: string[], lang: Lang = "en") {
  if (items.length < 2) return items.join("");
  const joiner = lang === "ro" ? " și " : " and ";
  return `${items.slice(0, -1).join(", ")}${joiner}${items[items.length - 1]}`;
}
