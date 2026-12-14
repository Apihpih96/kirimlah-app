/**
 * REAL Fiber backend (FIBER_MODE=rpc) — talks to three fnn v0.10.1 nodes over
 * JSON-RPC 2.0, server-side only.
 *
 * STATUS: written against the fnn v0.10.1 RPC reference
 *   https://github.com/nervosnetwork/fiber/blob/v0.10.1/crates/fiber-lib/src/rpc/README.md
 * but NOT yet exercised against live nodes. Treat every TODO(fiber) as
 * "verify on testnet before demo".
 *
 * Why raw fetch instead of @ckb-ccc/fiber?  The official TS SDK is a canary build
 * (0.0.0-canary-20260505020844) at the time of writing, so it is not a hard
 * dependency of the prototype. To switch, `npm i @ckb-ccc/fiber@<pinned canary>`
 * and replace `rpc()` calls with the SDK client, e.g.
 *
 *   import { FiberSDK } from "@ckb-ccc/fiber";
 *   const agent = new FiberSDK({ endpoint: process.env.FIBER_AGENT_RPC! });
 *   const inv = await agent.newInvoice({ amount, currency: "Fibt", udtTypeScript: RUSD, ... });
 *   const pay = await sender.sendPayment({ invoice: inv.invoiceAddress, maxFeeAmount });
 *   const st  = await sender.getPayment({ paymentHash });
 *   const chs = await hub.listChannels({});
 *
 * (Check the SDK's exact method/field names for the pinned version:
 *  https://www.fiber.world/docs/build/sdk/js)
 */
import "server-only";
import type { FiberClient } from "./fiber";
import type {
  ChannelInfo,
  CreateInvoiceRequest,
  Invoice,
  InvoiceStatus,
  NodeRole,
  PaymentResult,
  PaymentState,
  Quote,
  QuoteRequest,
  SendPaymentRequest,
} from "./fiber-types";
import { NODE_LABELS } from "./fiber-types";
import { computeQuote, maxFeeFor } from "./quote-math";
import { baseUnitsToRusd, toHex } from "./money";

interface Script {
  code_hash: string;
  hash_type: "type" | "data" | "data1" | "data2";
  args: string;
}

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name} (required when FIBER_MODE=rpc)`);
  return v;
}

/**
 * Settlement asset (FIBER_ASSET):
 * - "rusd" (default): RUSD UDT channels (RUSD_CODE_HASH / RUSD_ARGS).
 * - "cwbtc": testnet cWBTC UDT channels, the UDT Fiber's v0.10.1 docs use since
 *   2026-12-07 (https://www.fiber.world/docs/quick-start/transfer-stablecoin).
 *   Stand-in for RUSD while the Stable++ faucet fails (nervosnetwork/fiber#1826):
 *   1 RUSD-equivalent is settled as 1 cWBTC (both 8 decimals). DISCLOSED in the demo.
 * - "ckb": plain CKB channels, 1 RUSD-equivalent = 1 CKB. Older stand-in.
 */
export type SettlementAsset = "RUSD" | "cWBTC" | "CKB";

export function settlementAsset(): SettlementAsset {
  const a = (process.env.FIBER_ASSET ?? "rusd").toLowerCase();
  return a === "ckb" ? "CKB" : a === "cwbtc" ? "cWBTC" : "RUSD";
}

/** Public testnet cWBTC type script (faucet https://faucet-cwbtc.ckb.dev, 8 decimals). */
const CWBTC_TESTNET: Script = {
  code_hash: "0x25c29dc317811a6f6f3985a7a9ebc4838bd388d19d0feeecf0bcd60f6c0975bb",
  hash_type: "type",
  args: "0x9a1086531ed6dc69e0bd44cef5278e03faf3015b31aff60b08fb87663ce8507100000000",
};

/** UDT type script for the settlement asset, or null for plain CKB. */
function udtTypeScript(): Script | null {
  const asset = settlementAsset();
  if (asset === "CKB") return null;
  if (asset === "cWBTC") {
    return {
      code_hash: process.env.CWBTC_CODE_HASH ?? CWBTC_TESTNET.code_hash,
      hash_type: CWBTC_TESTNET.hash_type,
      args: process.env.CWBTC_ARGS ?? CWBTC_TESTNET.args,
    };
  }
  return {
    code_hash: env("RUSD_CODE_HASH"),
    hash_type: (process.env.RUSD_HASH_TYPE ?? "type") as Script["hash_type"],
    args: env("RUSD_ARGS"),
  };
}

const ENDPOINTS: Record<NodeRole, { url: string; token: string }> = {
  sender: { url: "FIBER_SENDER_RPC", token: "FIBER_SENDER_TOKEN" },
  hub: { url: "FIBER_HUB_RPC", token: "FIBER_HUB_TOKEN" },
  agent: { url: "FIBER_AGENT_RPC", token: "FIBER_AGENT_TOKEN" },
};

let rpcId = 0;

async function rpc<T>(node: NodeRole, method: string, params: Record<string, unknown>): Promise<T> {
  const url = env(ENDPOINTS[node].url);
  const token = process.env[ENDPOINTS[node].token];
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}), // Biscuit token
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method, params: [params] }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Fiber ${node}.${method} HTTP ${res.status}`);
  const body = (await res.json()) as { result?: T; error?: { code: number; message: string } };
  if (body.error) throw new Error(`Fiber ${node}.${method}: ${body.error.message}`);
  return body.result as T;
}

