// POST { mode: "developer" | "creator" | "business" | "client" }
// Only available to the developer account (regele / stn) for switching views.
import { getUser, setDevMode } from "@/lib/server/auth";
import type { DevView } from "@/lib/types";

const ALLOWED = new Set<DevView>(["developer", "creator", "business"]);

export async function POST(request: Request) {
  const user = await getUser();
  if (!user?.isDeveloper) {
    return Response.json({ error: "Developer access required." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const mode = body?.mode as DevView | undefined;
  if (!mode || !ALLOWED.has(mode)) {
    return Response.json({ error: "Invalid mode." }, { status: 400 });
  }
  await setDevMode(mode);
  return Response.json({ user: await getUser() });
}
