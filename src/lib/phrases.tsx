"use client";

// Puts the language switch to work on text that lives next to the code or comes from data:
// - tr("English")     interface text. Only phrases listed in data/phrases-ro.ts compile, so none can be forgotten.
// - rich("a **b** c") the same, with the **starred** part in bold.
// - say(text)         demo data, built-in drafts and server messages. Anything unknown (what people typed) is left alone.
// - day(text)         dates stored as English text: "Sat, 19 Dec 2026" → "sâm., 19 dec. 2026".
// - plural(3, "vote") a number with its noun.
import { useMemo } from "react";
import { RO, RO_PATTERNS } from "@/data/phrases-ro";
import { INTEREST_LABEL, VIBE_LABEL, type Lang } from "./i18n";
import { useStore } from "./store";
import type { Interest, Vibe } from "./vocab";

export type Phrase = keyof typeof RO;
type Vars = Record<string, string | number>;

const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (whole, key) => (key in vars ? String(vars[key]) : whole)) : text;

export function translate(lang: Lang, phrase: Phrase, vars?: Vars): string {
  return fill(lang === "ro" ? RO[phrase] : phrase, vars);
}

// "Hi {name}, ..." → a pattern that finds the same sentence with the blanks filled in.
const PATTERNS = Object.entries(RO_PATTERNS).map(([en, ro]) => {
  const keys: string[] = [];
  const source = en
    .split(/\{(\w+)\}/)
    .map((part, i) => {
      if (i % 2 === 0) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      keys.push(part);
      return "(.+?)";
    })
    .join("");
  return { regex: new RegExp(`^${source}$`, "s"), keys, ro };
});

/** "music and nightlife" → "muzică și viață de noapte" */
function words(text: string): string {
  return text
    .split(/(, | and )/)
    .map((w) => (w === " and " ? " și " : (INTEREST_LABEL.ro[w as Interest] ?? VIBE_LABEL.ro[w as Vibe] ?? w)))
    .join("");
}

const exact = (text: string) => (Object.hasOwn(RO, text) ? RO[text as Phrase] : text);

export function translateData(lang: Lang, text: string): string {
  if (lang === "en" || !text) return text;
  if (Object.hasOwn(RO, text)) return exact(text);
  for (const { regex, keys, ro } of PATTERNS) {
    const found = regex.exec(text);
    if (found) {
      const part = (key: string, value: string) =>
        key.startsWith("words") ? words(value) : key.startsWith("data") ? exact(value) : value;
      return fill(ro, Object.fromEntries(keys.map((key, i) => [key, part(key, found[i + 1])])));
    }
  }
  return text;
}

const DATE_WORDS: Record<string, string> = {
  Mon: "lun.", Tue: "mar.", Wed: "mie.", Thu: "joi", Fri: "vin.", Sat: "sâm.", Sun: "dum.",
  Jan: "ian.", Feb: "feb.", Mar: "mar.", Apr: "apr.", May: "mai", Jun: "iun.", Jul: "iul.",
  Aug: "aug.", Sep: "sept.", Sept: "sept.", Oct: "oct.", Nov: "nov.", Dec: "dec.",
};

export function translateDate(lang: Lang, date: string): string {
  return lang === "en" ? date : date.replace(/\b[A-Z][a-z]{2,3}\b/g, (w) => DATE_WORDS[w] ?? w);
}

const NOUNS = {
  ticket: { en: ["ticket", "tickets"], ro: ["bilet", "bilete"] },
  vote: { en: ["vote", "votes"], ro: ["vot", "voturi"] },
  verifiedVote: { en: ["verified vote", "verified votes"], ro: ["vot verificat", "voturi verificate"] },
  creatorWanted: { en: ["creator wanted", "creators wanted"], ro: ["creator căutat", "creatori căutați"] },
  creatorPlain: { en: ["creator", "creators"], ro: ["creator", "creatori"] },
} satisfies Record<string, Record<Lang, [string, string]>>;

export type Noun = keyof typeof NOUNS;

export function translateCount(lang: Lang, n: number, noun: Noun): string {
  const [one, many] = NOUNS[noun][lang];
  if (n === 1) return `1 ${one}`;
  // Romanian says "19 bilete" but "20 de bilete".
  const de = lang === "ro" && n > 0 && (n % 100 === 0 || n % 100 >= 20) ? "de " : "";
  return `${n} ${de}${many}`;
}

export function usePhrases() {
  const { lang } = useStore();
  return useMemo(
    () => ({
      lang,
      tr: (phrase: Phrase, vars?: Vars) => translate(lang, phrase, vars),
      rich: (phrase: Phrase, vars?: Vars) =>
        translate(lang, phrase)
          .split("**")
          .map((part, i) => (i % 2 ? <strong key={i}>{fill(part, vars)}</strong> : fill(part, vars))),
      say: (text: string) => translateData(lang, text),
      day: (date: string) => translateDate(lang, date),
      plural: (n: number, noun: Noun) => translateCount(lang, n, noun),
    }),
    [lang],
  );
}
