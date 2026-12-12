"use client";

// Cut-paper portraits, drawn in code from data/looks.ts. No image files needed.
// Every portrait shares one 300 x 380 canvas and is cut off at the bottom edge,
// so it can stand on a card or shoulder to shoulder in a group shot.
import { useId } from "react";
import type { Look } from "@/data/looks";
import { useLooks } from "@/lib/looks";

const INK = "#35102a";
const SHADE = "rgb(70 12 48 / 0.16)";

const FACE = {
  oval: "M98 128C98 84 121 62 150 62S202 84 202 128C202 172 180 210 150 210S98 172 98 128Z",
  square: "M96 126C96 84 119 62 150 62S204 84 204 126C204 160 199 184 184 199C174 209 163 212 150 212S126 209 116 199C101 184 96 160 96 126Z",
  round: "M93 134C93 86 118 64 150 64S207 86 207 134C207 178 182 207 150 207S93 178 93 134Z",
};

// The fabric around the face, with the face cut out.
const SCARF =
  "M150 40C96 40 76 84 80 138C82 184 100 226 150 238C200 226 218 184 220 138C224 84 204 40 150 40ZM150 78C184 78 198 100 198 132C198 170 178 211 150 211S102 170 102 132C102 100 116 78 150 78Z";

const BODY = "M28 380C30 318 52 292 88 278L128 262C138 280 162 280 172 262L212 278C248 292 270 318 272 380Z";

// Hats press the hair down: only what hangs below the brim shows.
const UNDER_HAT = "M0 380V150C40 112 74 98 100 94H200C226 98 260 112 300 150V380Z";
const HATS = ["beanie", "cap", "bucket"] as const;

/** A creator as they look everywhere in the app: their own character if they made one. Decorative: the name is always in text nearby. */
export function Figure({ id, className }: { id: string; className?: string }) {
  const { lookFor } = useLooks();
  return <Character look={lookFor(id)} className={className} />;
}

