"use client";

// The dressing room: a creator puts their own character together. It replaces their portrait everywhere
// (casting, offers, campaigns). Every choice is shown on their own character, so there's nothing to imagine.
import { useEffect, useId, useRef, useState } from "react";
import {
  CHEEKS, EYES, FACES, HAIRS, MOUTHS, PAPERS, SLOTS, SWATCHES, TILTS, TOPS, surprise, wear,
  type Extra, type Look, type Paper, type Slot,
} from "@/data/looks";
import { useLooks } from "@/lib/looks";
import { usePhrases, type Phrase } from "@/lib/phrases";
import { Character } from "./Portrait";
import { CheckIcon, button } from "./ui";

const TABS = [["face", "Face"], ["hair", "Hair"], ["clothes", "Clothes"], ["extras", "Accessories"]] as const satisfies readonly (readonly [string, Phrase])[];
type TabId = (typeof TABS)[number][0];

// What screen readers and tooltips call each part.
const NAMES = {
  crop: "Short crop", quiff: "Quiff", curls: "Curls", afro: "Afro", long: "Long and straight", wavy: "Long and wavy", bob: "Bob", bun: "Top bun",
  pony: "Ponytail", braids: "Braids", shag: "Shag", mullet: "Mullet", buzz: "Buzz cut", bald: "Bald",
  tee: "T-shirt", stripes: "Striped top", roll: "Roll neck", hoodie: "Hoodie", collar: "Shirt", blazer: "Blazer", tank: "Tank top",
  dungarees: "Dungarees", varsity: "Varsity jacket", floral: "Flower shirt", sequins: "Sequin top",
  stubble: "Stubble", moustache: "Moustache", beard: "Beard", beanie: "Beanie", cap: "Cap", bucket: "Bucket hat", headscarf: "Headscarf", flower: "Flower",
  glasses: "Glasses", shades: "Sunglasses", hoops: "Hoop earrings", drops: "Drop earrings", headphones: "Headphones", headset: "Headset",
  chain: "Chain", neckphones: "Headphones around the neck", camera: "Camera", towel: "Towel", mic: "Microphone", guitar: "Guitar", board: "Skateboard",
  freckles: "Freckles", blushed: "Blush",
} as const satisfies Record<(typeof HAIRS)[number] | (typeof TOPS)[number] | Extra, Phrase>;

const FACE_NAMES = { oval: "Oval", square: "Square", round: "Round" } as const satisfies Record<(typeof FACES)[number], Phrase>;
const EYE_NAMES = { open: "Wide open", happy: "Happy", side: "Looking sideways", low: "Relaxed" } as const satisfies Record<(typeof EYES)[number], Phrase>;
const MOUTH_NAMES = { smile: "Smile", grin: "Big grin", closed: "Lips closed", smirk: "Smirk", open: "Mid-sentence" } as const satisfies Record<(typeof MOUTHS)[number], Phrase>;
const TILT_NAMES = { [-6]: "Far left", [-3]: "A little left", 0: "Straight", 3: "A little right", 6: "Far right" } as const satisfies Record<(typeof TILTS)[number], Phrase>;
const PAPER_NAMES = { blush: "Glacier blue", marigold: "Champagne", coral: "Ice", sky: "Light blue", lilac: "Mist" } as const satisfies Record<Paper, Phrase>;

const COLOUR_NAMES: Record<string, Phrase> = {
  "#2a1b2b": "Black", "#4a2a22": "Dark brown", "#7c3f26": "Chestnut", "#c2552b": "Copper", "#eac173": "Blond", "#d8d0da": "Silver",
  "#d1352f": "Red", "#ee6fa5": "Pink", "#6a45bd": "Purple", "#2f7fd4": "Blue",
  "#b5443f": "Natural", "#e2432f": "Red", "#a81f3c": "Dark red", "#d9637c": "Pink", "#8a4a3c": "Brown", "#35102a": "Plum",
  "#fffaf4": "White", "#ffcf4a": "Yellow", "#f28bb0": "Pink", "#2f55d4": "Blue", "#86a9d8": "Light blue", "#1f5c4d": "Dark green", "#6d3a24": "Brown",
};

const WORN: { slot: Slot; legend: Phrase }[] = [
  { slot: "head", legend: "On your head" },
  { slot: "eyewear", legend: "Eyewear" },
  { slot: "ears", legend: "On your ears" },
  { slot: "neck", legend: "Around your neck" },
  { slot: "carry", legend: "What you bring" },
];
// These sit on the shoulders or behind them, so their previews show the whole person.
const WHOLE_PERSON: Slot[] = ["neck", "carry"];

