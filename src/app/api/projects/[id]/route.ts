import type { NextRequest } from "next/server";
import { ApiError, assertSameOrigin, handle, json, jsonBody } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toProject } from "@/lib/serialize";
import { projectUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function ownedProject(userId: string, id: string) {
  const project = await prisma.project.findFirst({
    where: { id, userId },
  });
  if (!project) throw new ApiError(404, "That project could not be found.");
  return project;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const { id } = await context.params;
    const project = await ownedProject(user.id, id);
    const data = await jsonBody(request, projectUpdateSchema);

    if (data.name && data.name !== project.name) {
      const duplicate = await prisma.project.findFirst({
        where: { userId: user.id, name: data.name, NOT: { id: project.id } },
        select: { id: true },
      });
      if (duplicate) {
        throw new ApiError(409, "You already have a project with that name.", {
          name: "Pick another name.",
        });
      }
    }

    const updated = await prisma.project.update({
      where: { id: project.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.color !== undefined ? { color: data.color } : {}),
        ...(data.emoji !== undefined ? { emoji: data.emoji || null } : {}),
      },
    });

    return json({ project: toProject(updated) });
  });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handle(async () => {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const { id } = await context.params;
    const project = await ownedProject(user.id, id);

    await prisma.project.delete({ where: { id: project.id } });
    return json({ ok: true });
  });
}
