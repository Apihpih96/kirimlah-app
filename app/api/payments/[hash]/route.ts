import { NextResponse } from "next/server";
import { getFiber } from "@/lib/fiber";
import { bad, errMessage } from "../../_util";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ hash: string }> }) {
  const { hash } = await ctx.params;
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) return bad("Invalid payment hash");
  try {
    return NextResponse.json(await getFiber().getPaymentStatus(hash));
  } catch (e) {
    return bad(errMessage(e), 502);
  }
}
