// Signed-in accounts only.
// GET → { looks }  The characters creators made themselves, by creator id. Anyone missing has their starting one.
import { requireUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  return Response.json({ looks: await repo.listLooks(user.creatorId) });
}
