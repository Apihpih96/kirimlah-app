/**
 * ============================================================================
 *  MOCK EXCHANGE RATES & FEE CONFIG  —  NOT LIVE MARKET DATA
 * ============================================================================
 *  Every FX rate in this file is a hard-coded MOCK for the prototype.
 *  Replace with a real FX feed (licensed partner / payout aggregator quote)
 *  before anything touches real money.
 *
 *  Corridor averages ARE real published figures:
 *  World Bank Remittance Prices Worldwide, Q3 2025, Malaysia send corridors
 *  (average total cost of sending the USD 200 equivalent, fee + FX margin).
 *    https://remittanceprices.worldbank.org/corridor/Malaysia/Bangladesh
 *    https://remittanceprices.worldbank.org/corridor/Malaysia/Indonesia
 *    https://remittanceprices.worldbank.org/corridor/Malaysia/Nepal
 * ============================================================================
 */

export const RATES_ARE_MOCK = true;
export const RATES_AS_OF_LABEL = "Mock rates (demo only)";

/** MOCK: how many RUSD (≈ USD) one ringgit buys at mid-market. */
export const MOCK_MYR_TO_USD = 0.237;

export type CountryCode = "BD" | "ID" | "NP";
export type CurrencyCode = "BDT" | "IDR" | "NPR";

export interface Corridor {
  country: CountryCode;
  countryName: string;
  flag: string;
  currency: CurrencyCode;
  /** MOCK: local currency units per 1 USD/RUSD */
  mockUsdToLocal: number;
  /** Real: World Bank RPW Q3 2025 average total cost (%) for MY -> country */
  worldBankAvgCostPct: number;
  worldBankSource: string;
  payoutMethods: PayoutMethod[];
  defaultPayout: PayoutMethod;
  /** decimals to show for the local currency */
  localDecimals: number;
}

export type PayoutMethod = "bKash" | "Nagad" | "DANA" | "GoPay" | "eSewa" | "Khalti" | "Agent pickup";

export const CORRIDORS: Record<CountryCode, Corridor> = {
  BD: {
    country: "BD",
    countryName: "Bangladesh",
    flag: "🇧🇩",
    currency: "BDT",
    mockUsdToLocal: 122.0, // MOCK
    worldBankAvgCostPct: 7.51,
    worldBankSource: "https://remittanceprices.worldbank.org/corridor/Malaysia/Bangladesh",
    payoutMethods: ["bKash", "Nagad", "Agent pickup"],
    defaultPayout: "bKash",
    localDecimals: 2,
  },
  ID: {
    country: "ID",
    countryName: "Indonesia",
    flag: "🇮🇩",
    currency: "IDR",
    mockUsdToLocal: 16300, // MOCK
    worldBankAvgCostPct: 4.8,
    worldBankSource: "https://remittanceprices.worldbank.org/corridor/Malaysia/Indonesia",
    payoutMethods: ["DANA", "GoPay", "Agent pickup"],
    defaultPayout: "DANA",
    localDecimals: 0,
  },
  NP: {
    country: "NP",
    countryName: "Nepal",
    flag: "🇳🇵",
    currency: "NPR",
    mockUsdToLocal: 136.0, // MOCK
    worldBankAvgCostPct: 2.76,
    worldBankSource: "https://remittanceprices.worldbank.org/corridor/Malaysia/Nepal",
    payoutMethods: ["eSewa", "Khalti", "Agent pickup"],
    defaultPayout: "eSewa",
    localDecimals: 2,
  },
};

export const HERO_CORRIDOR: CountryCode = "BD";

/**
 * KirimLah pricing (prototype assumptions, not a commitment):
 *  - flat service fee in RM
 *  - small FX spread on the MYR->RUSD->local conversion
 *  - Fiber routing fee: each relay charges tlc_fee_proportional_millionths
 *    (example/default 1000 = 0.1% per hop). Sender agent -> hub -> cash-out
 *    agent = 1 forwarding hop (the hub). We budget 2 hops to be conservative.
 */
export const PRICING = {
  flatFeeMyr: 3.0,
  fxSpreadPct: 0.5,
  fiberFeePpmPerHop: 1000,
  fiberHopsBudget: 1,
  minSendMyr: 20,
  maxSendMyr: 5000,
};

/** RUSD on Fiber testnet has 8 decimals: 1 RUSD = 100_000_000 base units. */
export const RUSD_DECIMALS = 8;

export const QUICK_AMOUNTS_MYR = [100, 300, 500, 800];

export const DEMO = {
  otpHint: "123456",
  starterBalanceMyr: 1200,
};
