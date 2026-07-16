import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export interface SessionPayload {
  sub: string;
  accessToken: string;
  iat: number;
  exp: number;
}

const SESSION_COOKIE_NAME = "session";
const SESSION_EXPIRY_SECONDS = 60 * 60 * 24; // 24 hours

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error(
      "SESSION_SECRET environment variable is not set. Please set it to a random string of at least 32 characters."
    );
  }
  return new TextEncoder().encode(secret);
}

/**
 * Creates a session by signing a JWT containing the user identifier and
 * the backend access token, then storing it in an HTTP-only cookie.
 */
export async function createSession(
  username: string,
  accessToken: string
): Promise<void> {
  const secretKey = getSecretKey();
  const now = Math.floor(Date.now() / 1000);

  const jwt = await new SignJWT({ sub: username, accessToken })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_EXPIRY_SECONDS)
    .sign(secretKey);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_EXPIRY_SECONDS,
  });
}

/**
 * Reads and verifies the session cookie.
 * Returns the session payload (including the access token) if valid,
 * or null if missing/expired/invalid.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

  if (!sessionCookie?.value) {
    return null;
  }

  try {
    const secretKey = getSecretKey();
    const { payload } = await jwtVerify(sessionCookie.value, secretKey, {
      algorithms: ["HS256"],
    });

    return {
      sub: payload.sub as string,
      accessToken: payload.accessToken as string,
      iat: payload.iat as number,
      exp: payload.exp as number,
    };
  } catch {
    // Token is invalid or expired
    return null;
  }
}

/**
 * Deletes the session cookie, effectively logging the user out.
 */
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
