// Sends visitors without a session cookie to the login page before any app screen loads.
// This is only a quick check on the cookie: every API route checks the session itself.
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (request.cookies.has("cm_session")) return NextResponse.next();
  const url = new URL("/login", request.url);
  const next = request.nextUrl.pathname;
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the login screens, the API, the phone preview and static files.
  matcher: ["/((?!api|login|signup|preview|_next|favicon.ico|creators/).*)"],
};
