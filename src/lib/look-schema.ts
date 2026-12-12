// Checks a character before it's saved or shown. The values end up inside a drawing, so only known parts
// and plain hex colours get through.
import { z } from "zod";
import { EXTRAS, EYES, FACES, HAIRS, MOUTHS, PAPERS, TOPS, type Look, type Paper } from "@/data/looks";

const colour = z.string().regex(/^#[0-9a-f]{6}$/i);

export const LookSchema: z.ZodType<Look> = z.object({
  paper: z.enum(Object.keys(PAPERS) as [Paper, ...Paper[]]),
  skin: colour,
  hair: z.enum(HAIRS),
  hairColor: colour,
  top: z.enum(TOPS),
  topColor: colour,
  topAccent: colour,
  mouth: z.enum(MOUTHS),
  eyes: z.enum(EYES),
  lip: colour.optional(),
  face: z.enum(FACES).optional(),
  tilt: z.number().min(-8).max(8).optional(),
  extras: z.array(z.enum(EXTRAS)).max(EXTRAS.length).optional(),
  extraColor: colour.optional(),
});
