"use client";

// Home CTA buttons: purely Artist / Creator & Business (no Client account).
import Link from "next/link";
import { useSession } from "@/lib/session";
import { button } from "./ui";

export function HomeActions() {
  const { user } = useSession();

  const [href, label] = !user
    ? ["/login", "Get verified / Log in"]
    : user.role === "business"
      ? ["/studio/brief", "Publish announcement"]
      : ["/inbox", "Public campaigns & Offers"];

  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <Link href="/artists" className={button.ink}>
        Explore artists &amp; scouts
      </Link>
      <Link href={href} className={button.primary}>
        {label}
      </Link>
    </div>
  );
}
