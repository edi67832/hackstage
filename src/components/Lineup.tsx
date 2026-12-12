"use client";

// The casting line-up: people side by side on one sheet of paper, and how big they stand means something.
// Feed it fit scores or follower counts; when the numbers change, everyone grows or shrinks in place.
import type { CSSProperties } from "react";
import { Figure } from "./Portrait";
import { CheckIcon } from "./ui";

export type Standing = {
  id: string;
  name: string;
  /** 0 to 1: how big they stand. */
  size: number;
  /** The number under their name, already formatted: "94" or "350K". */
  value: string;
  /** Read out after the name by screen readers: "fit 94 out of 100". */
  say: string;
  /** Marks the number green: this person fits. */
  good?: boolean;
  /** Puts a green tick by their name. */
  picked?: boolean;
  /** Left out on phones, where only five people have room. */
  wideOnly?: boolean;
};

export function Lineup({
  people,
  selected,
  onSelect,
  label,
  height = "clamp(15rem, 41vh, 27rem)",
  phoneHeight = "15rem",
}: {
  people: Standing[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  label: string;
  /** How tall someone stands at full size. */
  height?: string;
  phoneHeight?: string;
}) {
  const Tag = onSelect ? "button" : "div";
  return (
    <ul
      aria-label={label}
      className="lineup flex items-stretch"
      style={{ "--full": height, "--full-phone": phoneHeight } as CSSProperties}
    >
      {people.map((p, i) => (
        <li key={p.id} className={`relative min-w-0 flex-1 ${p.wideOnly ? "max-md:hidden" : ""}`} style={{ zIndex: 20 - Math.round(p.size * 10) }}>
          <Tag
            {...(onSelect && { type: "button" as const, onClick: () => onSelect(p.id), ...(selected !== undefined && { "aria-pressed": selected === p.id }) })}
            className="group flex h-full w-full flex-col focus-visible:outline-offset-[-3px]"
          >
            <span className="lineup-space relative block w-full" aria-hidden="true">
              <span className="step-up absolute bottom-0 left-1/2 block" style={{ animationDelay: `${60 + i * 55}ms` }}>
                <span className="stand lineup-person block" style={{ "--size": p.size } as CSSProperties}>
                  <Figure id={p.id} className="block h-full w-full" />
                </span>
              </span>
            </span>
            <span className="relative flex w-full flex-1 flex-col items-center gap-1 bg-wall px-0.5 shadow-[1px_0_0_var(--wall)] pt-2.5 pb-3 text-center group-[button]:group-hover:bg-floor group-aria-pressed:bg-ink group-aria-pressed:text-white md:pt-3 md:pb-4">
              <span className="display by-fit block max-w-full overflow-hidden text-[0.95rem] leading-tight whitespace-nowrap md:text-[1.35rem]" style={{ "--fit": p.size } as CSSProperties}>
                {p.name.split(" ")[0]}
              </span>
              <span className={`px-1.5 text-sm font-bold tabular-nums md:text-base ${p.good ? "bg-key text-ink" : ""}`} aria-hidden="true">
                {p.value}
              </span>
              {p.picked && (
                <span className="absolute -top-6 flex size-7 items-center justify-center rounded-full bg-key ring-[3px] ring-wall" aria-hidden="true">
                  <CheckIcon className="size-4" />
                </span>
              )}
              <span className="sr-only">{p.say}</span>
            </span>
          </Tag>
        </li>
      ))}
    </ul>
  );
}
