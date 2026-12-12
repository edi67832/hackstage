// The home page for visitors. src/proxy.ts sends signed-in users to their dashboard instead.
import { Landing } from "@/components/Landing";

export default function Home() {
  return <Landing />;
}