/** The person only, on a transparent ground, drawn from a look. */
export function Character({ look, className = "" }: { look: Look; className?: string }) {
  const uid = useId();
  const has = (e: NonNullable<Look["extras"]>[number]) => look.extras?.includes(e) ?? false;
  const accent = look.extraColor ?? INK;
  const face = FACE[look.face ?? "oval"];
  const tilt = `rotate(${look.tilt ?? 0} 150 215)`;
  const faceClip = `${uid}f`;
  const bodyClip = `${uid}b`;
  const hatClip = `${uid}h`;
  const hairClip = HATS.some(has) ? `url(#${hatClip})` : undefined;
  const scarf = has("headscarf");
  // Accessories share one colour, so anything worn over a headscarf switches to one that stands out from it.
  const overScarf = !scarf ? accent : accent === INK ? "#ffcf4a" : INK;

  return (
    <svg viewBox="0 0 300 380" preserveAspectRatio="xMidYMax meet" className={className} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={faceClip}>
          <path d={face} />
        </clipPath>
        <clipPath id={bodyClip}>
          <path d={BODY} />
        </clipPath>
        <clipPath id={hatClip}>
          <path d={UNDER_HAT} />
        </clipPath>
      </defs>

      {has("board") && <Board color={accent} />}
      {has("guitar") && <Guitar color={accent} />}
      <g transform={tilt}>
        {scarf ? (
          <path d="M150 42C98 42 78 84 82 138C84 190 74 226 60 262H240C226 226 216 190 218 138C222 84 202 42 150 42Z" fill={accent} />
        ) : (
          <g clipPath={look.hair === "afro" ? undefined : hairClip}>
            <HairBack look={look} />
          </g>
        )}
      </g>

      {/* neck, then clothes */}
      <path d="M124 180H176V262C176 290 124 290 124 262Z" fill={look.skin} />
      <path d="M124 196C138 222 162 222 176 196V226C160 240 140 240 124 226Z" fill={SHADE} />
      <TopWear look={look} clip={bodyClip} />
      {scarf && <ScarfDrape color={accent} />}
      {has("chain") && (
        <path d="M118 270C122 316 178 316 182 270" fill="none" stroke={overScarf} strokeWidth="6" strokeLinecap="round" strokeDasharray="1 9" />
      )}
      {has("towel") && <Towel color={overScarf} />}
      {has("neckphones") && <NeckPhones color={overScarf} />}
      {has("camera") && <Camera color={overScarf} />}

      <g transform={tilt}>
        <ellipse cx="97" cy="140" rx="11" ry="16" fill={look.skin} />
        <ellipse cx="203" cy="140" rx="11" ry="16" fill={look.skin} />
        <ellipse cx="203" cy="140" rx="11" ry="16" fill={SHADE} />
        <path d={face} fill={look.skin} />
        <g clipPath={`url(#${faceClip})`}>
          {has("stubble") && <path d="M90 158C108 172 116 168 128 165C140 160 160 160 172 165C184 168 192 172 210 158V220H90Z" fill={look.hairColor} opacity="0.2" />}
          {has("beard") && <path d="M88 138C102 166 112 168 124 163C138 157 162 157 176 163C188 168 198 166 212 138V222H88Z" fill={look.hairColor} />}
          <path d="M158 50C150 92 166 112 160 142C156 166 168 184 152 222H220V50Z" fill={SHADE} />
          {has("blushed") && (
            <g fill="#ee5d6c" opacity="0.38">
              <circle cx="114" cy="158" r="13" />
              <circle cx="186" cy="158" r="13" />
            </g>
          )}
          {has("freckles") && (
            <g fill="#a4482c" opacity="0.65">
              {[[112, 152], [120, 158], [128, 152], [172, 152], [180, 158], [188, 152], [143, 148], [157, 149]].map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />
              ))}
            </g>
          )}
        </g>

        <Face look={look} shades={has("shades")} />
        {has("moustache") && <path d="M150 168C140 160 124 164 118 176C130 180 144 180 150 174C156 180 170 180 182 176C176 164 160 160 150 168Z" fill={look.hairColor} />}
        {scarf ? (
          <>
            <path d={SCARF} fill={accent} fillRule="evenodd" />
            <path d="M150 40C204 40 224 84 220 138C218 184 200 226 150 238V211C178 211 198 170 198 132C198 100 184 78 150 78Z" fill={SHADE} />
          </>
        ) : (
          <g clipPath={hairClip}>
            <HairFront look={look} clip={faceClip} />
          </g>
        )}

        {has("glasses") && (
          <g fill="rgb(255 255 255 / 0.28)" stroke={accent} strokeWidth="5">
            <circle cx="126" cy="135" r="20" />
            <circle cx="174" cy="135" r="20" />
            <path d="M146 132Q150 128 154 132M106 131L97 128M194 131L203 128" fill="none" strokeLinecap="round" />
          </g>
        )}
        {has("shades") && (
          <g fill={accent}>
            <path d="M102 122H147V134C147 151 137 157 125 157S103 150 102 134Z" />
            <path d="M153 122H198V134C197 150 187 157 175 157S153 151 153 134Z" />
            <path d="M96 121H204V128H96Z" />
            <path d="M112 129L126 129L113 144Z" fill="#fff" opacity="0.3" />
            <path d="M163 129L177 129L164 144Z" fill="#fff" opacity="0.3" />
          </g>
        )}
        {has("hoops") && !scarf && (
          <g fill="none" stroke={accent} strokeWidth="5">
            <circle cx="95" cy="169" r="13" />
            <circle cx="205" cy="169" r="13" />
          </g>
        )}
        {has("drops") && !scarf && (
          <g fill={accent}>
            <circle cx="95" cy="162" r="6" />
            <circle cx="95" cy="177" r="9" />
            <circle cx="205" cy="162" r="6" />
            <circle cx="205" cy="177" r="9" />
          </g>
        )}
        {has("beanie") && (
          <>
            <path d="M92 104C88 54 116 34 150 34S212 54 208 104Z" fill={accent} />
            <path d="M158 34C196 36 212 60 208 104H172C176 78 172 52 158 34Z" fill={SHADE} />
            <rect x="86" y="88" width="128" height="27" rx="12" fill={accent} />
            <path d="M104 92V111M120 92V111M136 92V111M152 92V111M168 92V111M184 92V111M199 92V111" stroke={SHADE} strokeWidth="4" strokeLinecap="round" />
          </>
        )}
        {has("cap") && (
          <>
            <path d="M93 102C88 54 116 36 150 36S212 54 207 102Z" fill={accent} />
            <path d="M160 36C196 40 210 62 207 102H176C180 76 176 54 160 36Z" fill={SHADE} />
            <path d="M150 37C132 48 124 70 122 96" fill="none" stroke={SHADE} strokeWidth="4" strokeLinecap="round" />
            <circle cx="150" cy="36" r="6" fill={accent} />
            <path d="M88 100C96 84 140 80 176 86C212 92 238 104 244 114C246 122 236 122 226 119C186 108 132 106 98 112C88 114 84 108 88 100Z" fill={accent} />
            <path d="M88 100C96 84 140 80 176 86C212 92 238 104 244 114C246 122 236 122 226 119C186 108 132 106 98 112C88 114 84 108 88 100Z" fill={SHADE} />
          </>
        )}
        {has("bucket") && (
          <>
            <path d="M102 90L112 46C116 36 184 36 188 46L198 90Z" fill={accent} />
            <path d="M160 39C178 40 187 42 188 46L198 90H170Z" fill={SHADE} />
            <path d="M102 82H198L222 114C186 100 114 100 78 114Z" fill={accent} />
            <path d="M101 84H199" stroke="#ffcf4a" strokeWidth="6" />
          </>
        )}
        {(has("headphones") || has("headset")) && (
          <>
            <path d="M92 138C78 34 222 34 208 138" fill="none" stroke={overScarf} strokeWidth="13" />
            <rect x="76" y="114" width="28" height="54" rx="13" fill={overScarf} />
            <rect x="196" y="114" width="28" height="54" rx="13" fill={overScarf} />
            <rect x="196" y="114" width="28" height="54" rx="13" fill={SHADE} />
            {has("headset") && (
              <>
                <path d="M90 164C92 194 108 200 126 196" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
                <rect x="118" y="189" width="20" height="13" rx="6" fill={INK} />
              </>
            )}
          </>
        )}
        {has("flower") && (
          <g transform="translate(199 98)">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <ellipse key={a} cx="0" cy="-13" rx="8" ry="12" fill={accent} transform={`rotate(${a})`} />
            ))}
            <circle r="8" fill="#f7b733" />
          </g>
        )}
      </g>
      {has("mic") && <Mic color={accent} />}
    </svg>
  );
}

