// POST { action: "approve" | "reject" } → Developer manual decision on an artist verification request.
// Approving creates the actual Artist account in the database so they can log in.
import { getUser } from "@/lib/server/auth";
import * as repo from "@/lib/server/repo";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user?.isDeveloper) {
    return Response.json({ error: "Developer access required." }, { status: 403 });
  }
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const action = body?.action === "approve" || body?.action === "reject" ? body.action : null;
  if (!action) {
    return Response.json({ error: "Action must be 'approve' or 'reject'." }, { status: 400 });
  }
  const result = await repo.reviewVerificationRequest(id, action);
  if (result.error) {
    return Response.json({ error: result.error }, { status: 409 });
  }
  return Response.json({ request: result.request });
}
