// Small shared pieces. Frontend owns this file.
import Link from "next/link";
import { useLooks } from "@/lib/looks";
import { Figure } from "./Portrait";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 text-center text-base font-bold transition-[background-color,border-color,transform] active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100";
const small = "!min-h-11 !px-4 text-[0.95rem]";

export const button = {
  /** The one thing to do next. */
  primary: `${base} bg-ink text-white hover:bg-ink-up disabled:hover:bg-ink`,
  /** Picking someone, or saying yes. Green is kept for that. */
  yes: `${base} bg-key text-ink hover:bg-[#1fbd65] disabled:hover:bg-key`,
  quiet: `${base} border-[1.5px] border-ink/35 text-ink hover:border-ink hover:bg-ink/5`,
  /** On ink surfaces. */
  light: `${base} bg-white text-ink hover:bg-white/85`,
  small,
};

/** A choice in a row of choices. Use with aria-pressed. */
export const chip =
  "inline-flex min-h-11 items-center rounded-full border-[1.5px] border-ink/30 px-4 text-[0.95rem] font-semibold whitespace-nowrap transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white";

export const textLink = "font-semibold underline decoration-ink/35 decoration-2 underline-offset-4 hover:decoration-ink";

export const wrap = "mx-auto w-full max-w-[1320px] px-5 md:px-10";

/** The name does what the product does: it gets wider where it matches. */
export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="CreatorMatch" className="font-display inline-flex min-h-11 items-center text-[1.35rem] leading-none font-extrabold tracking-[-0.03em]">
      <span style={{ fontStretch: "62%" }}>creator</span>
      <span style={{ fontStretch: "132%" }}>match</span>
    </Link>
  );
}

/** Two or three views of the same thing, side by side. */
export function Switch<T extends string>({
  label,
  options,
  value,
  onChange,
  className = "",
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`inline-flex rounded-lg bg-wall p-1 ring-[1.5px] ring-ink ${className}`}>
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className="min-h-11 flex-1 rounded-md px-4 text-[0.95rem] font-bold whitespace-nowrap transition-colors hover:bg-ink/10 aria-pressed:bg-ink aria-pressed:text-white md:px-5"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** Title block at the top of a working screen. */
export function PageTitle({ title, children, aside }: { title: string; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div className="max-w-3xl">
        <h1 className="display t1">{title}</h1>
        {children && <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-soft">{children}</p>}
      </div>
      {aside}
    </div>
  );
}

/** Small square portrait on its backdrop paper. */
export function Thumb({ id, className = "size-12" }: { id: string; className?: string }) {
  const { paperOf } = useLooks();
  return (
    <span className={`relative block shrink-0 overflow-hidden ${className}`} style={{ background: paperOf(id) }}>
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
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
      <span className="flex size-[1.15rem] items-center justify-center rounded-full bg-ink text-white">
        <CheckIcon className="size-3" />
      </span>
      {compact ? <span className="sr-only">{label}</span> : label}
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