const hexToBig = (h: string | number | undefined): bigint => (h === undefined ? 0n : BigInt(h));
const hexToNum = (h: string | number | undefined): number => Number(hexToBig(h));

interface RawPayment {
  payment_hash: string;
  status: PaymentState;
  fee: string;
  created_at: string;
  last_updated_at: string;
  failed_error?: string | null;
}

function mapPayment(p: RawPayment): PaymentResult {
  return {
    paymentHash: p.payment_hash,
    status: p.status,
    feeBaseUnits: hexToBig(p.fee).toString(),
    createdAt: hexToNum(p.created_at),
    lastUpdatedAt: hexToNum(p.last_updated_at),
    failedError: p.failed_error ?? undefined,
  };
}

export class RpcFiberClient implements FiberClient {
  readonly mode = "rpc" as const;

  async getQuote(req: QuoteRequest): Promise<Quote> {
    // 1) price with our maths to know the RUSD settlement amount
    const draft = computeQuote(req, { mock: false });
    // 2) ask the network what routing really costs:
    //    agent.new_invoice -> sender.send_payment { dry_run: true }
    // TODO(fiber): cache/cancel quote invoices (agent.cancel_invoice) so they don't pile up; short expiry helps.
    try {
      const inv = await this.createInvoice({
        amountBaseUnits: draft.rusdBaseUnits,
        description: `KirimLah quote ${req.country}`,
        expirySeconds: 120,
      });
      const dry = await this.sendPayment({
        invoice: inv.invoiceAddress,
        maxFeeBaseUnits: maxFeeFor(draft.rusdBaseUnits, process.env.FIBER_MAX_FEE_BPS),
        dryRun: true,
      });
      const feeRusd = Number(baseUnitsToRusd(BigInt(dry.feeBaseUnits)));
      return computeQuote(req, { mock: false, fiberFeeRusdOverride: feeRusd });
    } catch (e) {
      // No route yet (gossip not propagated, channel not ready) -> fall back to estimate, but surface in logs.
      console.error("[fiber] dry_run failed, using estimated fee", e);
      return draft;
    }
  }

