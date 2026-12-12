// Small shared pieces. Frontend owns this file.
import Link from "next/link";
import type { Creator } from "@/lib/types";

const AVATAR_COLORS = ["bg-pink", "bg-sun", "bg-lilac", "bg-mint"];

function colorFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

/** Portrait if one exists in /public/creators, otherwise initials on a colour disc. */
export function Avatar({ creator, size = 48 }: { creator: Creator; size?: number }) {
  const initials = creator.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);
  if (creator.photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- local demo portraits, sizes vary
      <img
        src={creator.photo}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${colorFor(creator.id)} font-display inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-ink`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {initials}
    </span>
  );
}

/** Fit out of 100, drawn as a ring. The number is computed in code, never by the AI. */
export function FitRing({ fit, size = 56, muted = false }: { fit: number; size?: number; muted?: boolean }) {
  const r = size / 2 - 4;
  const length = 2 * Math.PI * r;
  const stroke = muted ? "var(--low)" : fit >= 85 ? "var(--sun)" : "var(--pink)";
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - fit / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ ["--ring-length" as string]: length }}
        />
      </svg>
      <span className="font-display absolute inset-0 flex items-center justify-center text-xl font-extrabold">
        {fit}
      </span>
      <span className="sr-only">Fit {fit} out of 100</span>
    </span>
  );
}

export function Wordmark() {
  return (
    <Link href="/" className="font-display text-lg font-extrabold tracking-wide text-paper">
      creatormatch
    </Link>
  );
}

const base =
  "inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold transition active:scale-[0.98] disabled:opacity-50";

export const button = {
  primary: `${base} bg-pink text-ink hover:brightness-105`,
  quiet: `${base} border border-line text-paper hover:bg-stage`,
  ink: `${base} bg-ink text-paper hover:brightness-125`,
  inkQuiet: `${base} border border-ink/20 text-ink hover:bg-ink/5`,
};

export function formatFollowers(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}K`;
  return String(n);
}

export function euro(n: number) {
  return `€${n.toLocaleString("en-GB")}`;
}

/** The phone-width column every screen sits in. */
export function Screen({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <main className={`mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pb-10 ${className}`}>{children}</main>;
}