function Face({ look, shades }: { look: Look; shades: boolean }) {
  const brow = look.hair === "bald" ? look.hairColor : look.hairColor === "#eac173" ? "#a8752e" : look.hairColor;
  const lip = look.lip ?? "#b5443f";
  const bearded = look.extras?.includes("beard");
  return (
    <>
      <g fill="none" stroke={brow} strokeWidth="6" strokeLinecap="round">
        {look.eyes === "side" ? (
          <path d="M112 112Q124 102 138 109M163 113Q176 108 188 115" />
        ) : (
          <path d="M112 114Q124 105 138 112M162 112Q176 105 188 114" />
        )}
      </g>
      {!shades && <EyePair kind={look.eyes} skin={look.skin} />}
      <path d="M151 134C153 146 160 155 156 160C153 163 147 163 143 161" fill="none" stroke={INK} strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {look.mouth === "smile" && <path d="M132 178Q150 194 168 178" fill="none" stroke={lip} strokeWidth="6" strokeLinecap="round" />}
      {look.mouth === "smirk" && <path d="M135 182Q152 189 168 176" fill="none" stroke={lip} strokeWidth="6" strokeLinecap="round" />}
      {look.mouth === "grin" && (
        <>
          <path d="M127 173Q150 181 173 173C171 192 162 200 150 200S129 192 127 173Z" fill="#7b1f34" />
          <path d="M129 174Q150 181 171 174L169 183Q150 189 131 183Z" fill="#fff" />
        </>
      )}
      {look.mouth === "open" && (
        <>
          <path d="M131 175Q150 169 169 175C170 193 162 202 150 202S130 193 131 175Z" fill="#7b1f34" />
          <path d="M134 175Q150 170 166 175L165 180Q150 176 135 180Z" fill="#fff" />
          <path d="M139 195Q150 186 161 195Q156 201 150 201T139 195Z" fill="#f07a86" />
        </>
      )}
      {look.mouth === "closed" &&
        (bearded ? (
          <path d="M136 182Q150 187 164 182" fill="none" stroke="#e08a80" strokeWidth="6" strokeLinecap="round" />
        ) : (
          <>
            <path d="M131 182C139 174 146 174 150 177C154 174 161 174 169 182C162 193 138 193 131 182Z" fill={lip} />
            <path d="M131 182Q150 186 169 182" fill="none" stroke={INK} strokeOpacity="0.5" strokeWidth="2.5" />
          </>
        ))}
    </>
  );
}

