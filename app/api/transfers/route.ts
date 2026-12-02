import { NextResponse } from "next/server";
import { getFiber } from "@/lib/fiber";
import type { CreateTransferResponse } from "@/lib/fiber";
import { CORRIDORS, type CountryCode } from "@/lib/config";
import { maxFeeFor } from "@/lib/quote-math";
import { bad, errMessage } from "../_util";

export const dynamic = "force-dynamic";

/**
 * Confirm a transfer:
 *   1. re-quote server-side (never trust a client-side amount)
 *   2. cash-out agent issues a RUSD invoice      (Fiber: agent.new_invoice)
 *   3. top-up agent pays it through the hub      (Fiber: sender.send_payment { invoice, max_fee_amount })
 * The client then polls /api/payments/[hash]     (Fiber: sender.get_payment)
 *
 * TODO(prod): authenticate the user, verify PIN server-side, debit their RM ledger
 * in a DB transaction, idempotency key per transfer, KYC/AML screening via licensed partner.
 */
export async function POST(req: Request) {
  let body: { amountMyr?: unknown; country?: unknown; transferId?: unknown };
  try {
    body = await req.json();
  } catch {
    return bad("Invalid JSON");
  }
  const amountMyr = Number(body.amountMyr);
  const country = String(body.country ?? "") as CountryCode;
  const transferId = String(body.transferId ?? "").slice(0, 64);
  if (!Number.isFinite(amountMyr)) return bad("amountMyr must be a number");
  if (!CORRIDORS[country]) return bad("Unsupported country");

  try {
    const fiber = getFiber();
    const quote = await fiber.getQuote({ amountMyr, country });
    const invoice = await fiber.createInvoice({
      amountBaseUnits: quote.rusdBaseUnits,
      description: `KirimLah ${transferId || "transfer"} MY->${country}`,
      expirySeconds: 600,
    });
    const payment = await fiber.sendPayment({
      invoice: invoice.invoiceAddress,
      maxFeeBaseUnits: maxFeeFor(quote.rusdBaseUnits, process.env.FIBER_MAX_FEE_BPS),
    });
    const res: CreateTransferResponse = { quote, invoice, payment };
    return NextResponse.json(res);
  } catch (e) {
    return bad(errMessage(e), 502);
  }
}
