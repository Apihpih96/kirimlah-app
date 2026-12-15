# KirimLah — send money home, lah

**KirimLah** ("Kirim" = send, "-lah" = Malaysian emphasis) is a phone-first remittance prototype for migrant workers in Malaysia.

- The worker **pays ringgit** (cash at a neighbourhood agent, or DuitNow).
- The family **receives local currency** in their mobile wallet: **BDT → bKash** (hero corridor), IDR → DANA, NPR → eSewa.
- Under the hood, the two agents settle with each other over **Fiber Network** (CKB's payment-channel network) using a USD stablecoin (**RUSD** in production; on testnet the demo settles in **cWBTC**, the UDT Fiber's v0.10.1 docs use, 1:1 stand-in, 8 decimals, because the RUSD faucet is broken, see nervosnetwork/fiber#1826). Users never see crypto. Fiber is just the rail between the agents.

The quote screen shows the all-in cost next to the corridor average. MY→Bangladesh averages **7.51%** in the World Bank's *Remittance Prices Worldwide*, Q3 2025 ([source](https://remittanceprices.worldbank.org/corridor/Malaysia/Bangladesh)). The other corridor averages are MY→Indonesia 4.80% and MY→Nepal 2.76%.

> ⚠️ Prototype. **No real money moves, and no blockchain calls are made by default.** FX rates are hard-coded mocks.

**Try it**

- Live demo (mock mode, works on any phone): https://kirimlah-app.vercel.app
- Video, including real Fiber testnet payments on my own 3 nodes: https://youtube.com/shorts/v9zcH91hi4c
- Health check: https://kirimlah-app.vercel.app/api/health

---

## Screens

| # | Route | What it does |
|---|---|---|
| 1 | `/welcome` | Sign-up: MY phone → mock OTP (any 6 digits, e.g. `123456`) → name, home country, language (English / Bahasa Melayu / বাংলা) → 4-digit PIN |
| 2 | `/home` | RM balance (+ ≈ home currency), big **Kirim** button, Top up, recent transfers, "saved so far" |
| 3 | `/topup` | Customer code + QR to show an agent, nearby agents (mock), "Demo: agent credits me" button |
| 4 | `/recipients` | Family list, add member (country → payout method bKash/Nagad/DANA/GoPay/eSewa/Khalti/Agent pickup) |
| 5 | `/send` | RM amount → live quote (`/api/quote`): BDT received, rate, fee breakdown, **"You save RM x vs the average"** with bars, PIN sheet |
| 6 | `/transfer/[id]` | "Sending…" animation, which polls `/api/payments/[hash]`, then **Sampai!** receipt with **Share on WhatsApp** |
| 7 | `/history` | All transfers + top-ups with status, totals |
| 8 | `/agent` | Agent mode: scan (mock camera) or type the customer code, **cash in** (credit) or **cash out** (verify pickup ref), **channel liquidity** from `listChannels` |
| 9 | `/r/[id]` | Public page for the family, e.g. "RM300.00 from Adi has arrived in your bKash", with a greeting in Bengali/Indonesian/Nepali. No login needed. |

Phone-first: max width 448 px, works at 360 px, tap targets ≥ 48 px, high-contrast warm-green theme.

---

## Run it

Requires Node ≥ 18.18 (tested on Node 22).

```bash
npm install
npm run dev          # http://localhost:3000
# or production
npm run build && npm start
```

Other scripts: `npm run lint` (ESLint 9, next/core-web-vitals + TS) and `npm run typecheck`.

To reset the demo, tap **Reset demo** on Home, or clear localStorage key `kirimlah:v1`.

---

## Architecture

```
Browser (React, localStorage state)
   │  fetch /api/*            ← no node URLs, no tokens in the browser bundle
   ▼
Next.js route handlers (server)  app/api/{quote,transfers,payments/[hash],channels,health}
   │  getFiber()  → lib/fiber.ts  (FiberClient interface)
   ├── MockFiberClient  (lib/fiber-mock.ts)   ← default
   └── RpcFiberClient   (lib/fiber-rpc.ts)    ← FIBER_MODE=rpc
           │ JSON-RPC 2.0 (+ optional Biscuit bearer token)
           ▼
 [sender: MY top-up agent fnn :8227] ──cWBTC (RUSD)──▶ [hub: KirimLah LSP fnn :8237] ──cWBTC (RUSD)──▶ [agent: BD cash-out fnn :8247]
```

### `lib/fiber.ts` interface → Fiber JSON-RPC (fnn v0.10.1)

| Interface | Node | Fiber RPC |
|---|---|---|
| `getQuote({amountMyr, country})` | agent + sender | `new_invoice`, then `send_payment { invoice, dry_run: true }` for the real routing fee |
| `createInvoice({amountBaseUnits, description, expirySeconds})` | cash-out agent | `new_invoice { amount, currency: "Fibt", udt_type_script: cWBTC or RUSD, description, expiry }` |
| `sendPayment({invoice, maxFeeBaseUnits, dryRun})` | top-up agent | `parse_invoice { invoice }`, then `send_payment { invoice, max_fee_amount, dry_run }` (async: `Created`/`Inflight`) |
| `getPaymentStatus(hash)` | top-up agent (+ cash-out) | `get_payment { payment_hash }` until `Success`/`Failed`, cross-checked with `get_invoice { payment_hash }` == `Paid` |
| `listChannels(node?)` | any | `list_channels {}`. UDT `local_balance`/`remote_balance` = agent float |

Every mock function carries a `TODO(fiber)` comment naming the RPC it replaces. Pricing math is shared (`lib/quote-math.ts`), so the mock and real backends price the same way. The real one only swaps in the `dry_run` fee.

Gotchas already handled in code: UDT amounts (cWBTC and RUSD) are **raw base units (8 decimals)** and are sent as **hex strings** (`0x…`). Testnet invoice currency is `Fibt`. `send_payment` is async, so the client polls.

---

## What's mocked vs real

| Area | Status |
|---|---|
| UI, flows, i18n (EN + BM complete, বাংলা key labels) | ✅ Real (prototype quality) |
| Server/client split (Fiber only from route handlers, `server-only` guard) | ✅ Real |
| Fee and savings maths, World Bank corridor averages (Q3 2025) | ✅ Real figures, prototype pricing (RM3 flat + 0.5% FX spread + Fiber hop fees at 0.1%/hop × 2) |
| **FX rates** (`lib/config.ts`) | ❌ **Mock.** Clearly labelled; replace with a partner FX feed |
| Fiber payments, invoices, channel liquidity | ❌ Mock by default (`lib/fiber-mock.ts`). `lib/fiber-rpc.ts` is written against the v0.10.1 RPC docs but **not yet tested on live nodes** |
| OTP, PIN, KYC | ❌ Mock. PIN is stored in localStorage (never do this in production) |
| Balances / ledger | ❌ localStorage per device. Needs a server-side ledger (Postgres) |
| Agent top-up/cash-out, DuitNow, bKash/DANA/eSewa payouts | ❌ Mock |
| QR code | ❌ Decorative pattern, not scannable (`components/FakeQr.tsx`) |
| Recipient link `/r/[id]` | ⚠️ Receipt is base64url-encoded in the URL so it works on the family's phone. Use an opaque server id in production |

The mock backend is **stateless**: the mock payment hash encodes its creation time, so it works on serverless, where each poll can hit a different instance. It reports `Inflight` for about 2.4 s, then `Success`.

---

## Swapping the mock for real Fiber

1. **Run three `fnn` v0.10.1 nodes on testnet**: MY top-up agent, KirimLah hub, BD cash-out agent. Fund them with CKB and cWBTC (faucet: https://faucet-cwbtc.ckb.dev). Add cWBTC to each node's `udt_whitelist`. Open cWBTC channels sender→hub and hub→agent, and wait for `ChannelReady`. Keep RPC on `127.0.0.1`. (Full checklist is in the project's Fiber research notes. Key points: ~300+ CKB per node, a UDT channel reserves about 185 CKB per side, and the hub opens the channel toward the cash-out agent so it has outbound liquidity.)
2. Smoke-test by hand: agent `new_invoice` 1 cWBTC → sender `send_payment` → `get_payment` = `Success`.
3. Configure env (copy `.env.example` → `.env.local`):

```bash
FIBER_MODE=rpc
FIBER_SENDER_RPC=http://127.0.0.1:8227   # MY top-up agent
FIBER_HUB_RPC=http://127.0.0.1:8237      # KirimLah hub
FIBER_AGENT_RPC=http://127.0.0.1:8247    # BD cash-out agent
# optional Biscuit tokens (mandatory if RPC binds to a non-loopback address)
FIBER_SENDER_TOKEN=
FIBER_HUB_TOKEN=
FIBER_AGENT_TOKEN=
# Settlement asset: cwbtc (tested 14 Dec 2026), rusd (default), or ckb
FIBER_ASSET=cwbtc
# UDT type script. Env names say RUSD for history; put cWBTC values here when FIBER_ASSET=cwbtc:
#   RUSD_CODE_HASH=0x25c29dc317811a6f6f3985a7a9ebc4838bd388d19d0feeecf0bcd60f6c0975bb
#   RUSD_ARGS=0x9a1086531ed6dc69e0bd44cef5278e03faf3015b31aff60b08fb87663ce8507100000000
#   cell dep: tx 0xbf6fb538763efec2a70a6a3dcb7242787087e1030c4e7d86585bc63a9d337f5f index 0
# Real RUSD (fiber v0.10.1 config/testnet/config.yml udt_whitelist):
RUSD_CODE_HASH=0x1142755a044bf2ee358cba9f2da187ce928c91cd4dc8692ded0337efa677d21a
RUSD_HASH_TYPE=type
RUSD_ARGS=0x878fcc6f1f08d48e87bb1c3b3d5083f23f8a39c5d5c764f253b55b998526439b
FIBER_CURRENCY=Fibt
FIBER_MAX_FEE_BPS=50
```

4. `npm run build && npm start` on the **same machine/VPC as the nodes**, then check `GET /api/health` → `{"fiberMode":"rpc"}` and open Agent mode to see the live channels.
5. Work through the `TODO(fiber)` items in `lib/fiber-rpc.ts`:
   - Confirm the `CkbInvoice` JSON path for `payment_hash`.
   - Confirm the `ChannelState` shape.
   - Map node pubkeys to friendly peer labels.
   - Cancel unused quote invoices.
   - Make the payout trigger idempotent.

**Using `@ckb-ccc/fiber`:** the adapter uses plain `fetch` JSON-RPC so the prototype has no canary dependency. To use the official SDK, `npm i @ckb-ccc/fiber@<pinned canary>` and replace `rpc()` calls with `new FiberSDK({ endpoint })` methods (`newInvoice`, `sendPayment`, `getPayment`, `listChannels`). See the header comment in `lib/fiber-rpc.ts`. Pin every node and SDK to 0.10.x.

**Never** expose node RPC or tokens to the browser: no `NEXT_PUBLIC_FIBER_*` variables, and import `lib/fiber.ts` only from `app/api/**` (it starts with `import "server-only"`, so a client import fails the build).

**Stretch:** escrowed cash pickup with a **hold invoice**. The sender's app derives `payment_hash` from a pickup code. The cash-out agent creates `new_invoice { payment_hash }`. The payment then sits at `Received` until the family shows the code and the agent calls `settle_invoice`.

---

## Deploy to Vercel

**Mock mode (demo link):**

```bash
npm i -g vercel
vercel            # first deploy, accept the Next.js defaults
vercel --prod
```

No env vars needed (`FIBER_MODE` defaults to `mock`). You can also import the repo at vercel.com/new; the framework is auto-detected as Next.js.

**Real Fiber:** Vercel functions can't reach `127.0.0.1` on your VPS. Pick one:

- **Recommended:** run the whole app on the VPS next to the nodes (`npm run build && npm start` behind Caddy/Nginx with TLS, or Docker), with RPC on loopback.
- Keep the UI on Vercel, but point `FIBER_*_RPC` at a small authenticated API proxy on the VPS. Don't point it at the raw nodes. If you must expose node RPC, bind it with **Biscuit auth** and scoped tokens (e.g. the sender token only gets `write("payments")`), restrict by IP or a private network (Tailscale), and set the tokens as Vercel **server** env vars.

---

## Project layout

```
app/
  api/quote | transfers | payments/[hash] | channels | health   ← server route handlers
  welcome home topup recipients send transfer/[id] history agent r/[id]
components/   StoreProvider (localStorage state + i18n), ui, PinSheet, FakeQr, icons
lib/
  fiber.ts        FiberClient interface + getFiber()   (server-only)
  fiber-mock.ts   mock backend                          (server-only)
  fiber-rpc.ts    real JSON-RPC backend                 (server-only)
  fiber-types.ts  shared types (client-safe)
  quote-math.ts   pricing + savings vs World Bank average
  config.ts       MOCK FX rates, corridors, pricing, corridor averages
  i18n.ts         EN / BM / বাংলা dictionary
  share.ts        recipient-link encoding, payment ref
```

## Compliance framing (for the pitch)

Customer-facing remittance runs through or under a BNM-licensed MSB (Class B) as agent or white-label partner. The stablecoin is used only for settlement between licensed parties. The last mile is local fiat. See the market research notes. Nothing here is legal advice.
