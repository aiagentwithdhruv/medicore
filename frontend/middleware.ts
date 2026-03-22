import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Public routes that don't require auth
const PUBLIC_ROUTES = ["/login", "/signup"];

// Route to role mapping
const ROLE_ROUTES: Record<string, string[]> = {
  patient: ["/symptoms", "/reports", "/history", "/appointments"],
  nurse: ["/nurse"],
  doctor: ["/doctor"],
  lab: ["/lab"],
  admin: ["/admin"],
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Allow static files and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Check for auth token in cookies (SSR-safe approach)
  // The actual role-based redirect happens client-side via useAuth hook
  // Middleware just ensures protected routes aren't accessible without the cookie hint
  const hasSession = request.cookies.has("medicore_session");

  if (!hasSession && pathname !== "/") {
    // Redirect to login but preserve the intended destination
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|public).*)",
  ],
};
