"use client";

// A concert as a gig poster. Billing is size: the headliner stands tallest, openers stand smaller,
// and a free opening slot is an empty outline waiting for someone.
import Link from "next/link";
import { getCreator } from "@/data/creators";
import { euro } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";
import type { EventItem } from "@/lib/types";
import { Figure } from "./Portrait";

export function Poster({
  event,
  href,
  onOpen,
  confirmed = [],
  ticketsLeft,
}: {
  event: EventItem;
  href?: string;
  onOpen?: () => void;
  /** Openers the scout said yes to, on top of the announced ones. */
  confirmed?: { id: string; name: string }[];
  ticketsLeft?: string;
}) {
  const { tr, say, day } = usePhrases();
  const headliner = getCreator(event.headlinerId);
  const openers = event.openingActIds.flatMap((id) => getCreator(id) ?? []);
  const slotOpen = Boolean(event.scoutSlot) && confirmed.length === 0;
  const title = "text-left after:absolute after:inset-0 group-hover:underline group-hover:decoration-[3px] group-hover:underline-offset-4";

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-[4/5] overflow-hidden" style={{ background: event.backdrop }}>
        <div className="relative z-10 p-5">
          <p className="text-[0.95rem] font-bold">
            {day(event.date)}, {event.time}
          </p>
          <h3 className="display mt-1.5 max-w-[12ch] text-[clamp(1.7rem,2.5vw,2.35rem)]">
            {href ? (
              <Link href={href} className={title}>
                {event.title}
              </Link>
            ) : (
              <button type="button" onClick={onOpen} className={title}>
                {event.title}
              </button>
            )}
          </h3>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-center" aria-hidden="true">
          {openers[0] && <Figure id={openers[0].id} className="relative -mr-[13%] block w-[40%]" />}
          {headliner && <Figure id={headliner.id} className="relative z-10 block w-[66%]" />}
          {slotOpen ? (
            <EmptySpot className="relative z-20 -ml-[17%] block w-[40%]" />
          ) : (
            confirmed[0] && <Figure id={confirmed[0].id} className="relative z-20 -ml-[17%] block w-[40%]" />
          )}
        </div>
      </div>
      <div className="flex flex-1 items-start justify-between gap-4 pt-3.5">
        <div className="min-w-0">
          <p className="font-bold">
            {headliner?.name}
            {[...openers.map((o) => o.name), ...confirmed.map((c) => c.name)].map((name) => (
              <span key={name} className="font-normal">
                , {name}
              </span>
            ))}
          </p>
          <p className="text-soft">
            {event.venue}, {say(event.city)}
          </p>
          {slotOpen && <p className="mt-1 font-semibold">{tr("Opening slot still free")}</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="display t3">{euro(event.priceEur)}</p>
          {ticketsLeft && <p className="text-sm text-soft">{ticketsLeft}</p>}
        </div>
      </div>
    </article>
  );
}

/** Someone should be standing here. Same canvas as a portrait. */
export function EmptySpot({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 300 380" className={className} style={style} aria-hidden="true">
      <path
        d="M28 384C30 318 52 292 88 278L122 264V206C106 190 98 160 98 128C98 84 121 62 150 62S202 84 202 128C202 160 194 190 178 206V264L212 278C248 292 270 318 272 384Z"
        fill="#fff"
        stroke="#35102a"
        strokeWidth="5"
        strokeDasharray="4 13"
        strokeLinecap="round"
      />
      <text x="150" y="170" textAnchor="middle" fontSize="92" fontWeight="800" fill="#35102a" className="font-display">
        ?
      </text>
    </svg>
  );
}
