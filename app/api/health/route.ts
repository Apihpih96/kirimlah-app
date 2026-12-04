import { NextResponse } from "next/server";
import { getFiber } from "@/lib/fiber";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode = getFiber().mode;
  const asset = mode === "rpc" ? ((process.env.FIBER_ASSET ?? "rusd").toLowerCase() === "ckb" ? "CKB" : "RUSD") : "RUSD (mock)";
  return NextResponse.json({ ok: true, fiberMode: mode, settlementAsset: asset });
}
