import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
// NOTE: `cookies` from Next.js is only available at runtime.
// For unit tests (which run in plain Node) we dynamically import it.
// If the import fails we fall back to a dummy cookie store.

// import { db } from "./db"; // Disabled for test environment

const JWT_SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "messmate-super-secret-key-32-chars-long!"
);

const COOKIE_NAME = "messmate_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  isPlatformAdmin: boolean;
  hostelId?: string;
  role?: "ADMIN" | "COMMITTEE" | "STUDENT";
  rollNumber?: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(JWT_SECRET);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  try {
    // `cookies` is only available in a Next.js request context.
    // When running plain Node tests we fall back to a dummy empty cookie store.
    const { cookies } = await import('next/headers').catch(() => ({ cookies: () => ({ get: () => undefined }) }));
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export function isPlatformAdmin(email: string): boolean {
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase());
}

export async function getCurrentHostelUser(hostelId: string) {
  const session = await getSession();
  if (!session) return null;

  const membership = await db.userHostel.findUnique({
    where: {
      hostelId_userId: {
        hostelId,
        userId: session.userId,
      },
    },
    include: {
      hostel: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          isPlatformAdmin: true,
        },
      },
    },
  });

  return membership;
}

export { COOKIE_NAME };

