import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, handle, json, jsonBody } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toProject } from "@/lib/serialize";
import { projectCreateSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const data = await jsonBody(request, projectCreateSchema);

    const existing = await prisma.project.findFirst({
      where: { userId: user.id, name: data.name },
      select: { id: true },
    });
    if (existing) {
      throw new ApiError(409, "You already have a project with that name.", {
        name: "Pick another name.",
      });
    }

    const last = await prisma.project.findFirst({
      where: { userId: user.id },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const project = await prisma.project.create({
      data: {
        name: data.name,
        color: data.color ?? "#D7FF3F",
        emoji: data.emoji || null,
        position: (last?.position ?? -1) + 1,
        userId: user.id,
      },
    });

    return json({ project: toProject(project) }, 201);
  });
}
