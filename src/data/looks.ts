// How each demo creator is drawn. Pure data, so a future iPhone app can reuse it.
// Swap any value to restyle a portrait; the drawing code lives in components/Portrait.tsx.

/** Alpine editorial backdrop papers harmonized with Glacier Blue, Deep Navy & Champagne Gold. */
export const PAPERS = {
  blush: "#6fb5ea",
  marigold: "#efe5ce",
  coral: "#d7e8f7",
  sky: "#b5daf6",
  lilac: "#c5d9ef",
} as const;
export type Paper = keyof typeof PAPERS;

/** Every part the drawing code knows. The character editor offers all of them, in this order. */
export const HAIRS = ["crop", "quiff", "curls", "afro", "long", "wavy", "bob", "bun", "pony", "braids", "shag", "mullet", "buzz", "bald"] as const;
export const TOPS = ["tee", "stripes", "roll", "hoodie", "collar", "blazer", "tank", "dungarees", "varsity", "floral", "sequins"] as const;
export const MOUTHS = ["smile", "grin", "closed", "smirk", "open"] as const;
export const EYES = ["open", "happy", "side", "low"] as const;
export const FACES = ["oval", "square", "round"] as const;
export const TILTS = [-6, -3, 0, 3, 6] as const;

/** Things worn or held, one per place, so a beanie never lands on top of a bucket hat. */
export const SLOTS = {
  facialHair: ["stubble", "moustache", "beard"],
  head: ["beanie", "cap", "bucket", "headscarf", "flower"],
  eyewear: ["glasses", "shades"],
  ears: ["hoops", "drops", "headphones", "headset"],
  neck: ["chain", "neckphones", "camera", "towel"],
  carry: ["mic", "guitar", "board"],
} as const;
export type Slot = keyof typeof SLOTS;
/** These two can be mixed with anything. */
export const CHEEKS = ["freckles", "blushed"] as const;

export type Hair = (typeof HAIRS)[number];
export type Top = (typeof TOPS)[number];
export type Mouth = (typeof MOUTHS)[number];
export type Eyes = (typeof EYES)[number];
export type Extra = (typeof SLOTS)[Slot][number] | (typeof CHEEKS)[number];
export const EXTRAS: readonly Extra[] = [...Object.values(SLOTS).flat(), ...CHEEKS];

export type Look = {
  paper: Paper;
  skin: string;
  hair: Hair;
  hairColor: string;
  top: Top;
  topColor: string;
  topAccent: string;
  mouth: Mouth;
  eyes: Eyes;
  lip?: string;
  face?: (typeof FACES)[number];
  /** Head tilt in degrees. */
  tilt?: number;
  extras?: Extra[];
  extraColor?: string;
};

const FAIR = "#f6cfb5";
const PEACH = "#edb793";
const TAN = "#d59a70";
const OLIVE = "#c58a5e";
const BROWN = "#9c6240";

const BLACK = "#2a1b2b";
const DARK = "#4a2a22";
const CHESTNUT = "#7c3f26";
const COPPER = "#c2552b";
const BLOND = "#eac173";

const PLUM = "#35102a";
const WHITE = "#fffaf4";
const COBALT = "#2f55d4";
const TOMATO = "#e2432f";
const PINE = "#1f5c4d";
const SUN = "#ffcf4a";
const PINK = "#f28bb0";

/** Colours the character editor offers. */
export const SWATCHES = {
  skin: ["#fbe3d3", FAIR, PEACH, TAN, OLIVE, BROWN, "#7a4830", "#57321f"],
  hair: [BLACK, DARK, CHESTNUT, COPPER, BLOND, "#d8d0da", "#d1352f", "#ee6fa5", "#6a45bd", "#2f7fd4"],
  lip: ["#b5443f", TOMATO, "#a81f3c", "#d9637c", "#8a4a3c", PLUM],
  cloth: [WHITE, SUN, TOMATO, PINK, COBALT, "#86a9d8", PINE, "#6d3a24", PLUM],
} as const;

/**
 * The look a creator starts with, before they change it in the character editor (see lib/looks.tsx). The 20 demo creators have hand-made looks below;
 * creators who sign up get one put together from their id, so it never changes.
 */
