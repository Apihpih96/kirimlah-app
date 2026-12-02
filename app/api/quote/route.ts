import { NextResponse } from "next/server";
import { getFiber } from "@/lib/fiber";
import { CORRIDORS, type CountryCode } from "@/lib/config";
import { bad, errMessage } from "../_util";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { amountMyr?: unknown; country?: unknown };
  try {
    body = await req.json();
  } catch {
    return bad("Invalid JSON");
  }
  const amountMyr = Number(body.amountMyr);
  const country = String(body.country ?? "") as CountryCode;
  if (!Number.isFinite(amountMyr)) return bad("amountMyr must be a number");
  if (!CORRIDORS[country]) return bad("Unsupported country");
  try {
    const quote = await getFiber().getQuote({ amountMyr, country });
    return NextResponse.json(quote);
  } catch (e) {
    return bad(errMessage(e), 422);
  }
}
