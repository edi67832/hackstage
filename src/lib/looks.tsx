"use client";

// Which character each creator has. Everyone starts with the one from data/looks.ts; creators who made
// their own in the character editor replace it, and every portrait in the app picks that up from here.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { PAPERS, lookOf, type Look } from "@/data/looks";
import { getJson, useSession } from "./session";

type Looks = {
  lookFor: (id: string) => Look;
  /** The backdrop paper a creator stands in front of. */
  paperOf: (id: string) => string;
  /** False until we know whether people have made their own character. */
  ready: boolean;
  /** Shows a just-saved character everywhere without asking the server again. */
  setLook: (id: string, look: Look) => void;
};

const Ctx = createContext<Looks | null>(null);

export function LooksProvider({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const userId = user?.id;
  const [custom, setCustom] = useState<Record<string, Look>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    const load = () =>
      getJson<{ looks: Record<string, Look> }>("/api/looks")
        .then(({ looks }) => live && setCustom(looks))
        // Offline for a moment: people keep the character we last knew.
        .catch(() => undefined)
        .finally(() => live && setReady(true));
    load();
    // Coming back to the tab is when someone else's new character is worth fetching.
    window.addEventListener("focus", load);
    return () => {
      live = false;
      window.removeEventListener("focus", load);
    };
  }, [userId]);

  const setLook = useCallback((id: string, look: Look) => setCustom((all) => ({ ...all, [id]: look })), []);

  const value = useMemo(() => {
    const lookFor = (id: string) => (Object.hasOwn(custom, id) ? custom[id] : lookOf(id));
    return { lookFor, paperOf: (id: string) => PAPERS[lookFor(id).paper], ready, setLook };
  }, [custom, ready, setLook]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLooks(): Looks {
  const looks = useContext(Ctx);
  if (!looks) throw new Error("useLooks must be used inside LooksProvider");
  return looks;
}
