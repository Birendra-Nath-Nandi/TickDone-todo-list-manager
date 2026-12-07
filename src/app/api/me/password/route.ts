import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, handle, json, jsonBody } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { changePasswordSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const data = await jsonBody(request, changePasswordSchema);

    const record = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    });

    if (!record || !verifyPassword(data.currentPassword, record.passwordHash)) {
      throw new ApiError(400, "Your current password is not correct.", {
        currentPassword: "That password does not match our records.",
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: hashPassword(data.newPassword) },
    });

    return json({ ok: true });
  });
}
