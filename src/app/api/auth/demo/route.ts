import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, clientIp, handle, json } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { DEMO_EMAIL } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { consumeRateLimit } from "@/lib/rate-limit";
import { toUser } from "@/lib/serialize";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);

    const limit = consumeRateLimit(`demo:${clientIp(request)}`, 20, 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError(429, "The demo is taking a short breather. Try again in a minute.");
    }

    const user = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
    if (!user) {
      throw new ApiError(
        503,
        "The demo workspace is not seeded yet. Run `npm run db:seed`.",
      );
    }

    await createSession(user.id);
    return json({ user: toUser(user) });
  });
}
