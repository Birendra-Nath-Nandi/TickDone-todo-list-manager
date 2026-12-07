import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, clientIp, handle, json, jsonBody } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { AVATAR_COLORS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { createStarterContent } from "@/lib/onboarding";
import { hashPassword } from "@/lib/password";
import { consumeRateLimit } from "@/lib/rate-limit";
import { toUser } from "@/lib/serialize";
import { registerSchema } from "@/lib/validation";

function avatarFor(email: string) {
  const total = [...email].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return AVATAR_COLORS[total % AVATAR_COLORS.length];
}

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);

    const limit = consumeRateLimit(`register:${clientIp(request)}`, 8, 60 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError(429, "Too many accounts from this address. Try again later.");
    }

    const data = await jsonBody(request, registerSchema);
    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(409, "An account with this email already exists.", {
        email: "Try signing in instead.",
      });
    }

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: hashPassword(data.password),
        avatarColor: avatarFor(data.email),
      },
    });

    await createStarterContent(user.id);
    await createSession(user.id);

    return json({ user: toUser(user) }, 201);
  });
}
