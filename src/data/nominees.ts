// Base local emerging opener nominees for fan-voted concert venues.
// Live artists who submit a pitch via Artist Studio (/studio) are merged on top of these automatically.
import type { OpenerNominee } from "@/lib/types";

export const BASE_OPENER_NOMINEES: Record<string, Omit<OpenerNominee, "votes">[]> = {
  "bedroom-to-stage-buc": [
    {
      id: "nom-tarcatu",
      eventId: "bedroom-to-stage-buc",
      name: "Tarcătu & The Echoes",
      handle: "@tarcatu.live",
      specialization: "4-piece indie-alt band",
      city: "Bucharest",
    },
    {
      id: "nom-ioana-lumen",
      eventId: "bedroom-to-stage-buc",
      name: "Ioana Lumen",
      handle: "@ioanalumen",
      specialization: "Acoustic guitar & dream pop",
      city: "Bucharest",
    },
    {
      id: "nom-podul-grant",
      eventId: "bedroom-to-stage-buc",
      name: "Podul Grant",
      handle: "@podulgrantband",
      specialization: "Romanian bedroom indie trio",
      city: "Bucharest",
    },
  ],
  "cluj-sound-wave": [
    {
      id: "nom-somes-wave",
      eventId: "cluj-sound-wave",
      name: "Someș Wave",
      handle: "@someswave",
      specialization: "Nu-disco & live brass",
      city: "Cluj-Napoca",
    },
    {
      id: "nom-nora-pulse",
      eventId: "cluj-sound-wave",
      name: "Nora Pulse",
      handle: "@norapulse",
      specialization: "Electro-pop vocals & pads",
      city: "Cluj-Napoca",
    },
    {
      id: "nom-fsega-groove",
      eventId: "cluj-sound-wave",
      name: "Mănăștur Groove",
      handle: "@manasturgroove",
      specialization: "Funk-pop 4-piece",
      city: "Cluj-Napoca",
    },
  ],
};