export function CharacterEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const { tr, say } = usePhrases();
  const { lookFor, setLook } = useLooks();
  // What they walked in wearing. Its colours stay on offer even when they aren't in the standard set.
  const [first] = useState(() => lookFor(id));
  const [look, setDraft] = useState(first);
  const [past, setPast] = useState<Look[]>([]);
  const [oldPaper, setOldPaper] = useState(first.paper);
  const [tab, setTab] = useState<TabId>("face");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const tabsId = useId();
  const tabs = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  /** Each tab starts at its top, even when the last one was scrolled down. */
  function openTab(next: TabId) {
    setTab(next);
    const bar = tabs.current;
    if (!bar) return;
    // While stuck, the bar can't tell where it belongs on the page, so measure the line above it.
    const stuckAt = parseFloat(getComputedStyle(bar).top) || 0;
    const start = bar.previousElementSibling!.getBoundingClientRect().bottom + window.scrollY - stuckAt;
    if (window.scrollY > start) window.scrollTo(0, start);
  }

  function show(next: Look) {
    setOldPaper(look.paper);
    setDraft(next);
    setError("");
  }
  function change(next: Look) {
    setPast((p) => [...p.slice(-49), look]);
    show(next);
  }
  function stepBack() {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    show(last);
  }
  const set = (patch: Partial<Look>) => change({ ...look, ...patch });

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/creator/look", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ look }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "We couldn't save your character.");
      setLook(id, json.look);
      onClose();
    } catch (err) {
      setError(err instanceof Error && !(err instanceof TypeError) ? err.message : "We couldn't save your character.");
      setSaving(false);
    }
  }

  function onTabKey(e: React.KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = TABS[(TABS.findIndex(([t]) => t === tab) + step + TABS.length) % TABS.length][0];
    openTab(next);
    document.getElementById(`${tabsId}-${next}`)?.focus();
  }

  const extras = look.extras ?? [];
  const wornIn = (slot: Slot) => extras.find((e) => (SLOTS[slot] as readonly Extra[]).includes(e)) ?? null;
  const bareHead = wear(look, "head", null);
  const bareEyes = wear(look, "eyewear", null);
  const scarf = extras.includes("headscarf");
  const hasAccessory = WORN.some(({ slot }) => wornIn(slot));

  const colours = (list: readonly string[], own?: string) =>
    [...new Set(own ? [...list, own] : list)].map((value) => ({ value, name: tr(COLOUR_NAMES[value] ?? "Your own colour") }));

  const slotTiles = (slot: Slot, legend: Phrase) => (
    <Tiles
      key={slot}
      legend={tr(legend)}
      whole={WHOLE_PERSON.includes(slot)}
      value={wornIn(slot) ?? "none"}
      options={[
        { value: "none" as const, name: tr("None"), look: wear(look, slot, null) },
        ...(SLOTS[slot] as readonly Extra[]).map((item) => ({ value: item, name: tr(NAMES[item]), look: wear(look, slot, item) })),
      ]}
      onPick={(item) => change(wear(look, slot, item === "none" ? null : item))}
    />
  );

  return (
    <div className="flex-1 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="sticky top-0 z-20 h-[38dvh] overflow-hidden lg:h-dvh" style={{ background: PAPERS[oldPaper] }}>
        <div key={look.paper} className="roll-down absolute inset-0" style={{ background: PAPERS[look.paper] }} />
        <Character look={look} className="absolute inset-x-0 bottom-0 h-[94%] w-full lg:h-[88%]" />
        <fieldset className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-wall py-1 lg:right-5">
          <legend className="sr-only">{tr("Backdrop")}</legend>
          <Swatches
            className="flex-col"
            value={look.paper}
            options={(Object.keys(PAPERS) as Paper[]).map((p) => ({ value: p, name: tr(PAPER_NAMES[p]), colour: PAPERS[p] }))}
            onPick={(paper) => set({ paper })}
          />
        </fieldset>
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex flex-1 flex-col px-5 md:px-10 lg:px-14 lg:pt-12">
          <h1 className="display text-[clamp(2.35rem,5.4vw,5rem)] max-lg:sr-only">{tr("Your character")}</h1>
          <p className="mt-4 max-w-[46ch] text-lg max-lg:sr-only leading-relaxed text-soft">{tr("This is how brands see you in casting, offers and campaigns.")}</p>

          <div ref={tabs} role="tablist" aria-label={tr("Parts of your character")} onKeyDown={onTabKey} className="sticky top-[38dvh] z-10 -mx-5 flex overflow-x-auto border-b-[1.5px] border-ink bg-wall px-5 [scrollbar-width:none] md:-mx-10 md:px-10 lg:top-0 lg:mx-0 lg:mt-6 lg:px-0">
            {TABS.map(([t, label]) => (
              <button
                key={t}
                id={`${tabsId}-${t}`}
                type="button"
                role="tab"
                aria-selected={tab === t}
                aria-controls={`${tabsId}-panel`}
                tabIndex={tab === t ? 0 : -1}
                onClick={() => openTab(t)}
                className="min-h-12 shrink-0 border-b-4 border-transparent px-3 font-semibold text-soft first:pl-0 hover:text-ink focus-visible:outline-offset-[-3px] aria-selected:border-ink aria-selected:text-ink md:px-5"
              >
                {tr(label)}
              </button>
            ))}
          </div>

          <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${tab}`} className="flex-1 space-y-8 py-7">
            {tab === "face" && (
              <>
                <ColourField
                  legend={tr("Skin")}
                  value={look.skin}
                  options={colours(SWATCHES.skin, first.skin).map((c, i) => ({ ...c, name: tr("Skin tone {n}", { n: i + 1 }) }))}
                  onPick={(skin) => set({ skin })}
                />
                <Tiles legend={tr("Face shape")} value={look.face ?? "oval"} options={FACES.map((face) => ({ value: face, name: tr(FACE_NAMES[face]), look: { ...look, face } }))} onPick={(face) => set({ face })} />
                <Tiles legend={tr("Eyes")} value={look.eyes} options={EYES.map((eyes) => ({ value: eyes, name: tr(EYE_NAMES[eyes]), look: { ...bareEyes, eyes } }))} onPick={(eyes) => set({ eyes })} />
                <Tiles legend={tr("Mouth")} value={look.mouth} options={MOUTHS.map((mouth) => ({ value: mouth, name: tr(MOUTH_NAMES[mouth]), look: { ...look, mouth } }))} onPick={(mouth) => set({ mouth })} />
                <ColourField legend={tr("Lip colour")} value={look.lip ?? SWATCHES.lip[0]} options={colours(SWATCHES.lip, first.lip)} onPick={(lip) => set({ lip })} />
                {slotTiles("facialHair", "Facial hair")}
                <fieldset>
                  <legend className="font-semibold">{tr("Cheeks")}</legend>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {CHEEKS.map((c) => (
                      <label key={c} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] border-ink/30 px-4 text-[0.95rem] font-semibold transition-colors hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-ink">
                        <input type="checkbox" className="sr-only" checked={extras.includes(c)} onChange={() => set({ extras: extras.includes(c) ? extras.filter((e) => e !== c) : [...extras, c] })} />
                        {tr(NAMES[c])}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Tiles legend={tr("Head tilt")} value={nearestTilt(look.tilt)} options={TILTS.map((tilt) => ({ value: tilt, name: tr(TILT_NAMES[tilt]), look: { ...look, tilt } }))} onPick={(tilt) => set({ tilt })} />
              </>
            )}

            {tab === "hair" && (
              <>
                {scarf && <p className="max-w-[52ch] bg-floor px-4 py-3">{tr("Your headscarf covers your hair. You can still choose what's underneath.")}</p>}
                <ColourField legend={tr("Hair colour")} value={look.hairColor} options={colours(SWATCHES.hair, first.hairColor)} onPick={(hairColor) => set({ hairColor })} />
                <Tiles legend={tr("Hairstyle")} value={look.hair} options={HAIRS.map((hair) => ({ value: hair, name: tr(NAMES[hair]), look: { ...bareHead, hair } }))} onPick={(hair) => set({ hair })} whole />
              </>
            )}

            {tab === "clothes" && (
              <>
                <ColourField legend={tr("Main colour")} value={look.topColor} options={colours(SWATCHES.cloth, first.topColor)} onPick={(topColor) => set({ topColor })} />
                {look.top !== "tank" && (
                  <ColourField legend={tr("Second colour")} value={look.topAccent} options={colours(SWATCHES.cloth, first.topAccent)} onPick={(topAccent) => set({ topAccent })} />
                )}
                <Tiles legend={tr("Outfit")} value={look.top} options={TOPS.map((top) => ({ value: top, name: tr(NAMES[top]), look: { ...look, top } }))} onPick={(top) => set({ top })} whole />
              </>
            )}

            {tab === "extras" && (
              <>
                {hasAccessory && (
                  <ColourField legend={tr("Accessory colour")} value={look.extraColor ?? "#35102a"} options={colours(SWATCHES.cloth, first.extraColor)} onPick={(extraColor) => set({ extraColor })} />
                )}
                {WORN.map(({ slot, legend }) => slotTiles(slot, legend))}
              </>
            )}
          </div>
        </div>

        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t-[1.5px] border-ink bg-wall px-5 py-3 md:bottom-0 md:px-10 lg:px-14">
          {error && (
            <p role="alert" className="mb-2 font-semibold text-alert">
              {say(error)}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <button type="button" className={`${button.primary} max-md:order-last max-md:w-full`} disabled={saving} onClick={save}>
              {saving ? tr("Saving…") : tr("Save character")}
            </button>
            <button type="button" className={`${button.quiet} max-md:flex-1 max-md:!px-2`} onClick={() => change(surprise(look))}>
              {tr("Surprise me")}
            </button>
            <button type="button" className={`${button.quiet} max-md:flex-1 max-md:!px-2`} disabled={past.length === 0} onClick={stepBack}>
              {tr("Step back")}
            </button>
            <button type="button" className="min-h-11 px-3 font-semibold underline decoration-ink/35 decoration-2 underline-offset-4 hover:decoration-ink md:ml-auto" onClick={onClose}>
              {tr("Cancel")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Starting characters can tilt by in-between amounts; this finds the closest choice. */
function nearestTilt(tilt = 0) {
  return TILTS.reduce((best, t) => (Math.abs(t - tilt) < Math.abs(best - tilt) ? t : best));
}

/** A row of choices, each drawn on the creator's own character. */
function Tiles<T extends string | number>({
  legend,
  options,
  value,
  onPick,
  whole = false,
}: {
  legend: string;
  options: readonly { value: T; name: string; look: Look }[];
  value: T;
  onPick: (value: T) => void;
  /** Shows head and shoulders down to the waist instead of just the face. */
  whole?: boolean;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]">
        {options.map((o) => (
          <label
            key={o.value}
            title={o.name}
            className={`relative cursor-pointer outline-ink hover:outline-2 has-checked:outline-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${whole ? "aspect-[4/5]" : "aspect-square"}`}
            style={{ background: PAPERS[o.look.paper] }}
          >
            <input type="radio" name={name} className="sr-only" checked={o.value === value} onChange={() => onPick(o.value)} />
            <span className="absolute inset-0 overflow-hidden">
              <Character look={o.look} className={whole ? "absolute inset-x-0 bottom-0 h-[97%] w-full" : "absolute -top-[6%] left-1/2 w-[150%] max-w-none -translate-x-1/2"} />
            </span>
            {o.value === value && (
              <span className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-key ring-2 ring-wall" aria-hidden="true">
                <CheckIcon className="size-3.5" />
              </span>
            )}
            <span className="sr-only">{o.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ColourField({ legend, ...rest }: { legend: string; options: { value: string; name: string }[]; value: string; onPick: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <Swatches className="mt-2 flex-wrap" {...rest} />
    </fieldset>
  );
}

function Swatches<T extends string>({
  options,
  value,
  onPick,
  className = "",
}: {
  options: readonly { value: T; name: string; colour?: string }[];
  value: T;
  onPick: (value: T) => void;
  className?: string;
}) {
  const name = useId();
  return (
    <div className={`flex ${className}`}>
      {options.map((o) => (
        <label key={o.value} title={o.name} className="group flex size-11 cursor-pointer items-center justify-center rounded-full has-focus-visible:outline-3 has-focus-visible:outline-ink">
          <input type="radio" name={name} className="sr-only" checked={o.value === value} onChange={() => onPick(o.value)} />
          <span
            className="size-8 rounded-full border-[1.5px] border-ink/35 transition-transform group-hover:border-ink group-has-checked:border-ink group-has-checked:ring-3 group-has-checked:ring-ink group-has-checked:ring-offset-2 group-has-checked:ring-offset-wall"
            style={{ background: o.colour ?? o.value }}
          />
          <span className="sr-only">{o.name}</span>
        </label>
      ))}
    </div>
  );
}
