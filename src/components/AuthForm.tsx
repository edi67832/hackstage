"use client";

// Log in and sign up share one screen: the studio backdrop with the cast, and the form in front.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PAPERS } from "@/data/looks";
import { homeFor, useSession } from "@/lib/session";
import { DEV_PROFILE, post, useStore } from "@/lib/store";
import type { Role, SessionUser } from "@/lib/types";
import { GroupShot } from "./GroupShot";
import { button, textLink, wrap } from "./ui";

const CAST = ["daria-popescu", "robert-ilie", "ilinca-dobre", "david-radu", "bianca-neagu"];
const input =
  "mt-1.5 block w-full rounded-md border-[1.5px] border-ink/25 bg-wall px-3.5 py-3 text-base hover:border-ink focus:border-ink focus:outline-none";

const ROLES: { id: Role; title: string; text: string }[] = [
  {
    id: "creator",
    title: "Artist / Creator",
    text: "Get verified, collaborate with other artists through scouts, and reply to public business campaigns.",
  },
  {
    id: "business",
    title: "Business",
    text: "Publish public promotion campaigns, discover fitting artists, and message them directly.",
  },
];

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const { setUser, refresh } = useSession();
  const store = useStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  const wanted = params.get("next");
  // Only paths inside the app: browsers read both "//" and "/\\" as another site.
  const next = wanted && /^\/(?![/\\])/.test(wanted) ? wanted : null;
  const keepNext = next ? `?next=${encodeURIComponent(next)}` : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (signup && !role) {
      setError("Choose an Artist / Creator or a Business account.");
      return;
    }
    setBusy(true);
    try {
      const { user } = await post<{ user: SessionUser }>(`/api/auth/${mode}`, { username, password, role });
      store.clearAccount({ keepTickets: true });
      if (user.isDeveloper) {
        store.completeVerification(DEV_PROFILE);
      } else if (user.role === "creator") {
        store.completeVerification({
          id: user.creatorId ?? user.id,
          name: user.username,
          handle: `@${user.username}`,
          specialization: "Verified Artist / Creator",
          setup: "Solo",
          city: "Bucharest",
          spotifyUrl: `https://open.spotify.com/artist/${user.username}`,
          spotifyListeners: 4500,
          localBuzz: "Verified CreatorMatch artist account",
          demoTitle: "Live Session",
          vibe: ["authentic", "energetic"],
          interests: ["music", "pop", "festivals"],
          fee: 400,
          bio: `Verified artist account (@${user.username}).`,
          verifiedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        });
      }
      setUser(user);
      await refresh();
      const isPublicNext = next === "/" || Boolean(next?.startsWith("/#")) || Boolean(next?.startsWith("/artists"));
      const ready = isPublicNext || user.isDeveloper || user.role === "business" || user.role === "creator";
      router.replace(next && ready ? next : homeFor(user));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <div style={{ ["--paper" as string]: PAPERS.blush }} className="relative flex min-h-dvh flex-col overflow-hidden bg-blush">
      <div className="roll" />
      <div className={`${wrap} relative z-10 grid flex-1 items-start gap-8 pt-8 pb-10 md:pt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-14`}>
        <div>
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="font-display text-[1.7rem] leading-none font-extrabold tracking-[-0.04em]">
              creatormatch
            </Link>
            <Link href="/" className={`${textLink} text-sm`}>
              ← Browse events
            </Link>
          </div>
          <h1 className="display mt-8 text-[clamp(3.6rem,8vw,7.6rem)]">
            {signup ? "Join the casting" : "Welcome back to the studio"}
          </h1>
          <p className="mt-6 max-w-[42ch] leading-relaxed md:text-lg">
            Brands find creators by fit, not by followers. Creators get offers that suit them, and a real say in the answer.
          </p>
        </div>

        <form onSubmit={submit} className="rounded-xl bg-wall p-5 md:p-7" noValidate>
          <p className="inline-flex rounded-full bg-key px-3 py-1 text-xs font-bold tracking-wide text-ink">
            Get verified
          </p>
          <h2 className="display mt-3 text-[2rem] md:text-4xl">{signup ? "Create your account" : "Log in"}</h2>

          {signup && (
            <fieldset className="mt-5">
              <legend className="font-semibold">Who are you?</legend>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {ROLES.map((r) => (
                  <label
                    key={r.id}
                    className="flex cursor-pointer flex-col rounded-md border-[1.5px] border-ink/25 p-3.5 hover:border-ink has-checked:border-ink has-checked:bg-key/25 has-checked:outline-2 has-checked:outline-ink"
                  >
                    <input type="radio" name="role" value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="sr-only" />
                    <span className="font-bold">{r.title}</span>
                    <span className="mt-1 text-sm leading-snug text-soft">{r.text}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <label className="mt-5 block font-semibold" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={input}
            aria-describedby={signup ? "username-help" : undefined}
          />
          {signup && (
            <p id="username-help" className="mt-1.5 text-sm text-soft">
              Letters, numbers, dots, dashes or underscores.
            </p>
          )}

          <label className="mt-4 block font-semibold" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
            aria-describedby={signup ? "password-help" : undefined}
          />
          {signup && (
            <p id="password-help" className="mt-1.5 text-sm text-soft">
              At least 6 characters.
            </p>
          )}

          {error && (
            <p role="alert" className="mt-4 font-semibold text-alert">
              {error}
            </p>
          )}

          <button className={`${button.primary} mt-6 w-full`} disabled={busy}>
            {busy ? (signup ? "Creating your account…" : "Logging in…") : signup ? "Create account" : "Log in"}
          </button>

          <p className="mt-5 text-center text-sm">
            {signup ? "Already have an account? " : "New here? "}
            <Link href={`${signup ? "/login" : "/signup"}${keepNext}`} className={textLink}>
              {signup ? "Log in" : "Create an account"}
            </Link>
          </p>
        </form>
      </div>
      <GroupShot ids={CAST} className="mx-auto w-full max-w-[900px] px-5" />
    </div>
  );
}
