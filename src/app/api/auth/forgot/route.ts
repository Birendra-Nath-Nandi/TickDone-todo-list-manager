import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, clientIp, handle, json, jsonBody } from "@/lib/api";
import { createResetToken, hashResetToken } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { consumeRateLimit } from "@/lib/rate-limit";
import { forgotSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);

    const limit = consumeRateLimit(`forgot:${clientIp(request)}`, 6, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError(429, "Too many reset requests. Try again in a few minutes.");
    }

    const { email } = await jsonBody(request, forgotSchema);
    const user = await prisma.user.findUnique({ where: { email } });

    let resetUrl: string | undefined;

    if (user) {
      const token = createResetToken();
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
      await prisma.passwordResetToken.create({
        data: {
          tokenHash: hashResetToken(token),
          userId: user.id,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });

      const origin = process.env.APP_URL ?? new URL(request.url).origin;
      resetUrl = `${origin}/reset-password?token=${encodeURIComponent(token)}`;
    }

    const canShowLink =
      process.env.NODE_ENV !== "production" || process.env.DEMO_MODE === "true";

    if (resetUrl && canShowLink) {
      console.info("[tickdone] password reset link:", resetUrl);
    }

    return json({
      ok: true,
      message: "If that email is registered, a reset link is on its way.",
      ...(resetUrl && canShowLink ? { resetUrl } : {}),
    });
  });
}
