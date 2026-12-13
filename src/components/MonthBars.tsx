"use client";

// One measure over the last six months, as columns. One series, so no legend: the title says what it is.
// The selected month is in ink, the rest in a lighter step of the same hue (validated: 3.4:1 on white).
// Each column is a button: hover or focus shows its value, a click selects that month.
import { useEffect, useRef, useState } from "react";
import { monthName } from "@/lib/format";
import { usePhrases } from "@/lib/phrases";

const ON = "#35102a";
const OFF = "#9c8494";
const GRID = "#ece6eb";

const W = 300;
const H = 132;
const PAD_TOP = 18;
const PAD_LEFT = 40;
const BAR = 22;

export function MonthBars({
  title,
  data,
  format,
  axis,
  selected,
  onSelect,
}: {
  title: string;
  data: { month: string; value: number }[];
  /** Full value, for the tooltip and the cap label. */
  format: (n: number) => string;
  /** Short value, for the y-axis ticks. */
  axis: (n: number) => string;
  /** Months currently in the filter. */
  selected: string[];
  onSelect: (month: string) => void;
}) {
  const { lang, tr } = usePhrases();
  const [hover, setHover] = useState<string | null>(null);
  const [entered, setEntered] = useState(false);
  const figureRef = useRef<HTMLElement>(null);

  // Trigger the ground-up bar rise once the first time this chart enters view on the dashboard.
  // Navigating away and returning remounts the component, so it plays fresh once per visit.
  useEffect(() => {
    const el = figureRef.current;
    if (!el || entered) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setEntered(true));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [entered]);

  const max = Math.max(...data.map((d) => d.value), 0);
  const top = niceMax(max);
  const ticks = [0, top / 2, top];
  const plotW = W - PAD_LEFT;
  const slot = plotW / data.length;
  const y = (v: number) => PAD_TOP + (H - PAD_TOP) * (1 - v / top);
  const single = selected.length === 1;

  return (
    <figure ref={figureRef} className="rounded-xl bg-floor p-4 md:p-5">
      <figcaption className="font-semibold">{title}</figcaption>
      <div className="relative mt-3">
        <svg viewBox={`0 0 ${W} ${H + 22}`} className="block w-full overflow-visible" role="img" aria-label={tr("{title} by month", { title })}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD_LEFT} x2={W} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth="1" />
              <text x={PAD_LEFT - 6} y={y(t) + 4} textAnchor="end" className="fill-soft text-[10px] tabular-nums">
                {axis(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const on = selected.includes(d.month);
            const h = H - y(d.value);
            const x = PAD_LEFT + slot * i + (slot - BAR) / 2;
            return (
              <g key={d.month}>
                {d.value > 0 && (
                  <path
                    d={columnPath(x, y(d.value), BAR, h)}
                    fill={on ? ON : OFF}
                    opacity={hover && hover !== d.month ? 0.75 : 1}
                    style={{
                      transformOrigin: `${x + BAR / 2}px ${H}px`,
                      animationDelay: `${120 + i * 75}ms`,
                    }}
                    className={`${entered ? "bar-grow" : "bar-wait"} transition-[opacity,fill] duration-200 ease-out`}
                  />
                )}
                {/* Only the selected month is labelled at its cap; the rest are on hover, the axis and the table. */}
                {single && on && entered && (
                  <text
                    x={x + BAR / 2}
                    y={y(d.value) - 5}
                    textAnchor="middle"
                    style={{ animationDelay: `${260 + i * 75}ms` }}
                    className="pop-in fill-ink text-[10px] font-semibold"
                  >
                    {format(d.value)}
                  </text>
                )}
                <text x={x + BAR / 2} y={H + 16} textAnchor="middle" className={`text-[11px] ${on ? "fill-ink font-bold" : "fill-soft"}`}>
                  {monthName(d.month, false, lang)}
                </text>
              </g>
            );
          })}
        </svg>
        {/* Hit targets: the whole column slot, not just the painted bar. */}
        <div className="absolute inset-0 flex" style={{ paddingLeft: `${(PAD_LEFT / W) * 100}%` }}>
          {data.map((d) => (
            <button
              key={d.month}
              type="button"
              data-no-bounce="true"
              className="relative flex-1 rounded-md focus-visible:outline-2 focus-visible:outline-offset-0"
              aria-label={`${monthName(d.month, true, lang)}: ${format(d.value)}. ${tr("Show this month.")}`}
              aria-pressed={selected.includes(d.month) && single}
              onPointerEnter={() => setHover(d.month)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(d.month)}
              onBlur={() => setHover(null)}
              onClick={() => onSelect(d.month)}
            >
              {hover === d.month && (
                <span className="pop-in pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-ink px-2.5 py-1.5 text-left whitespace-nowrap text-white shadow-lg">
                  <span className="block text-sm font-bold">{format(d.value)}</span>
                  <span className="block text-xs text-white/75">{monthName(d.month, true, lang)}</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </figure>
  );
}

/** Square at the baseline, 4px rounded at the data end. */
function columnPath(x: number, top: number, w: number, h: number) {
  const r = Math.min(4, h, w / 2);
  const bottom = top + h;
  return `M${x} ${bottom}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + w - r}Q${x + w} ${top} ${x + w} ${top + r}V${bottom}Z`;
}

/** A clean top for the axis: 1, 2, 2.5 or 5 times a power of ten. */
function niceMax(n: number) {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  for (const m of [1, 2, 2.5, 5, 10]) if (n <= m * p) return m * p;
  return 10 * p;
}
