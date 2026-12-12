// The cast standing shoulder to shoulder on one sheet of backdrop paper.
import { Figure } from "./Portrait";

// Small height differences so a row of people reads as a group, not a grid.
const HEIGHTS = [94, 100, 88, 97, 91, 100, 86];

export function GroupShot({
  ids,
  className = "",
  overlap = 0.26,
  animate = true,
}: {
  ids: string[];
  className?: string;
  /** How much neighbours overlap, as a share of one person's width. */
  overlap?: number;
  animate?: boolean;
}) {
  // Each person's slot is equal, and figures are wider than their slot so shoulders overlap.
  const width = 100 / (1 - overlap);
  return (
    <div className={`flex items-end justify-center overflow-x-visible overflow-y-clip ${className}`} aria-hidden="true">
      {ids.map((id, i) => (
        <div key={id} className="relative flex min-w-0 flex-1 justify-center" style={{ zIndex: i % 2 ? 1 : 2 }}>
          <div
            className={`shrink-0 ${animate ? "step-up" : ""}`}
            style={{
              width: `${(width * HEIGHTS[i % HEIGHTS.length]) / 100}%`,
              animationDelay: `${80 + Math.abs(i - (ids.length - 1) / 2) * 90}ms`,
            }}
          >
            <Figure id={id} className="block w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