export function lookOf(id: string): Look {
  if (LOOKS[id]) return LOOKS[id];
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const pick = <T,>(list: readonly T[]) => {
    h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0;
    return list[h % list.length];
  };
  const tops: Top[] = ["tee", "stripes", "roll", "hoodie", "collar", "blazer", "tank", "dungarees"];
  return {
    paper: pick(Object.keys(PAPERS) as Paper[]),
    skin: pick([FAIR, PEACH, TAN, OLIVE, BROWN]),
    hair: pick<Hair>(["crop", "quiff", "curls", "afro", "long", "wavy", "bob", "bun", "pony", "braids", "buzz", "mullet", "shag"]),
    hairColor: pick([BLACK, DARK, CHESTNUT, COPPER, BLOND]),
    top: pick(tops),
    topColor: pick([PLUM, COBALT, TOMATO, PINE, SUN, PINK]),
    topAccent: WHITE,
    mouth: pick<Mouth>(["smile", "grin", "closed", "smirk", "open"]),
    eyes: pick<Eyes>(["open", "happy", "side", "low"]),
    face: pick(["oval", "square", "round"] as const),
    tilt: pick([-5, -3, 0, 3, 5]),
    extras: [pick<Extra>(["glasses", "hoops", "blushed", "freckles", "stubble", "drops", "headphones"])],
    extraColor: pick([PLUM, SUN, TOMATO, COBALT]),
  };
}

/** The same character wearing something else in one place, or nothing there. */
export function wear(look: Look, slot: Slot, item: Extra | null): Look {
  const others = (look.extras ?? []).filter((e) => !(SLOTS[slot] as readonly Extra[]).includes(e));
  return { ...look, extras: item ? [...others, item] : others };
}

/** A whole new character. Keeps the skin tone, which is about the person and not the outfit. */
export function surprise(from: Look): Look {
  const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
  const topColor = any(SWATCHES.cloth);
  let look: Look = {
    paper: any(Object.keys(PAPERS) as Paper[]),
    skin: from.skin,
    hair: any(HAIRS),
    hairColor: any(SWATCHES.hair),
    top: any(TOPS),
    topColor,
    topAccent: any(SWATCHES.cloth.filter((c) => c !== topColor)),
    mouth: any(MOUTHS),
    eyes: any(EYES),
    lip: from.lip,
    face: from.face,
    tilt: any(TILTS),
    extras: (from.extras ?? []).filter((e) => e === "freckles" || (SLOTS.facialHair as readonly Extra[]).includes(e)),
    extraColor: any(SWATCHES.cloth.filter((c) => c !== topColor)),
  };
  // Two things at most, or the character disappears under them. Headscarves are left for people to choose.
  for (const slot of (["head", "eyewear", "ears", "neck", "carry"] as Slot[]).sort(() => Math.random() - 0.5).slice(0, 2)) {
    look = wear(look, slot, any((SLOTS[slot] as readonly Extra[]).filter((e) => e !== "headscarf")));
  }
  return look;
}

