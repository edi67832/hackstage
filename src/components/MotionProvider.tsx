"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const INTERACTIVE = "button:not(:disabled), a[href], [role='button'], summary";

function isCardLike(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  return rect.height > 88 || el.classList.contains("card-lift");
}

function triggerBounceUp(el: HTMLElement) {
  const cls = isCardLike(el) ? "is-card-bouncing" : "is-bouncing";
  el.classList.remove("is-pressed", "is-card-pressed", "is-bouncing", "is-card-bouncing");
  void el.offsetWidth;
  el.classList.add(cls);

  const cleanup = () => el.classList.remove(cls);
  el.addEventListener("animationend", cleanup, { once: true });
  window.setTimeout(cleanup, 420);
}

/**
 * Two-phase tactile spring animation across the whole app:
 * 1. On pointerdown: button sinks down immediately.
 * 2. On release/click: action/navigation fires while compressed at the bottom,
 *    and the button springs back UP as the new page or UI state appears.
 */
export function MotionProvider() {
  const pathname = usePathname();
  const pendingNavHref = useRef<string | null>(null);

  // When a new route finishes mounting, spring the newly active nav button up from the bottom
  useEffect(() => {
    const expected = pendingNavHref.current;
    if (!expected) return;
    pendingNavHref.current = null;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const matching = document.querySelectorAll<HTMLElement>(
      `a[aria-current="page"], a[href="${CSS.escape(pathname)}"]`,
    );
    matching.forEach((el) => {
      if (el.dataset.noBounce === "true") return;
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) triggerBounceUp(el);
    });
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pressedEl: HTMLElement | null = null;

    function findInteractive(target: EventTarget | null) {
      const el = (target as HTMLElement | null)?.closest<HTMLElement>(INTERACTIVE) ?? null;
      if (!el || el.dataset.noBounce === "true") return null;
      const rect = el.getBoundingClientRect();
      // Skip tiny inline text controls (< 28px tall) so translating down 3.5px on pointerdown never shifts them out from under the cursor before pointerup.
      if (rect.width === 0 || rect.height < 28) return null;
      return el;
    }

    function onPointerDown(e: PointerEvent) {
      if (reduced.matches || e.button !== 0) return;
      const el = findInteractive(e.target);
      if (!el) return;
      pressedEl = el;
      el.classList.remove("is-bouncing", "is-card-bouncing");
      el.classList.add(isCardLike(el) ? "is-card-pressed" : "is-pressed");
    }

    function onRelease(e: PointerEvent) {
      if (!pressedEl) return;
      const el = pressedEl;
      pressedEl = null;

      if (reduced.matches) {
        el.classList.remove("is-pressed", "is-card-pressed");
        return;
      }

      // If releasing on a link that navigates to another route, remember it so
      // the newly mounted page's active nav button springs back up on load
      const anchor = el.tagName === "A" ? (el as HTMLAnchorElement) : null;
      if (anchor && anchor.origin === window.location.origin && anchor.pathname !== window.location.pathname) {
        pendingNavHref.current = anchor.pathname;
      }

      // Spring back up from the compressed bottom state on the next frame,
      // right as the click handler / route transition fires
      const stillOver = e.type === "pointerup";
      requestAnimationFrame(() => {
        if (stillOver || el.isConnected) triggerBounceUp(el);
      });
    }

    function onClick(e: MouseEvent) {
      // Keyboard activation (detail === 0) skips pointerdown, so still bounce up cleanly
      if (reduced.matches || e.detail !== 0) return;
      const el = findInteractive(e.target);
      if (!el) return;
      const anchor = el.tagName === "A" ? (el as HTMLAnchorElement) : null;
      if (anchor && anchor.origin === window.location.origin && anchor.pathname !== window.location.pathname) {
        pendingNavHref.current = anchor.pathname;
      }
      triggerBounceUp(el);
    }

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerup", onRelease, true);
    document.addEventListener("pointercancel", onRelease, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerup", onRelease, true);
      document.removeEventListener("pointercancel", onRelease, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