  async createInvoice(req: CreateInvoiceRequest): Promise<Invoice> {
    // fnn: new_invoice { amount, currency, udt_type_script, description, expiry } -> { invoice_address, invoice }
    const r = await rpc<{ invoice_address: string; invoice: { data: { payment_hash: string } } }>("agent", "new_invoice", {
      amount: toHex(BigInt(req.amountBaseUnits)), // UDT raw units (RUSD / cWBTC both 8 decimals) or shannons
      currency: process.env.FIBER_CURRENCY ?? "Fibt", // testnet
      ...(udtTypeScript() ? { udt_type_script: udtTypeScript() } : {}),
      description: req.description,
      expiry: toHex(req.expirySeconds ?? 600),
      // TODO(fiber): stretch goal — hold invoice for escrowed cash pickup: pass `payment_hash`
      // (sha256 of a pickup code) instead of letting the node generate a preimage, then settle_invoice at pickup.
    });
    // TODO(fiber): verify the payment_hash path in CkbInvoice JSON for v0.10.1 (invoice.data.payment_hash).
    return {
      invoiceAddress: r.invoice_address,
      paymentHash: r.invoice.data.payment_hash,
      amountBaseUnits: req.amountBaseUnits,
      status: "Open",
      createdAt: Date.now(),
    };
  }

  async sendPayment(req: SendPaymentRequest): Promise<PaymentResult> {
    // Sanity check the invoice on the paying node first (amount/asset/expiry).
    // TODO(fiber): compare parsed amount + udt_type_script against the quote before paying.
    await rpc("sender", "parse_invoice", { invoice: req.invoice });
    // fnn: send_payment is async -> Created/Inflight; poll get_payment.
    const r = await rpc<RawPayment>("sender", "send_payment", {
      invoice: req.invoice,
      max_fee_amount: toHex(BigInt(req.maxFeeBaseUnits)),
      dry_run: req.dryRun ?? false,
      timeout: toHex(60),
    });
    return mapPayment(r);
  }

  async getPaymentStatus(paymentHash: string): Promise<PaymentResult> {
    const p = mapPayment(await rpc<RawPayment>("sender", "get_payment", { payment_hash: paymentHash }));
    if (p.status === "Success") {
      // Double-check on the receiving side: the cash-out agent only pays out bKash when its invoice is Paid.
      try {
        const inv = await rpc<{ status: InvoiceStatus }>("agent", "get_invoice", { payment_hash: paymentHash });
        if (inv.status !== "Paid") return { ...p, status: "Inflight" };
      } catch (e) {
        console.error("[fiber] get_invoice check failed", e);
      }
      // TODO(payout): trigger the (mock) bKash/DANA/eSewa disbursement here, idempotently, keyed by payment hash.
    }
    return p;
  }

  async listChannels(node?: NodeRole): Promise<ChannelInfo[]> {
    const nodes: NodeRole[] = node ? [node] : ["sender", "hub", "agent"];
    const asset = settlementAsset();
    const udtScript = udtTypeScript();
    const out: ChannelInfo[] = [];
    for (const n of nodes) {
      const r = await rpc<{ channels: RawChannel[] }>(n, "list_channels", {});
      for (const c of r.channels) {
        const udt = c.funding_udt_type_script;
        const matches = !!udtScript && udt?.code_hash === udtScript.code_hash && udt?.args === udtScript.args;
        const kind = matches ? asset : udt ? "OTHER" : "CKB";
        if (kind !== asset) continue;
        out.push({
          channelId: c.channel_id,
          node: n,
          nodeLabel: NODE_LABELS[n],
          // TODO(fiber): map pubkeys -> friendly labels via env/config (or graph_nodes node_name)
          peerLabel: `${c.pubkey.slice(0, 10)}…`,
          peerPubkey: c.pubkey,
          asset,
          state: typeof c.state === "string" ? c.state : c.state?.state_name ?? "Unknown",
          localBalance: baseUnitsToRusd(hexToBig(c.local_balance)),
          remoteBalance: baseUnitsToRusd(hexToBig(c.remote_balance)),
          enabled: c.enabled,
          feePpm: hexToNum(c.tlc_fee_proportional_millionths),
        });
      }
    }
    return out;
  }
}

interface RawChannel {
  channel_id: string;
  pubkey: string;
  funding_udt_type_script?: Script | null;
  // ChannelState is adjacently tagged in v0.10.x; TODO(fiber): confirm shape on a live node
  state: string | { state_name: string; state_flags?: unknown };
  local_balance: string;
  remote_balance: string;
  enabled: boolean;
  tlc_fee_proportional_millionths: string;
}
