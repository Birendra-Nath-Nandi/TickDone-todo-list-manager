import type { NextRequest } from "next/server";
import { assertSameOrigin, handle, json } from "@/lib/api";
import { destroySession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  return handle(async () => {
    assertSameOrigin(request);
    await destroySession();
    return json({ ok: true });
  });
}
