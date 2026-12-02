import { NextResponse } from "next/server";
import { getFiber } from "@/lib/fiber";
import type { NodeRole } from "@/lib/fiber";
import { bad, errMessage } from "../_util";

export const dynamic = "force-dynamic";

const ROLES: NodeRole[] = ["sender", "hub", "agent"];

export async function GET(req: Request) {
  const node = new URL(req.url).searchParams.get("node") as NodeRole | null;
  if (node && !ROLES.includes(node)) return bad("node must be sender | hub | agent");
  try {
    const fiber = getFiber();
    const channels = await fiber.listChannels(node ?? undefined);
    return NextResponse.json({ mode: fiber.mode, channels });
  } catch (e) {
    return bad(errMessage(e), 502);
  }
}
