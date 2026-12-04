import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "cvp_session_token";

function base64UrlToUint8Array(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getSessionSecret() {
  return (
    process.env.SESSION_SECRET ||
    `${process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyACNjqketTNaRu7xRrZs5WD3Lt08-L9_DA"}::${
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "reactvolunteer-60c39"
    }::session_hmac_v1`
  );
}

async function verifySignedSessionCookie(token) {
  if (!token || !token.includes(".")) return null;
  try {
    const [bodyB64, sigB64] = token.split(".");
    if (!bodyB64 || !sigB64) return null;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(getSessionSecret()),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlToUint8Array(sigB64),
      encoder.encode(bodyB64)
    );

    if (!valid) return null;

    const jsonStr = new TextDecoder().decode(base64UrlToUint8Array(bodyB64));
    const payload = JSON.parse(jsonStr);

    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = await verifySignedSessionCookie(sessionCookie);

    // 1. Unauthenticated or tampered session access to any protected dashboard
    if (!session || !session.role) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const role = session.role;

    // 2. Strict Admin boundary
    if (pathname.startsWith("/dashboard/admin") && role !== "admin") {
      const target = role === "ngo" ? "/dashboard/ngo" : "/dashboard/volunteer";
      const redirectUrl = new URL(target, request.url);
      redirectUrl.searchParams.set("error", "unauthorized_admin_access");
      return NextResponse.redirect(redirectUrl);
    }

    // 3. Strict NGO boundary
    if (pathname.startsWith("/dashboard/ngo") && role !== "ngo" && role !== "admin") {
      const redirectUrl = new URL("/dashboard/volunteer", request.url);
      redirectUrl.searchParams.set("error", "ngo_portal_restricted");
      return NextResponse.redirect(redirectUrl);
    }

    // 4. Volunteer boundary (only volunteers and inspecting admins)
    if (
      pathname.startsWith("/dashboard/volunteer") &&
      role !== "volunteer" &&
      role !== "admin"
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
