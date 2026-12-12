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

/** "2026-12" → "Dec" or "December 2026" */
export function monthName(key: string, long = false) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", long ? { month: "long", year: "numeric" } : { month: "short" });
}

/** "music, nightlife and festivals" */
export function list(items: string[]) {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