function EyePair({ kind, skin }: { kind: Look["eyes"]; skin: string }) {
  if (kind === "happy") {
    return <path d="M115 138Q126 126 137 138M163 138Q174 126 185 138" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />;
  }
  const dx = kind === "side" ? 4 : 0;
  return (
    <>
      {[126, 174].map((x) => (
        <g key={x}>
          <path d={`M${x - 13} 136Q${x} 122 ${x + 13} 136Q${x} 148 ${x - 13} 136Z`} fill="#fff" />
          <circle cx={x + dx} cy="135.5" r="6.5" fill={INK} />
          {kind === "low" && <path d={`M${x - 14} 136Q${x} 120 ${x + 14} 136L${x + 13} 134Q${x} 131 ${x - 13} 134Z`} fill={skin} />}
          <path
            d={kind === "low" ? `M${x - 14} 135Q${x} 130 ${x + 14} 135` : `M${x - 14} 136Q${x} 121 ${x + 14} 136`}
            fill="none"
            stroke={INK}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </g>
      ))}
    </>
  );
}

function HairBack({ look }: { look: Look }) {
  const f = look.hairColor;
  if (look.hair === "afro" && HATS.some((hat) => look.extras?.includes(hat))) {
    // Squeezed out on both sides of the hat.
    return <path d="M96 92C62 84 40 112 56 136C46 162 72 188 104 176H196C228 188 254 162 244 136C260 112 238 84 204 92Z" fill={f} />;
  }
  switch (look.hair) {
    case "long":
      return <path d="M150 42C98 42 78 84 80 140C82 200 70 250 74 300H226C230 250 218 200 220 140C222 84 202 42 150 42Z" fill={f} />;
    case "wavy":
      return <path d="M150 40C100 38 76 76 80 116C62 134 66 160 76 172C58 190 62 220 76 230C66 252 74 280 96 284H204C226 280 234 252 224 230C238 220 242 190 224 172C234 160 238 134 220 116C224 76 200 38 150 40Z" fill={f} />;
    case "bob":
      return <path d="M150 44C98 44 80 86 80 134V204C80 214 92 218 104 214H196C208 218 220 214 220 204V134C220 86 202 44 150 44Z" fill={f} />;
    case "shag":
      return <path d="M150 42C100 42 80 82 84 128C74 160 78 190 64 218C84 222 96 216 104 206H196C204 216 216 222 236 218C222 190 226 160 216 128C220 82 200 42 150 42Z" fill={f} />;
    case "mullet":
      return <path d="M98 110C90 160 92 200 72 238C96 242 112 232 120 218H180C188 232 204 242 228 238C208 200 210 160 202 110Z" fill={f} />;
    case "afro":
      return <path d="M150 12C112 4 78 24 72 56C46 70 42 106 58 126C52 152 70 176 98 174H202C230 176 248 152 242 126C258 106 254 70 228 56C222 24 188 4 150 12Z" fill={f} />;
    case "bun":
      return (
        <>
          <circle cx="150" cy="36" r="31" fill={f} />
          <path d="M96 138C88 78 112 50 150 50S212 78 204 138Z" fill={f} />
        </>
      );
    case "pony":
      return <path d="M170 46C214 18 258 52 252 112C248 160 268 190 244 232C228 222 214 190 216 150C218 110 206 82 180 74Z" fill={f} />;
    case "braids":
      return (
        <g fill={f}>
          <path d="M94 138C84 78 110 46 150 46S216 78 206 138Z" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <ellipse cx={84 - i} cy={176 + i * 25} rx={17 - i * 1.4} ry="17" />
              <ellipse cx={216 + i} cy={176 + i * 25} rx={17 - i * 1.4} ry="17" />
            </g>
          ))}
          <rect x="70" y="290" width="20" height="9" rx="4" fill="#e2432f" />
          <rect x="210" y="290" width="20" height="9" rx="4" fill="#e2432f" />
        </g>
      );
    case "curls":
      return <path d="M92 130C76 100 88 60 118 50C140 34 176 38 190 54C214 66 222 102 208 130Z" fill={f} />;
    default:
      return null;
  }
}

