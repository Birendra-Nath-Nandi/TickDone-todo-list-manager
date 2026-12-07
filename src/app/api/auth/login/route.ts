import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, clientIp, handle, json, jsonBody } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { consumeRateLimit } from "@/lib/rate-limit";
import { toUser } from "@/lib/serialize";
import { loginSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);

    const data = await jsonBody(request, loginSchema);
    const limit = consumeRateLimit(
      `login:${clientIp(request)}:${data.email}`,
      10,
      10 * 60 * 1000,
    );
    if (!limit.allowed) {
      throw new ApiError(
        429,
        `Too many attempts. Try again in ${limit.retryAfterSeconds}s.`,
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    const valid = user ? verifyPassword(data.password, user.passwordHash) : false;
    if (!user || !valid) {
      throw new ApiError(401, "That email and password do not match.");
    }

    await createSession(user.id);
    return json({ user: toUser(user) });
  });
}
