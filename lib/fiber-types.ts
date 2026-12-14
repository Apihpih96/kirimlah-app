/**
 * Types shared between the browser and the server for KirimLah's payment layer.
 * Safe to import from client components (no secrets, no node access here).
 */
import type { CountryCode, CurrencyCode } from "./config";

/** The three Fiber nodes in the KirimLah topology (see README "Architecture"). */
export type NodeRole = "sender" | "hub" | "agent";

export const NODE_LABELS: Record<NodeRole, string> = {
  sender: "MY top-up agent (Kuala Lumpur)",
  hub: "KirimLah hub",
  agent: "BD cash-out agent (Dhaka)",
};

/** Mirrors Fiber's PaymentStatus enum: Created -> Inflight -> Success | Failed */
export type PaymentState = "Created" | "Inflight" | "Success" | "Failed";

/** Mirrors Fiber's CkbInvoiceStatus enum. */
export type InvoiceStatus = "Open" | "Cancelled" | "Expired" | "Received" | "Paid";

export interface QuoteRequest {
  amountMyr: number;
  country: CountryCode;
}

export interface Quote {
  country: CountryCode;
  currency: CurrencyCode;
  amountMyr: number; // what the family should get, in RM terms (principal)
  serviceFeeMyr: number; // KirimLah flat fee
  networkFeeMyr: number; // Fiber routing fee, converted to RM
  feeMyr: number; // serviceFee + networkFee
  totalMyr: number; // what the worker pays
  rateMyrToLocal: number; // effective rate applied (after spread)
  midRateMyrToLocal: number; // mid-market (MOCK)
  receiveAmount: number; // local currency the family receives
  rusdAmount: string; // settlement amount over Fiber (human, 8dp max)
  rusdBaseUnits: string; // same, raw base units (decimal string)
  fiberFeeRusd: string; // estimated routing fee (human)
  ourCostPct: number; // all-in cost: fees + FX spread, as % of amount
  avgCostPct: number; // World Bank RPW Q3 2025 corridor average
  avgCostMyr: number;
  savedVsAvgMyr: number; // may be <= 0 for very small sends
  route: string[];
  ratesAreMock: boolean;
  mock: boolean; // true when produced by the mock Fiber backend
  expiresAt: number;
}

export interface CreateInvoiceRequest {
  /** RUSD raw base units (8 decimals), decimal string to survive JSON */
  amountBaseUnits: string;
  description: string;
  expirySeconds?: number;
}

export interface Invoice {
  invoiceAddress: string;
  paymentHash: string;
  amountBaseUnits: string;
  status: InvoiceStatus;
  createdAt: number;
}

export interface SendPaymentRequest {
  invoice: string;
  /** Upper bound on routing fee, RUSD base units */
  maxFeeBaseUnits: string;
  dryRun?: boolean;
}

export interface PaymentResult {
  paymentHash: string;
  status: PaymentState;
  feeBaseUnits: string;
  createdAt: number;
  lastUpdatedAt: number;
  failedError?: string;
}

export interface ChannelInfo {
  channelId: string;
  node: NodeRole;
  nodeLabel: string;
  peerLabel: string;
  peerPubkey: string;
  asset: "RUSD" | "cWBTC" | "CKB";
  state: string;
  /** human RUSD amounts */
  localBalance: string;
  remoteBalance: string;
  enabled: boolean;
  feePpm: number;
}

/** POST /api/transfers response */
export interface CreateTransferResponse {
  quote: Quote;
  invoice: Invoice;
  payment: PaymentResult;
}
