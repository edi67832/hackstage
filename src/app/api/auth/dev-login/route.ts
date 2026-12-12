// POST → { user }  Signs in as the developer without a password. Only exists on a dev server that uses the
// local database (no Supabase keys), so it can never open an account on the real one.
import { getUser, startDeveloperSession } from "@/lib/server/auth";
import { usesLocalDatabase } from "@/lib/server/supabase";

export async function POST() {
  if (!usesLocalDatabase()) return Response.json({ error: "Not found." }, { status: 404 });
  if (!(await startDeveloperSession())) {
    return Response.json({ error: "Could not start developer session." }, { status: 500 });
  }
  return Response.json({ user: await getUser() });
}
