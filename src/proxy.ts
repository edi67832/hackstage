// Every screen needs an account: visitors without a session cookie go to the login page before any app screen loads,
// and "/" takes signed-in users to their dashboard.
// This is only a quick check on the cookie: every API route checks the session itself.
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const next = request.nextUrl.pathname;
  // /events is public so fans and HackStage judges scanning the Live Stage QR can buy demo tickets & vote without logging in.
  if (next === "/events") return NextResponse.next();
  if (request.cookies.has("cm_session")) {
    // Developer starts on /dev; signed-in artists and businesses start on their dashboard.
    const devMode = request.cookies.get("cm_dev_mode")?.value;
    const home = devMode === "developer" ? "/dev" : "/dashboard";
    return next === "/" ? NextResponse.redirect(new URL(home, request.url)) : NextResponse.next();
  }
  const url = new URL("/login", request.url);
  // The home page has nothing of its own to come back to.
  if (next !== "/") url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the login screens, the API, the phone preview and static files.
  matcher: ["/((?!api|login|signup|preview|_next|favicon.ico|creators/).*)"],
};
