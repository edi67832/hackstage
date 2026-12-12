// Creator accounts only.
// PUT { look } → { look }  Saves the creator's own character. Doesn't touch the rest of their profile.
import { LookSchema } from "@/lib/look-schema";
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export async function PUT(request: Request) {
  const { user, error } = await requireUser("creator");
  if (error) return error;
  const body = await request.json().catch(() => null);
  const parsed = LookSchema.safeParse(body?.look);
  if (!parsed.success) return Response.json({ error: "We couldn't save your character." }, { status: 400 });
  const saved = user.creatorId ? await repo.saveLook(user.creatorId, parsed.data) : false;
  if (!saved) return Response.json({ error: "No profile for this account." }, { status: 404 });
  return Response.json({ look: parsed.data });
}
