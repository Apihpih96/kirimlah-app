/**
 * KirimLah payment layer — the ONLY place the app talks to Fiber Network.
 *
 *   SERVER-SIDE ONLY. Import this from Next.js route handlers (app/api/**),
 *   never from a client component. Node RPC URLs and Biscuit tokens must
 *   never reach the browser bundle (no NEXT_PUBLIC_ prefix on FIBER_* vars).
 *
 * Topology (Fiber testnet, asset = RUSD, 8 decimals):
 *
 *   [sender: MY top-up agent fnn :8227] --RUSD--> [hub: KirimLah LSP fnn :8237] --RUSD--> [agent: BD cash-out fnn :8247]
 *
 * Users never see crypto: the worker pays RM at an agent / DuitNow, the family
 * receives BDT/IDR/NPR into bKash/DANA/eSewa. RUSD over Fiber is only the
 * settlement rail between the two agents.
 *
 * Interface -> Fiber JSON-RPC mapping (fnn v0.10.1):
 *   getQuote         -> agent.new_invoice (+ sender.parse_invoice) + sender.send_payment { dry_run: true }
 *   createInvoice    -> agent.new_invoice { amount, currency: "Fibt", udt_type_script: RUSD, expiry, description }
 *   sendPayment      -> sender.send_payment { invoice, max_fee_amount }       (async: returns Created/Inflight)
 *   getPaymentStatus -> sender.get_payment { payment_hash }  (+ agent.get_invoice { payment_hash } == "Paid")
 *   listChannels     -> <node>.list_channels {}  (RUSD local/remote balance = agent float / liquidity)
 */
import "server-only";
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
import { MockFiberClient } from "./fiber-mock";
import { RpcFiberClient } from "./fiber-rpc";

export type * from "./fiber-types";

export interface FiberClient {
  readonly mode: "mock" | "rpc";
  /** Price a transfer: RM in -> local currency out, fees, savings vs corridor average. */
  getQuote(req: QuoteRequest): Promise<Quote>;
  /** Cash-out agent issues a RUSD invoice for the settlement amount. */
  createInvoice(req: CreateInvoiceRequest): Promise<Invoice>;
  /** Top-up (sender) agent pays the invoice through the hub. Returns immediately (Created/Inflight). */
  sendPayment(req: SendPaymentRequest): Promise<PaymentResult>;
  /** Poll until Success / Failed. */
  getPaymentStatus(paymentHash: string): Promise<PaymentResult>;
  /** Channel liquidity per node (agent float). Omit `node` for all three nodes. */
  listChannels(node?: NodeRole): Promise<ChannelInfo[]>;
}

let client: FiberClient | null = null;

/**
 * FIBER_MODE=mock (default) -> simulated, no network.
 * FIBER_MODE=rpc            -> real fnn nodes via FIBER_SENDER_RPC / FIBER_HUB_RPC / FIBER_AGENT_RPC.
 */
export function getFiber(): FiberClient {
  if (client) return client;
  const mode = (process.env.FIBER_MODE ?? "mock").toLowerCase();
  client = mode === "rpc" ? new RpcFiberClient() : new MockFiberClient();
  return client;
}
