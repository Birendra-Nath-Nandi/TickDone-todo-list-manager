import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, clientIp, handle, json, jsonBody } from "@/lib/api";
import { hashResetToken } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { consumeRateLimit } from "@/lib/rate-limit";
import { resetSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);

    const limit = consumeRateLimit(`reset:${clientIp(request)}`, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError(429, "Too many attempts. Try again in a few minutes.");
    }

    const data = await jsonBody(request, resetSchema);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashResetToken(data.token) },
    });

    if (!record) {
      throw new ApiError(400, "This reset link is invalid or has already been used.");
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await prisma.passwordResetToken.delete({ where: { id: record.id } });
      throw new ApiError(410, "This reset link has expired. Request a new one.");
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash: hashPassword(data.password) },
      }),
      prisma.passwordResetToken.deleteMany({ where: { userId: record.userId } }),
      prisma.session.deleteMany({ where: { userId: record.userId } }),
    ]);

    return json({ ok: true });
  });
}
