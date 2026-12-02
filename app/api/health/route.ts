import { NextResponse } from "next/server";
import { getFiber } from "@/lib/fiber";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ok: true, fiberMode: getFiber().mode });
}
