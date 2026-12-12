"use client";

import { LANGUAGES, t } from "@/lib/i18n";
import { useStore } from "@/lib/store";

export function LanguageSelect({ className = "" }: { className?: string }) {
  const { lang, setLang } = useStore();
  const copy = t(lang);

  return (
    <div
      role="group"
      aria-label={copy.nav.languageLabel}
      className={`inline-flex shrink-0 items-center rounded-full bg-floor p-1 ${className}`}
    >
      {LANGUAGES.map((item) => (
        <button
          key={item.code}
          type="button"
          aria-pressed={lang === item.code}
          aria-label={item.label}
          title={item.label}
          onClick={() => setLang(item.code)}
          className="min-h-8 min-w-8 rounded-full px-2 sm:min-w-10 sm:px-3 text-xs font-bold tracking-wide text-soft transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-white"
        >
          {item.short}
        </button>
      ))}
    </div>
  );
}
