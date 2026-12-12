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
      className={`inline-flex shrink-0 items-center rounded-lg ring-[1.5px] ring-ink/25 p-0.5 ${className}`}
    >
      {LANGUAGES.map((item) => (
        <button
          key={item.code}
          type="button"
          aria-pressed={lang === item.code}
          aria-label={item.label}
          title={item.label}
          onClick={() => setLang(item.code)}
          className="min-h-10 min-w-9 rounded-md px-2 text-sm font-bold text-soft transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:text-white"
        >
          {item.short}
        </button>
      ))}
    </div>
  );
}
