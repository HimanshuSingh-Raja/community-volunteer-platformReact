import crypto from "crypto";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts = null;
let cachedCertsExpiry = 0;

const DEFAULT_PROJECT_ID = "reactvolunteer-60c39";

function getSessionSecret() {
  return (
    process.env.SESSION_SECRET ||
    `${process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyACNjqketTNaRu7xRrZs5WD3Lt08-L9_DA"}::${
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID
    }::session_hmac_v1`
  );
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return Buffer.from(padded, "base64");
}

function base64UrlEncode(buf) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function getGooglePublicCerts() {
  const now = Date.now();
  if (cachedCerts && now < cachedCertsExpiry) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Failed to fetch Google public keys for token verification.");
  }

  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  cachedCerts = await res.json();
  cachedCertsExpiry = now + maxAgeSeconds * 1000;
  return cachedCerts;
}

/**
 * Cryptographically verifies a Firebase Auth ID Token (RS256) against Google's official public certificates.
 */
export async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== "string") {
    throw new Error("Missing Firebase ID token.");
  }

  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed JWT token.");
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(base64UrlDecode(headerB64).toString("utf8"));
  const payload = JSON.parse(base64UrlDecode(payloadB64).toString("utf8"));

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported JWT algorithm or missing key ID.");
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  if (!projectId) {
    throw new Error("Firebase Project ID is not configured on the server.");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error("Firebase ID token has expired.");
  }
  if (!payload.iat || payload.iat > nowSec + 300) {
    throw new Error("Firebase ID token issued-at timestamp is invalid.");
  }
  if (payload.aud !== projectId) {
    throw new Error("Firebase ID token audience mismatch.");
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error("Firebase ID token issuer mismatch.");
  }
  if (!payload.sub || typeof payload.sub !== "string") {
    throw new Error("Firebase ID token subject is missing.");
  }

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error("Signing certificate not found for Firebase token.");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signature = base64UrlDecode(sigB64);
  const valid = verifier.verify(certPem, signature);
  if (!valid) {
    throw new Error("Invalid Firebase ID token signature.");
  }

  return payload;
}

/**
 * Parses a Firestore REST API document fields object into plain JS values.
 */
export function parseFirestoreRestFields(fields = {}) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = parseFirestoreRestValue(v);
  }
  return out;
}

function parseFirestoreRestValue(val) {
  if (!val || typeof val !== "object") return null;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("nullValue" in val) return null;
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map(parseFirestoreRestValue);
  }
  if ("mapValue" in val) {
    return parseFirestoreRestFields(val.mapValue.fields || {});
  }
  return null;
}

/**
 * Reads a user's authoritative role and status from Cloud Firestore REST API using their verified ID token.
 */
export async function fetchUserDocFromFirestore(uid, idToken) {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  if (!projectId) return null;

  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${encodeURIComponent(
    uid
  )}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: "no-store",
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Firestore REST error (${res.status})`);
  }

  const docJson = await res.json();
  return parseFirestoreRestFields(docJson.fields || {});
}

/**
 * Creates an HMAC-SHA256 signed session cookie value for Edge Middleware verification.
 */
export function signSessionPayload(payload) {
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = base64UrlEncode(
    crypto.createHmac("sha256", getSessionSecret()).update(body).digest()
  );
  return `${body}.${sig}`;
}
