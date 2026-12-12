"use client";

import { useState } from "react";

// Shows any page of the app inside phone-sized frames, side by side.
// Open http://localhost:3000/preview (or /preview on a Vercel preview link).
const DEVICES = [
  { name: "iPhone SE", width: 375, height: 667 },
  { name: "iPhone 15", width: 393, height: 852 },
  { name: "Pixel 8", width: 412, height: 915 },
];

export default function PreviewPage() {
  const [path, setPath] = useState("/");
  const [draft, setDraft] = useState("/");
  const [scale, setScale] = useState(0.8);
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="min-h-screen bg-neutral-900 p-6 text-neutral-100">
      <form
        className="mb-6 flex flex-wrap items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const next = draft.startsWith("/") ? draft : `/${draft}`;
          setPath(next.startsWith("//") ? "/" : next);
        }}
      >
        <h1 className="mr-4 text-lg font-semibold">Mobile preview</h1>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-64 rounded-md border border-neutral-700 bg-neutral-800 px-3 py-1.5 font-mono text-sm"
          aria-label="Page path"
        />
        <button className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-black">
          Go
        </button>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="rounded-md border border-neutral-600 px-3 py-1.5 text-sm"
        >
          Reload
        </button>
        <label className="ml-4 flex items-center gap-2 text-sm text-neutral-400">
          Zoom
          <input
            type="range"
            min={0.4}
            max={1}
            step={0.05}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
          {Math.round(scale * 100)}%
        </label>
      </form>

      <div className="flex flex-wrap items-start gap-8">
        {DEVICES.map((d) => (
          <figure key={d.name} className="flex flex-col items-center gap-2">
            <div
              style={{ width: d.width * scale + 24, height: d.height * scale + 24 }}
              className="rounded-[2.5rem] bg-black p-3 shadow-2xl ring-1 ring-neutral-700"
            >
              <div
                style={{ width: d.width * scale, height: d.height * scale }}
                className="overflow-hidden rounded-[2rem] bg-white"
              >
                <iframe
                  key={`${path}-${reloadKey}`}
                  src={path}
                  title={`${d.name} preview`}
                  style={{
                    width: d.width,
                    height: d.height,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                  }}
                  className="border-0"
                />
              </div>
            </div>
            <figcaption className="text-xs text-neutral-400">
              {d.name} · {d.width}×{d.height}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
