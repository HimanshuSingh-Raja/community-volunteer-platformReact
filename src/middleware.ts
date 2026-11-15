import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    const roleCookie = request.cookies.get("cvp_session_role")?.value;

    // 1. Unauthenticated access to any protected dashboard
    if (!roleCookie) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // 2. Strict Admin boundary
    if (pathname.startsWith("/dashboard/admin") && roleCookie !== "admin") {
      // Non-admins are redirected back to their authorized dashboard
      const target = roleCookie === "ngo" ? "/dashboard/ngo" : "/dashboard/volunteer";
      const redirectUrl = new URL(target, request.url);
      redirectUrl.searchParams.set("error", "unauthorized_admin_access");
      return NextResponse.redirect(redirectUrl);
    }

    // 3. Strict NGO boundary
    if (pathname.startsWith("/dashboard/ngo") && roleCookie !== "ngo" && roleCookie !== "admin") {
      const redirectUrl = new URL("/dashboard/volunteer", request.url);
      redirectUrl.searchParams.set("error", "ngo_portal_restricted");
      return NextResponse.redirect(redirectUrl);
    }

    // 4. Volunteer boundary (only volunteers and inspecting admins)
    if (
      pathname.startsWith("/dashboard/volunteer") &&
      roleCookie !== "volunteer" &&
      roleCookie !== "admin"
    ) {
      const redirectUrl = new URL("/dashboard/ngo", request.url);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
