/**
 * MOCK Fiber backend. No network calls, no blockchain.
 *
 * Stateless on purpose so it works on serverless (Vercel) where each request
 * may hit a different instance: the payment hash encodes its creation time
 * and the mock reports Inflight for ~2.4s, then Success.
 */
import "server-only";
import type { FiberClient } from "./fiber";
import type {
  ChannelInfo,
  CreateInvoiceRequest,
  Invoice,
  NodeRole,
  PaymentResult,
  Quote,
  QuoteRequest,
  SendPaymentRequest,
} from "./fiber-types";
import { NODE_LABELS } from "./fiber-types";
import { computeQuote } from "./quote-math";
import { PRICING } from "./config";

const SETTLE_MS = 2400;

function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 0x + 12 hex chars of ms timestamp + 52 random hex chars = 32-byte hash */
function mockPaymentHash(now = Date.now()): string {
  return "0x" + now.toString(16).padStart(12, "0") + randomHex(26);
}

function hashTime(hash: string): number {
  return parseInt(hash.slice(2, 14), 16);
}

export class MockFiberClient implements FiberClient {
  readonly mode = "mock" as const;

  async getQuote(req: QuoteRequest): Promise<Quote> {
    // TODO(fiber): real impl = agent.new_invoice + sender.send_payment { invoice, dry_run: true }
    // and pass the returned `fee` into computeQuote(fiberFeeRusdOverride).
    return computeQuote(req, { mock: true });
  }

  async createInvoice(req: CreateInvoiceRequest): Promise<Invoice> {
    // TODO(fiber): agent.new_invoice { amount: hex(base units), currency: "Fibt", udt_type_script: RUSD,
    //   description, expiry } -> { invoice_address, invoice.data.payment_hash }
    const paymentHash = mockPaymentHash();
    return {
      invoiceAddress: `fibt${BigInt(req.amountBaseUnits).toString(36)}1mock${paymentHash.slice(2)}`,
      paymentHash,
      amountBaseUnits: req.amountBaseUnits,
      status: "Open",
      createdAt: Date.now(),
    };
  }

  async sendPayment(req: SendPaymentRequest): Promise<PaymentResult> {
    // TODO(fiber): sender.parse_invoice { invoice } then sender.send_payment { invoice, max_fee_amount, dry_run }
    const m = req.invoice.match(/^fibt([0-9a-z]+)1mock([0-9a-f]{64})$/);
    if (!m) throw new Error("Mock backend can only pay mock invoices");
    const amount = BigInt(parseInt(m[1], 36));
    const fee = (amount * BigInt(PRICING.fiberFeePpmPerHop)) / 1_000_000n; // one forwarding hop (the hub)
    if (fee > BigInt(req.maxFeeBaseUnits)) {
      return {
        paymentHash: "0x" + m[2],
        status: "Failed",
        feeBaseUnits: "0",
        createdAt: Date.now(),
        lastUpdatedAt: Date.now(),
        failedError: "Fee exceeds max_fee_amount",
      };
    }
    const paymentHash = "0x" + m[2];
    const now = Date.now();
    return {
      paymentHash,
      status: req.dryRun ? "Created" : "Inflight",
      feeBaseUnits: fee.toString(),
      createdAt: now,
      lastUpdatedAt: now,
    };
  }

  async getPaymentStatus(paymentHash: string): Promise<PaymentResult> {
    // TODO(fiber): sender.get_payment { payment_hash } -> status Created|Inflight|Success|Failed, fee, failed_error
    if (!/^0x[0-9a-f]{64}$/.test(paymentHash)) throw new Error("Invalid payment hash");
    const created = hashTime(paymentHash);
    const elapsed = Date.now() - created;
    return {
      paymentHash,
      status: elapsed >= SETTLE_MS ? "Success" : elapsed >= 300 ? "Inflight" : "Created",
      feeBaseUnits: "0",
      createdAt: created,
      lastUpdatedAt: Math.min(Date.now(), created + SETTLE_MS),
    };
  }

  async listChannels(node?: NodeRole): Promise<ChannelInfo[]> {
    // TODO(fiber): <node>.list_channels {} and filter funding_udt_type_script == RUSD; balances are hex base units.
    const all: ChannelInfo[] = [
      ch("sender", "KirimLah hub", "4,820.15000000", "1,179.85000000"),
      ch("hub", "MY top-up agent (KL)", "1,179.85000000", "4,820.15000000"),
      ch("hub", "BD cash-out agent (Dhaka)", "3,264.40000000", "2,735.60000000"),
      ch("hub", "ID cash-out agent (Jakarta)", "1,950.00000000", "1,050.00000000"),
      ch("hub", "NP cash-out agent (Kathmandu)", "612.30000000", "1,387.70000000"),
      ch("agent", "KirimLah hub", "2,735.60000000", "3,264.40000000"),
    ].map((c) => ({ ...c, localBalance: c.localBalance.replace(/,/g, ""), remoteBalance: c.remoteBalance.replace(/,/g, "") }));
    return node ? all.filter((c) => c.node === node) : all;
  }
}

function ch(node: NodeRole, peerLabel: string, local: string, remote: string): ChannelInfo {
  return {
    channelId: "0x" + randomHex(32),
    node,
    nodeLabel: NODE_LABELS[node],
    peerLabel,
    peerPubkey: "02" + randomHex(32),
    asset: "cWBTC",
    state: "ChannelReady",
    localBalance: local,
    remoteBalance: remote,
    enabled: true,
    feePpm: PRICING.fiberFeePpmPerHop,
  };
}
