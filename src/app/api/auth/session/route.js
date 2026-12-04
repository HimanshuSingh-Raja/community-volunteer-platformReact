import { NextResponse } from "next/server";
import {
  verifyFirebaseIdToken,
  fetchUserDocFromFirestore,
  signSessionPayload,
} from "@/lib/serverAuth";

const SESSION_COOKIE_NAME = "cvp_session_token";
const ROLE_COOKIE_NAME = "cvp_session_role";

export async function POST(request) {
  try {
    const body = await request.json();
    const idToken = body?.idToken;

    if (!idToken) {
      return NextResponse.json(
        { success: false, error: "Authentication token is required." },
        { status: 400 }
      );
    }

    // 1. Cryptographically verify Firebase ID Token against Google's public certificates
    const decoded = await verifyFirebaseIdToken(idToken);
    const uid = decoded.sub;

    // 2. Fetch authoritative user document from Cloud Firestore (do not trust client-supplied role)
    const userDoc = await fetchUserDocFromFirestore(uid, idToken);
    if (!userDoc) {
      return NextResponse.json(
        { success: false, error: "User profile not found in Firestore." },
        { status: 404 }
      );
    }

    if (userDoc.status === "suspended" || userDoc.isActive === false) {
      const suspendedRes = NextResponse.json(
        { success: false, error: "Account has been suspended by an administrator." },
        { status: 403 }
      );
      suspendedRes.cookies.delete(SESSION_COOKIE_NAME);
      suspendedRes.cookies.delete(ROLE_COOKIE_NAME);
      return suspendedRes;
    }

    const role = ["admin", "ngo", "volunteer"].includes(userDoc.role)
      ? userDoc.role
      : "volunteer";

    const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 5; // 5 days
    const signedToken = signSessionPayload({
      uid,
      role,
      ngoId: userDoc.ngoId || null,
      exp,
    });

    const response = NextResponse.json({
      success: true,
      uid,
      role,
      ngoId: userDoc.ngoId || null,
    });

    const isProd = process.env.NODE_ENV === "production";
    response.cookies.set(SESSION_COOKIE_NAME, signedToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 24 * 5,
    });

    // Clear legacy unsigned cookie if any
    response.cookies.delete(ROLE_COOKIE_NAME);

    return response;
  } catch (err) {
    console.error("Session verification failed:", err?.message);
    return NextResponse.json(
      { success: false, error: err?.message || "Unauthorized session." },
      { status: 401 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.cookies.delete(ROLE_COOKIE_NAME);
  return response;
}