function HairFront({ look, clip }: { look: Look; clip: string }) {
  const f = look.hairColor;
  const covered = look.extras?.some((e) => (HATS as readonly string[]).includes(e));
  switch (look.hair) {
    case "crop":
      return <path d={covered ? "M95 128C92 106 96 96 104 92H196C204 96 208 106 205 128C200 118 198 110 194 104H106C102 110 100 118 95 128Z" : "M95 128C86 76 108 44 152 44C194 44 214 76 205 128C201 116 198 106 192 98C172 104 128 104 110 94C102 104 99 116 95 128Z"} fill={f} />;
    case "quiff":
      return <path d="M95 128C90 106 92 88 100 78C88 48 120 26 160 30C198 30 218 58 204 84C209 98 208 114 205 128C201 114 198 104 190 94C164 98 134 92 118 84C104 94 100 112 95 128Z" fill={f} />;
    case "curls":
      return (
        <g fill={f}>
          {[[100, 98, 17], [112, 76, 20], [134, 64, 21], [158, 62, 21], [181, 72, 20], [199, 94, 17], [128, 86, 15], [150, 84, 16], [172, 88, 14]].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} />
          ))}
        </g>
      );
    case "afro":
      return <path d="M96 126C90 84 116 64 150 70C184 64 210 84 204 126C198 108 190 98 178 94C160 90 140 90 122 94C110 98 102 108 96 126Z" fill={f} />;
    case "buzz":
      return (
        <g clipPath={`url(#${clip})`}>
          <path d="M80 128V50H220V128C204 122 202 104 192 94C172 88 128 88 108 94C98 104 96 122 80 128Z" fill={f} opacity="0.86" />
        </g>
      );
    case "long":
      return <path d="M150 56C112 54 92 82 94 150C80 120 84 44 150 42C216 44 220 120 206 150C208 82 188 54 150 56ZM150 52C146 84 118 104 92 116C92 78 112 52 150 52ZM150 52C154 84 182 104 208 116C208 78 188 52 150 52Z" fill={f} />;
    case "wavy":
      return <path d="M132 50C122 84 112 104 90 128C80 80 104 40 150 40C204 40 222 84 210 130C204 98 176 92 132 50Z" fill={f} />;
    case "bob":
      return <path d="M88 142C80 78 106 44 150 44S220 78 212 142C206 130 204 118 202 108C170 114 130 114 98 108C96 118 94 130 88 142Z" fill={f} />;
    case "shag":
      return <path d="M88 146C78 78 106 42 150 42S222 78 212 146C206 136 202 122 198 106L186 116L178 98L164 114L152 96L138 114L126 98L114 116L102 106C98 122 94 136 88 146Z" fill={f} />;
    case "bun":
      return <path d="M94 130C86 76 112 50 150 50S214 76 206 130C200 100 184 84 150 80C116 84 100 100 94 130Z" fill={f} />;
    case "pony":
      return <path d="M94 130C86 74 112 46 154 46C198 46 214 78 206 130C202 106 192 88 170 76C140 92 112 96 94 130Z" fill={f} />;
    case "braids":
      return <path d="M92 138C82 78 110 46 150 46S218 78 208 138C204 108 184 92 150 58C116 92 96 108 92 138Z" fill={f} />;
    case "mullet":
      return <path d="M96 134C92 112 94 98 104 92H196C206 98 208 112 204 134L190 108L176 122L164 108L148 122L134 108L120 122L110 108Z" fill={f} />;
    case "bald":
      return <path d="M116 80Q130 68 146 68" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="6" strokeLinecap="round" />;
  }
}

