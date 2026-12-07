import type { NextRequest } from "next/server";
import { assertSameOrigin, handle, json, jsonBody } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toUser } from "@/lib/serialize";
import { profileSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const data = await jsonBody(request, profileSchema);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: data.name, avatarColor: data.avatarColor },
    });

    return json({ user: toUser(updated) });
  });
}
