import { NextRequest, NextResponse } from "next/server";

// When WAITLIST_MODE=true (e.g. on your live site), visitors to "/" see the
// waitlist page instead of the app. Locally it's off, so you keep building as usual.
export function middleware(req: NextRequest) {
  if (process.env.WAITLIST_MODE === "true") {
    return NextResponse.rewrite(new URL("/waitlist", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/",
};
