import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { prisma } from "./db";
import { ApiError } from "./api";
import { toUser } from "./serialize";
import type { User } from "./types";

export const SESSION_COOKIE = "tickdone_session";
const SESSION_DAYS = 30;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(
    Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  );

  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
      userAgent: requestHeaders.get("user-agent")?.slice(0, 255) ?? null,
      ip: forwarded?.split(",")[0]?.trim().slice(0, 64) ?? null,
    },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

export async function getSessionUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });

  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session
      .delete({ where: { id: session.id } })
      .catch(() => undefined);
    return null;
  }

  return toUser(session.user);
}

export async function requireSessionUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) {
    throw new ApiError(401, "Sign in to continue.");
  }
  return user;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token) {
    await prisma.session.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }

  store.delete(SESSION_COOKIE);
}

export function hashResetToken(token: string) {
  return hashToken(token);
}

export function createResetToken() {
  return randomBytes(32).toString("base64url");
}