function TopWear({ look, clip }: { look: Look; clip: string }) {
  const { top, topColor: c, topAccent: a, skin } = look;
  const shade = <path d="M190 250C176 300 196 340 182 380H290V250Z" fill={SHADE} />;

  if (top === "tank" || top === "dungarees") {
    return (
      <>
        <path d={BODY} fill={top === "tank" ? skin : a} />
        <g clipPath={`url(#${clip})`}>
          {top === "tank" ? (
            <path d="M92 250H112C114 306 186 306 188 250H208C206 306 222 326 232 380H68C78 326 94 306 92 250Z" fill={c} />
          ) : (
            <>
              {[286, 306, 326, 346, 366].map((y) => (
                <path key={y} d={`M20 ${y}H280`} stroke="#f28bb0" strokeWidth="7" />
              ))}
              <path d="M84 250H106L112 318H188L194 250H216L210 380H90Z" fill={c} />
              <path d="M128 336H172V364C172 372 128 372 128 364Z" fill={SHADE} />
              <circle cx="109" cy="320" r="7" fill="#ffcf4a" />
              <circle cx="191" cy="320" r="7" fill="#ffcf4a" />
            </>
          )}
          {shade}
        </g>
      </>
    );
  }

  return (
    <>
      <path d={BODY} fill={c} />
      <g clipPath={`url(#${clip})`}>
        {top === "stripes" && [290, 314, 338, 362].map((y) => <path key={y} d={`M10 ${y + 6}Q150 ${y - 12} 290 ${y + 6}`} fill="none" stroke={a} strokeWidth="11" />)}
        {top === "tee" && <path d="M112 268C118 304 182 304 188 268" fill="none" stroke={a} strokeWidth="7" />}
        {top === "varsity" && (
          <>
            <path d="M20 250H82C92 300 84 340 88 380H20ZM280 250H218C208 300 216 340 212 380H280Z" fill={a} />
            <path d="M150 290V380" stroke={a} strokeWidth="5" />
            {[322, 350].map((y) => (
              <circle key={y} cx="161" cy={y} r="4.5" fill={a} />
            ))}
            <path d="M104 318L112 304L120 318L136 320L124 331L127 346L112 338L97 346L100 331L88 320Z" transform="translate(28 72) scale(0.78)" fill={a} />
          </>
        )}
        {top === "floral" &&
          [[66, 306, 0], [106, 340, 20], [58, 360, 40], [196, 336, 10], [238, 304, 30], [242, 358, 0], [128, 376, 15], [176, 374, 45], [88, 284, 30], [214, 280, 12]].map(([x, y, r]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
              {[0, 72, 144, 216, 288].map((d) => (
                <ellipse key={d} cy="-8" rx="5" ry="7" fill={a} transform={`rotate(${d})`} />
              ))}
              <circle r="4" fill="#ffcf4a" />
            </g>
          ))}
        {top === "sequins" &&
          [276, 292, 308, 324, 340, 356, 372].map((y, row) => (
            <g key={y} fill={a}>
              {Array.from({ length: 17 }, (_, i) => (
                <circle key={i} cx={20 + i * 17 + (row % 2) * 8} cy={y} r={(i * 5 + row * 3) % 4 === 0 ? 5.5 : 3} opacity={(i * 7 + row) % 3 === 0 ? 1 : 0.5} />
              ))}
            </g>
          ))}
        {shade}
      </g>
      {top === "sequins" && <path d="M112 250C104 306 196 306 188 250L176 236H124Z" fill={skin} />}
      {top === "varsity" && (
        <>
          <path d="M122 250L150 304L178 250V236H122Z" fill={skin} />
          <path d="M120 246L106 262L146 318L152 304ZM180 246L194 262L154 318L148 304Z" fill={a} />
          <path d="M113 254L149 311M187 254L151 311" fill="none" stroke={c} strokeWidth="4" />
        </>
      )}
      {(top === "tee" || top === "stripes") && <path d="M120 262C126 292 174 292 180 262L176 240H124Z" fill={skin} />}
      {top === "roll" && (
        <>
          <path d="M116 226C132 236 168 236 184 226L188 274C170 290 130 290 112 274Z" fill={c} />
          <path d="M113 254C132 266 168 266 187 254" fill="none" stroke={a} strokeWidth="5" />
        </>
      )}
      {top === "hoodie" && (
        <>
          <path d="M104 244C84 256 78 280 92 290C112 304 136 306 150 318C164 306 188 304 208 290C222 280 216 256 196 244C194 274 170 290 150 294C130 290 106 274 104 244Z" fill={c} />
          <path d="M104 244C84 256 78 280 92 290C112 304 136 306 150 318C164 306 188 304 208 290C222 280 216 256 196 244C194 274 170 290 150 294C130 290 106 274 104 244Z" fill={SHADE} />
          <path d="M132 308V350M168 308V342" stroke={a} strokeWidth="6" strokeLinecap="round" />
        </>
      )}
      {(top === "collar" || top === "floral") && (
        <>
          <path d="M124 252L150 312L176 252Z" fill={skin} />
          <path d="M122 244L98 268L122 306L150 308ZM178 244L202 268L178 306L150 308Z" fill={c} />
          <path d="M122 244L98 268L122 306L150 308ZM178 244L202 268L178 306L150 308Z" fill={top === "floral" ? SHADE : a} opacity="0.55" />
          <path d="M150 310V380" stroke={SHADE} strokeWidth="5" />
        </>
      )}
      {top === "blazer" && (
        <>
          <path d="M122 254L150 372L178 254Z" fill={a} />
          <path d="M122 244L128 256C136 278 164 278 172 256L178 244V234H122Z" fill={skin} />
          <path d="M122 246L92 268L84 306L104 312L150 380L136 310ZM178 246L208 268L216 306L196 312L150 380L164 310Z" fill={c} />
          <path d="M122 246L92 268L84 306L104 312L150 380L136 310ZM178 246L208 268L216 306L196 312L150 380L164 310Z" fill={SHADE} />
        </>
      )}
    </>
  );
}