export const LOOKS: Record<string, Look> = {
  "david-radu": { paper: "marigold", skin: TAN, hair: "curls", hairColor: BLACK, top: "tee", topColor: COBALT, topAccent: WHITE, mouth: "smirk", eyes: "low", face: "square", tilt: -4, extras: ["stubble", "neckphones"], extraColor: PLUM },
  "alexia-stan": { paper: "sky", skin: PEACH, hair: "wavy", hairColor: BLOND, top: "tank", topColor: TOMATO, topAccent: WHITE, mouth: "grin", eyes: "happy", tilt: 5, extras: ["hoops", "blushed"], extraColor: SUN },
  "bianca-neagu": { paper: "lilac", skin: FAIR, hair: "shag", hairColor: COPPER, top: "stripes", topColor: WHITE, topAccent: PINE, mouth: "open", eyes: "happy", tilt: -6, extras: ["freckles", "mic"], extraColor: PLUM },
  "vlad-munteanu": { paper: "coral", skin: OLIVE, hair: "buzz", hairColor: BLACK, top: "hoodie", topColor: WHITE, topAccent: "#d9cfd6", mouth: "closed", eyes: "low", face: "square", tilt: 3, extras: ["beard", "chain"], extraColor: SUN },
  "ilinca-dobre": { paper: "blush", skin: BROWN, hair: "bun", hairColor: BLACK, top: "tank", topColor: COBALT, topAccent: WHITE, mouth: "grin", eyes: "open", tilt: 6, extras: ["hoops"], extraColor: SUN },
  "tudor-marin": { paper: "sky", skin: PEACH, hair: "crop", hairColor: CHESTNUT, top: "collar", topColor: SUN, topAccent: TOMATO, mouth: "grin", eyes: "open", tilt: -3, extras: ["bucket", "stubble"], extraColor: PINE },
  "teodora-lazar": { paper: "coral", skin: FAIR, hair: "bob", hairColor: BLACK, top: "roll", topColor: PLUM, topAccent: "#5a2348", mouth: "closed", eyes: "side", lip: TOMATO, tilt: 0, extras: ["drops"], extraColor: WHITE },
  "rares-costache": { paper: "lilac", skin: PEACH, hair: "mullet", hairColor: BLOND, top: "tee", topColor: PLUM, topAccent: SUN, mouth: "smirk", eyes: "side", tilt: 5, extras: ["beanie", "board"], extraColor: TOMATO },
  "lucas-florea": { paper: "blush", skin: BROWN, hair: "afro", hairColor: BLACK, top: "roll", topColor: PINE, topAccent: "#2d7765", mouth: "closed", eyes: "happy", tilt: -4, extras: ["headphones"], extraColor: WHITE },
  "daria-popescu": { paper: "marigold", skin: PEACH, hair: "braids", hairColor: CHESTNUT, top: "dungarees", topColor: COBALT, topAccent: WHITE, mouth: "grin", eyes: "side", face: "round", tilt: -5, extras: ["glasses", "blushed"], extraColor: PLUM },
  "maria-ene": { paper: "coral", skin: TAN, hair: "long", hairColor: BLACK, top: "blazer", topColor: PINK, topAccent: WHITE, mouth: "closed", eyes: "low", lip: "#a81f3c", tilt: 4, extras: ["drops"], extraColor: SUN },
  "ana-gheorghe": { paper: "sky", skin: FAIR, hair: "bob", hairColor: COPPER, top: "tee", topColor: PLUM, topAccent: WHITE, mouth: "smile", eyes: "open", tilt: -4, extras: ["freckles", "camera"], extraColor: "#4a4356" },
  "mihai-lungu": { paper: "lilac", skin: PEACH, hair: "quiff", hairColor: DARK, top: "collar", topColor: TOMATO, topAccent: WHITE, mouth: "open", eyes: "side", face: "round", tilt: 8, extras: ["moustache"] },
  "irina-matei": { paper: "marigold", skin: TAN, hair: "wavy", hairColor: DARK, top: "collar", topColor: PINE, topAccent: WHITE, mouth: "smile", eyes: "happy", tilt: -5, extras: ["flower"], extraColor: WHITE },
  "andrei-toma": { paper: "sky", skin: TAN, hair: "crop", hairColor: BLACK, top: "tank", topColor: TOMATO, topAccent: WHITE, mouth: "grin", eyes: "open", face: "square", tilt: 0, extras: ["stubble", "towel"], extraColor: WHITE },
  "sara-pavel": { paper: "blush", skin: OLIVE, hair: "pony", hairColor: BLACK, top: "roll", topColor: TOMATO, topAccent: "#b92c1d", mouth: "closed", eyes: "low", lip: "#a81f3c", tilt: 4, extras: ["hoops", "blushed"], extraColor: SUN },
  "elena-croitoru": { paper: "marigold", skin: FAIR, hair: "bun", hairColor: CHESTNUT, top: "dungarees", topColor: TOMATO, topAccent: WHITE, mouth: "smile", eyes: "open", face: "round", tilt: -4, extras: ["blushed", "drops"], extraColor: COBALT },
  "cosmin-barbu": { paper: "lilac", skin: FAIR, hair: "bald", hairColor: CHESTNUT, top: "collar", topColor: "#86a9d8", topAccent: WHITE, mouth: "closed", eyes: "open", tilt: 2, extras: ["beard", "glasses"], extraColor: PLUM },
  "paul-nistor": { paper: "coral", skin: PEACH, hair: "quiff", hairColor: BLACK, top: "blazer", topColor: "#6d3a24", topAccent: WHITE, mouth: "smirk", eyes: "open", face: "square", tilt: -3, extras: ["shades"], extraColor: PLUM },
  "robert-ilie": { paper: "sky", skin: FAIR, hair: "shag", hairColor: "#5a3aa8", top: "hoodie", topColor: PLUM, topAccent: "#5a2348", mouth: "open", eyes: "open", face: "round", tilt: -5, extras: ["headset"], extraColor: TOMATO },
};
