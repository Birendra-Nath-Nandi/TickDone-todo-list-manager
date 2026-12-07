import type { NextRequest } from "next/server";
import { assertSameOrigin, handle, json, jsonBody } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toLabel } from "@/lib/serialize";
import { labelCreateSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const data = await jsonBody(request, labelCreateSchema);

    const existing = await prisma.label.findFirst({
      where: { userId: user.id, name: data.name },
    });
    if (existing) {
      return json({ label: toLabel(existing), existing: true });
    }

    const label = await prisma.label.create({
      data: {
        name: data.name,
        color: data.color ?? "#D7FF3F",
        userId: user.id,
      },
    });

    return json({ label: toLabel(label), existing: false }, 201);
  });
}