function ScarfDrape({ color }: { color: string }) {
  return (
    <>
      <path d="M92 206C70 246 72 292 112 312C150 330 206 318 222 284C230 258 222 230 206 206Z" fill={color} />
      <path d="M100 222C112 262 158 282 212 262" fill="none" stroke={SHADE} strokeWidth="7" strokeLinecap="round" />
    </>
  );
}

// Worn on the back: the neck and headstock rise over one shoulder.
function Guitar({ color }: { color: string }) {
  return (
    <g transform="rotate(12 232 250) translate(-4 0)">
      <rect x="226" y="106" width="20" height="260" rx="4" fill="#6d3a24" />
      {[140, 162, 184, 206, 228].map((y) => (
        <path key={y} d={`M226 ${y}H246`} stroke="#eac173" strokeWidth="3" />
      ))}
      <path d="M220 62C228 56 244 56 252 62L248 110H224Z" fill={color} />
      <path d="M216 72H222M215 87H223M250 72H256M249 87H257" stroke="#cfc4d2" strokeWidth="7" strokeLinecap="round" />
      <path d="M232 64V366M240 64V366" stroke="#fffaf4" strokeOpacity="0.7" strokeWidth="1.8" />
    </g>
  );
}

function NeckPhones({ color }: { color: string }) {
  return (
    <>
      <path d="M104 262C88 226 102 212 112 210M196 262C212 226 198 212 188 210" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" />
      <rect x="84" y="250" width="40" height="54" rx="17" fill={color} transform="rotate(-18 104 277)" />
      <rect x="176" y="250" width="40" height="54" rx="17" fill={color} transform="rotate(18 196 277)" />
      <circle cx="104" cy="277" r="10" fill="#ffcf4a" />
      <circle cx="196" cy="277" r="10" fill="#ffcf4a" />
    </>
  );
}

function Camera({ color }: { color: string }) {
  return (
    <>
      <path d="M104 270L112 330M196 270L188 330" stroke="#e2432f" strokeWidth="8" />
      <rect x="94" y="322" width="112" height="70" rx="9" fill={color} />
      <path d="M128 322L136 310H164L172 322Z" fill={color} />
      <circle cx="150" cy="356" r="25" fill="#fffaf4" />
      <circle cx="150" cy="356" r="18" fill={INK} />
      <circle cx="144" cy="350" r="5" fill="#97ccee" />
      <rect x="184" y="330" width="14" height="8" rx="3" fill="#ffcf4a" />
    </>
  );
}

function Mic({ color }: { color: string }) {
  return (
    <>
      <path d="M222 380L206 250" stroke={color} strokeWidth="9" />
      <g transform="rotate(-28 200 230)">
        <rect x="188" y="226" width="24" height="46" rx="8" fill={color} />
        <rect x="182" y="184" width="36" height="46" rx="18" fill="#cfc4d2" />
        <path d="M183 206H217M200 185V229" stroke={color} strokeWidth="3.5" />
      </g>
    </>
  );
}

function Board({ color }: { color: string }) {
  return (
    <g transform="rotate(17 244 230)">
      <rect x="212" y="84" width="56" height="300" rx="28" fill={color} />
      <path d="M212 150H268M212 168H268" stroke="#ffcf4a" strokeWidth="9" />
      <circle cx="240" cy="122" r="7" fill={INK} />
    </g>
  );
}

function Towel({ color }: { color: string }) {
  return (
    <>
      <path d="M112 232C86 250 78 280 84 372H124C118 320 118 284 130 262ZM188 232C214 250 222 280 216 372H176C182 320 182 284 170 262Z" fill={color} />
      <path d="M83 346H123M177 346H217" stroke="#2f55d4" strokeWidth="7" />
    </>
  );
}
