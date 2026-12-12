// Small shared pieces. Frontend owns this file.
import Link from "next/link";
import { Figure, paperOf } from "./Portrait";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-center text-base font-semibold transition-[background-color,transform] active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100";

export const button = {
  primary: `${base} bg-key text-ink hover:bg-[#23bd61] disabled:hover:bg-key`,
  ink: `${base} bg-ink text-white hover:bg-[#52203f]`,
  quiet: `${base} border-[1.5px] border-ink/25 text-ink hover:border-ink`,
};

export const textLink = "font-semibold underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink";

export const wrap = "mx-auto w-full max-w-[1360px] px-5 md:px-10";

export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="font-display text-[1.7rem] leading-none font-extrabold tracking-[-0.04em]">
      creatormatch
    </Link>
  );
}

/** Small square portrait on its backdrop paper. */
export function Thumb({ id, className = "size-12" }: { id: string; className?: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-md ${className}`} style={{ background: paperOf(id) }}>
      <Figure id={id} className="absolute -top-[6%] left-1/2 w-[150%] max-w-none -translate-x-1/2" />
    </span>
  );
}

export function CheckIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function PlusIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CloseIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function VerifiedBadge({ label = "Verified creator", compact = false }: { label?: string; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-key px-2.5 py-0.5 text-xs font-bold text-ink">
      <CheckIcon className="size-3.5" />
      {!compact && <span>{label}</span>}
    </span>
  );
}

export function StarRating({ rating, count }: { rating: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold tabular-nums">
      <svg viewBox="0 0 24 24" className="size-4 fill-ink text-ink" aria-hidden="true">
        <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z" />
      </svg>
      <span>{rating.toFixed(1)}</span>
      {count !== undefined && <span className="font-normal text-soft">({count})</span>}
    </span>
  );
}
