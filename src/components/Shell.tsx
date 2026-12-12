"use client";

// Page frame for the brand's side: steps along the top on desktop,
// a tab bar at the bottom on phones (the same shape an iPhone app would use).
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { LanguageSelect } from "./LanguageSelect";
import { Wordmark, wrap } from "./ui";

export type Step = "brief" | "casting" | "campaign";

const ICONS: Record<Step, React.ReactNode> = {
  brief: <path d="M6 3.5h12v17H6zM9 8h6M9 12h6M9 16h3" />,
  casting: <path d="M4 4h7v9H4zM13 4h7v9h-7zM4 16.5h7M13 16.5h7M4 20h4M13 20h4" />,
  campaign: <path d="M4 10v4h3l9 5V5l-9 5H4zM19.5 9.5v5M8 14.5l1.5 5" />,
};

export function Shell({ current, children }: { current: Step; children: React.ReactNode }) {
  const { brief, picked, lang } = useStore();
  const copy = t(lang);
  const steps: { id: Step; label: string; href: string; ready: boolean }[] = [
    { id: "brief", label: copy.nav.brief, href: "/", ready: true },
    { id: "casting", label: copy.nav.casting, href: "/casting", ready: Boolean(brief) },
    { id: "campaign", label: copy.nav.campaign, href: "/campaign", ready: Boolean(brief) && picked.length > 0 },
  ];

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className={`${wrap} flex h-16 shrink-0 items-center justify-between gap-4 md:h-20`}>
        <Wordmark />
        <div className="flex items-center gap-4 md:gap-8">
          <nav aria-label={copy.nav.stepsLabel} className="hidden gap-8 md:flex">
            {steps.map((s) =>
              s.ready ? (
                <Link
                  key={s.id}
                  href={s.href}
                  aria-current={s.id === current ? "page" : undefined}
                  className="border-b-[3px] border-transparent py-1 font-semibold text-soft hover:text-ink aria-[current=page]:border-ink aria-[current=page]:text-ink"
                >
                  {s.label}
                </Link>
              ) : (
                <span key={s.id} className="border-b-[3px] border-transparent py-1 font-semibold text-soft/50">
                  {s.label}
                </span>
              ),
            )}
          </nav>
          <LanguageSelect />
        </div>
      </header>

      <main className="flex flex-1 flex-col">{children}</main>

      <nav
        aria-label={copy.nav.stepsLabel}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-wall pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid h-16 grid-cols-3">
          {steps.map((s) => {
            const inner = (
              <>
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                  {ICONS[s.id]}
                </svg>
                {s.label}
              </>
            );
            const cls = "flex flex-col items-center justify-center gap-0.5 text-xs font-semibold";
            return s.ready ? (
              <Link
                key={s.id}
                href={s.href}
                aria-current={s.id === current ? "page" : undefined}
                className={`${cls} text-soft aria-[current=page]:text-ink`}
              >
                {inner}
              </Link>
            ) : (
              <span key={s.id} className={`${cls} text-soft/45`}>
                {inner}
              </span>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
