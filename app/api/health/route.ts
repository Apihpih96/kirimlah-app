import { NextResponse } from "next/server";
import { getFiber } from "@/lib/fiber";
import { settlementAsset } from "@/lib/fiber-rpc";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode = getFiber().mode;
  const asset = mode === "rpc" ? settlementAsset() : "cWBTC (mock)";
  return NextResponse.json({ ok: true, fiberMode: mode, settlementAsset: asset });
}
