// Shared UI primitives — Editorial geometry (Glacier Blue + Deep Alpine Navy + Brushed Champagne Gold).
import Link from "next/link";
import { Figure } from "./Portrait";
import { useLooks } from "@/lib/looks";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-center text-sm font-bold tracking-[-0.01em] transition-[background-color,border-color,box-shadow,transform] duration-250 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-0.5 active:translate-y-[2px] active:scale-[0.95] disabled:opacity-45 disabled:hover:translate-y-0 disabled:active:translate-y-0 disabled:active:scale-100";

export const button = {
  primary: `${base} bg-key text-ink shadow-sm shadow-ink/10 hover:bg-[#d9a93c] hover:shadow-md disabled:hover:bg-key`,
  ink: `${base} bg-ink text-white shadow-sm hover:bg-[#143058]`,
  quiet: `${base} border border-ink/20 bg-wall text-ink hover:border-ink hover:bg-floor`,
};

export const textLink =
  "font-semibold text-ink underline decoration-ink/35 decoration-2 underline-offset-4 hover:decoration-ink";

export const wrap = "mx-auto w-full max-w-[1320px] px-5 md:px-10";

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center font-display text-[1.4rem] leading-none font-black tracking-[-0.04em] text-ink">
      creator
      <span className="ml-0.5 rounded-md bg-key px-1.5 py-0.5 text-ink transition-transform duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-2 group-hover:scale-105">match</span>
    </Link>
  );
}

/** Split-tone hero display headline (Crisp Alpine White lead + Deep Navy anchor on Glacier Blue). */
export function SplitHeadline({ text, className = "" }: { text: string; className?: string }) {
  const words = text.trim().split(/\s+/);
  const splitAt = words.length > 3 ? 2 : 1;
  const lead = words.slice(0, splitAt).join(" ");
  const rest = words.slice(splitAt).join(" ");
  return (
    <h1 className={`display text-ink ${className}`}>
      <span className="text-white [text-shadow:0_2px_14px_rgba(11,31,58,0.12)]">{lead}</span>
      {rest ? <> {rest}</> : null}
    </h1>
  );
}

/** Small square portrait on its backdrop paper. */
export function Thumb({ id, className = "size-12" }: { id: string; className?: string }) {
  const { paperOf } = useLooks();
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-lg ring-1 ring-ink/10 ${className}`} style={{ background: paperOf(id) }}>
      <Figure id={id} className="absolute -top-[6%] left-1/2 w-[150%] max-w-none -translate-x-1/2" />
    </span>
  );
}

export function CheckIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function PlusIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CloseIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function VerifiedBadge({ label = "Verified creator", compact = false }: { label?: string; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-0.5 text-xs font-bold text-white shadow-xs">
      <CheckIcon className="size-3.5 text-key" />
      {!compact && <span>{label}</span>}
    </span>
  );
}

export function StarRating({ rating, count }: { rating: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold tabular-nums text-ink">
      <svg viewBox="0 0 24 24" className="size-4 fill-[#d97706] text-[#d97706]" aria-hidden="true">
        <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z" />
      </svg>
      <span>{rating.toFixed(1)}</span>
      {count !== undefined && <span className="font-normal text-soft">({count})</span>}
    </span>
  );
}
