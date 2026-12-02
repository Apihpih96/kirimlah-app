import { CORRIDORS, MOCK_MYR_TO_USD, PRICING, RATES_ARE_MOCK } from "./config";
import { baseUnitsToRusd, round2, rusdToBaseUnits } from "./money";
import type { Quote, QuoteRequest } from "./fiber-types";

export const ROUTE = ["MY top-up agent", "KirimLah hub", "BD cash-out agent"];

/**
 * Pure pricing maths shared by the mock and real Fiber backends.
 * `fiberFeeRusdOverride` lets the real backend plug in the fee returned by
 * `send_payment { dry_run: true }` instead of our estimate.
 */
export function computeQuote(req: QuoteRequest, opts: { mock: boolean; fiberFeeRusdOverride?: number }): Quote {
  const c = CORRIDORS[req.country];
  if (!c) throw new Error(`Unsupported corridor: ${req.country}`);
  const amountMyr = round2(req.amountMyr);
  if (!(amountMyr >= PRICING.minSendMyr && amountMyr <= PRICING.maxSendMyr)) {
    throw new Error(`Amount must be between RM${PRICING.minSendMyr} and RM${PRICING.maxSendMyr}`);
  }

  const spread = PRICING.fxSpreadPct / 100;
  const rusd = amountMyr * MOCK_MYR_TO_USD * (1 - spread);
  const rusdBase = rusdToBaseUnits(rusd);

  const estFeeRusd = rusd * ((PRICING.fiberFeePpmPerHop * PRICING.fiberHopsBudget) / 1_000_000);
  const fiberFeeRusd = opts.fiberFeeRusdOverride ?? estFeeRusd;
  const networkFeeMyr = round2(fiberFeeRusd / MOCK_MYR_TO_USD);

  const serviceFeeMyr = PRICING.flatFeeMyr;
  const feeMyr = round2(serviceFeeMyr + networkFeeMyr);
  const totalMyr = round2(amountMyr + feeMyr);

  const midRate = MOCK_MYR_TO_USD * c.mockUsdToLocal;
  const rate = midRate * (1 - spread);
  const receiveAmount = c.localDecimals === 0 ? Math.floor(amountMyr * rate) : round2(amountMyr * rate);

  const spreadCostMyr = amountMyr * spread;
  const ourCostPct = round2(((feeMyr + spreadCostMyr) / amountMyr) * 100);
  const avgCostMyr = round2((amountMyr * c.worldBankAvgCostPct) / 100);
  const savedVsAvgMyr = round2(avgCostMyr - (feeMyr + spreadCostMyr));

  return {
    country: c.country,
    currency: c.currency,
    amountMyr,
    serviceFeeMyr,
    networkFeeMyr,
    feeMyr,
    totalMyr,
    rateMyrToLocal: rate,
    midRateMyrToLocal: midRate,
    receiveAmount,
    rusdAmount: baseUnitsToRusd(rusdBase),
    rusdBaseUnits: rusdBase.toString(),
    fiberFeeRusd: fiberFeeRusd.toFixed(8).replace(/0+$/, "").replace(/\.$/, ""),
    ourCostPct,
    avgCostPct: c.worldBankAvgCostPct,
    avgCostMyr,
    savedVsAvgMyr,
    route: ROUTE.map((r) => (c.country === "BD" ? r : r.replace("BD", c.country))),
    ratesAreMock: RATES_ARE_MOCK,
    mock: opts.mock,
    expiresAt: Date.now() + 60_000,
  };
}

/** Cap on routing fee we accept for a payment (FIBER_MAX_FEE_BPS, default 50 bps = 0.5%). */
export function maxFeeFor(amountBaseUnits: string, bpsEnv?: string): string {
  const bps = BigInt(bpsEnv ?? "50");
  const cap = (BigInt(amountBaseUnits) * bps) / 10_000n;
  return (cap > 0n ? cap : 1n).toString();
}
