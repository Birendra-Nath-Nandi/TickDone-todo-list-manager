import { handle, json } from "@/lib/api";
import { requireSessionUser } from "@/lib/auth";

export async function GET() {
  return handle(async () => {
    const user = await requireSessionUser();
    return json({ user });
  });
}
