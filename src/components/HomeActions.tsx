"use client";

// The two buttons on the home page. The second one leads into your side of the app.
import Link from "next/link";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { button } from "./ui";

export function HomeActions() {
  const { user } = useSession();
  const { verifiedProfile } = useStore();
  const [href, label] =
    user?.role === "business"
      ? ["/studio/brief", "Write a brief"]
      : user?.role === "creator" && verifiedProfile
        ? ["/studio", "Open your Studio"]
        : ["/verify", "Get verified as an artist"];
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <Link href="/artists" className={button.ink}>
        Explore artists &amp; ratings
      </Link>
      <Link href={href} className={button.primary}>
        {label}
      </Link>
    </div>
  );
}
