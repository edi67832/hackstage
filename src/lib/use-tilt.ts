"use client";

// Hover tilt for cards: the card leans toward the mouse, grows slightly and catches a soft glare.
// Put `ref` on the element that should tilt (it needs the `tilt` class from globals.css) and spread
// `handlers` on the element that receives the mouse, which can be the same one or a parent.
// Touch and pen are ignored; people who prefer reduced motion get the lift without the lean.
import { useRef, type PointerEvent } from "react";

export function useTilt<T extends HTMLElement>(maxDeg = 7) {
  const ref = useRef<T>(null);

  function onPointerMove(e: PointerEvent) {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width);
    const py = clamp((e.clientY - r.top) / r.height);
    const lean = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : maxDeg;
    el.style.setProperty("--rx", `${((0.5 - py) * 2 * lean).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((px - 0.5) * 2 * lean).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${Math.round(px * 100)}%`);
    el.style.setProperty("--gy", `${Math.round(py * 100)}%`);
    el.dataset.tilting = "";
  }

  function onPointerLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
    delete el.dataset.tilting;
  }

  return { ref, handlers: { onPointerMove, onPointerLeave } };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
