"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { Button, Card, Field, Screen, TopBar, inputCls } from "@/components/ui";
import { IconCheck, IconQr, IconStore } from "@/components/icons";
import { SongketBand } from "@/components/motifs";
import { AGENT_SELF } from "@/lib/agents";
import { fmtLocal, fmtMyr } from "@/lib/money";
import type { ChannelInfo, NodeRole } from "@/lib/fiber-types";
import { NODE_LABELS } from "@/lib/fiber-types";
import { paymentRef } from "@/lib/share";

type Mode = "in" | "out";
type Result = { ok: boolean; text: string };

export default function AgentPage() {
  return (
    <Screen>
      <AgentInner />
    </Screen>
  );
}

function AgentInner() {
  const { t, user, credit, transfers } = useStore();
  const [mode, setMode] = useState<Mode>("in");
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("200");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [channels, setChannels] = useState<ChannelInfo[] | null>(null);
  const [fiberMode, setFiberMode] = useState<string>("");
  const [chErr, setChErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/channels", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Failed");
        setChannels(d.channels as ChannelInfo[]);
        setFiberMode(d.mode as string);
      })
      .catch((e: Error) => setChErr(e.message));
  }, []);

  useEffect(() => {
    if (!scanning) return;
    const h = setTimeout(() => {
      // Mock scan: picks up the code of the customer signed in on this device.
      setCode(mode === "in" ? user?.customerCode ?? "KL-0000" : paymentRef(transfers[0]?.paymentHash));
      setScanning(false);
    }, 1300);
    return () => clearTimeout(h);
  }, [scanning, mode, user?.customerCode, transfers]);

  function submit() {
    const amt = Number(amount);
    const ref = code.trim().toUpperCase();
    if (mode === "in") {
      if (!ref || !(amt > 0)) return;
      // TODO(prod): agent app authenticates as the agent; credit goes to the customer's server-side ledger.
      // Agent float: the agent's RUSD local balance on its channel to the hub (list_channels) backs these credits.
      if (ref === user?.customerCode) {
        credit(amt, AGENT_SELF.name);
        setResult({ ok: true, text: `${fmtMyr(amt)} credited to ${ref}` });
      } else {
        // Only the customer on this phone has a (local) wallet in the prototype; don't claim a credit that didn't happen.
        setResult({ ok: false, text: `${ref} is not a customer on this phone (mock). Nothing was credited.` });
      }
    } else {
      const tr = transfers.find((x) => paymentRef(x.paymentHash) === ref);
      // TODO(fiber): cash-out agent checks get_invoice { payment_hash } == "Paid" (or settles a hold invoice
      // with the pickup preimage: settle_invoice) before handing over cash.
      if (!tr) setResult({ ok: false, text: `Ref ${ref || "—"} not found on this device (mock).` });
      else if (tr.status !== "arrived")
        setResult({ ok: false, text: `Ref ${ref} is ${tr.status === "failed" ? "failed" : "still sending"}. Do not pay out.` });
      else setResult({ ok: true, text: `Pay ${tr.recipientName} ${fmtLocal(tr.receiveAmount, tr.currency)} — verified` });
    }
  }

  const byNode = (["sender", "hub", "agent"] as NodeRole[]).map((n) => ({ n, list: (channels ?? []).filter((c) => c.node === n) }));

  return (
    <>
      <TopBar
        title={t("agentMode")}
        back="/home"
        right={<span className="mr-1 shrink-0 rounded-full bg-night px-3 py-1 font-mono text-[11px] font-bold text-teh-300">{AGENT_SELF.id}</span>}
      />
      <div className="space-y-4 px-4">
        <section className="kl-night relative overflow-hidden rounded-3xl text-cream shadow-lift">
          <div className="flex items-center gap-3 p-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-teh-400 text-ink shadow-press shadow-teh-600">
              <IconStore width={30} height={30} strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-extrabold tracking-tight">{AGENT_SELF.name}</p>
              <p className="text-sm font-semibold text-cream/75">Kuala Lumpur · {t("agentLabel")}</p>
            </div>
          </div>
          <SongketBand />
        </section>

        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 shadow-card ring-1 ring-night/5" role="tablist">
          {(["in", "out"] as Mode[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setResult(null);
                setCode("");
                setScanning(false);
              }}
              className={`min-h-[52px] rounded-xl font-display text-base font-extrabold transition ${
                mode === m ? "bg-night text-teh-300 shadow-card" : "text-ink-soft"
              }`}
            >
              {m === "in" ? t("cashIn") : t("cashOut")}
            </button>
          ))}
        </div>

        <Card className="space-y-4">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-night">{mode === "in" ? t("creditCustomer") : t("payOut")}</h2>

          {scanning ? (
            <div className="kl-night relative grid h-56 place-items-center overflow-hidden rounded-2xl text-cream">
              <div className="relative h-40 w-40">
                {["left-0 top-0 border-l-4 border-t-4 rounded-tl-xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-xl"].map((c) => (
                  <span key={c} className={`absolute h-9 w-9 border-teh-400 ${c}`} />
                ))}
              </div>
              <div className="kl-scanline absolute left-8 right-8 h-1 rounded bg-teh-400 shadow-[0_0_14px_#f5a93f]" />
              <p className="absolute bottom-3 text-sm font-semibold text-cream/85">Scanning… (mock camera)</p>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setScanning(true)} className="flex items-center justify-center gap-2">
              <IconQr /> {t("scan")}
            </Button>
          )}

          <Field
            label={mode === "in" ? t("customerCode") : "Pickup ref"}
            hint={mode === "in" && user ? `Demo customer on this phone: ${user.customerCode}` : "Ref is on the family's receipt, e.g. KL-1A2B3C4D"}
          >
            <input
              className={`${inputCls} font-mono uppercase tracking-widest`}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={mode === "in" ? "KL-1234" : "KL-XXXXXXXX"}
              autoCapitalize="characters"
            />
          </Field>

          {mode === "in" && (
            <Field label={`${t("amount")} (RM)`}>
              <input className={inputCls} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
            </Field>
          )}

          <Button onClick={submit} disabled={!code.trim() || (mode === "in" && !(Number(amount) > 0))}>
            {mode === "in" ? `Credit ${fmtMyr(Number(amount) || 0)}` : "Verify & pay out"}
          </Button>

          {result && (
            <p
              role="status"
              className={`kl-pop flex items-start gap-2 rounded-2xl p-3 font-bold ${
                result.ok ? "bg-brand-50 text-brand-800 ring-1 ring-brand-200" : "bg-chili-50 text-chili-700 ring-1 ring-chili-100"
              }`}
            >
              {result.ok ? <IconCheck className="shrink-0" /> : <span className="grid h-6 w-6 shrink-0 place-items-center font-display">!</span>}
              <span className="min-w-0 break-words">{result.text}</span>
            </p>
          )}
        </Card>

        <Card>
          <div className="mb-1 flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-night">{t("liquidity")}</h2>
            {fiberMode === "mock" && <span className="shrink-0 rounded-full bg-teh-100 px-2.5 py-1 text-xs font-bold text-teh-700">{t("mockData")}</span>}
          </div>
          <p className="mb-3 text-sm text-ink-mute">Settlement float per channel (USD-pegged, shown to agents only).</p>
          {chErr && <p className="rounded-xl bg-chili-50 p-2 text-sm font-bold text-chili-700">{chErr}</p>}
          {!channels && !chErr && <div className="h-20 animate-pulse rounded-2xl bg-cream" />}
          <div className="space-y-4">
            {byNode.map(({ n, list }) =>
              list.length === 0 ? null : (
                <div key={n}>
                  <p className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-ink-mute">{NODE_LABELS[n]}</p>
                  <div className="space-y-2">
                    {list.map((c) => (
                      <LiquidityBar key={c.channelId} c={c} />
                    ))}
                  </div>
                </div>
              ),
            )}
          </div>
        </Card>
      </div>
    </>
  );
}

function LiquidityBar({ c }: { c: ChannelInfo }) {
  const local = Number(c.localBalance);
  const remote = Number(c.remoteBalance);
  const pct = local + remote > 0 ? (local / (local + remote)) * 100 : 0;
  const low = pct < 30;
  const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  const ready = c.state === "ChannelReady";
  return (
    <div className="rounded-2xl bg-cream/70 p-3 ring-1 ring-night/5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="min-w-0 truncate font-bold text-night">→ {c.peerLabel}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${ready ? "bg-brand-100 text-brand-800" : "bg-teh-100 text-teh-700"}`}>
          {ready ? "Ready" : c.state}
        </span>
      </div>
      <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-night/10">
        <div className={low ? "bg-chili-500" : "bg-brand-500"} style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 flex flex-wrap justify-between gap-x-2 text-xs font-semibold text-ink-mute">
        <span>
          Can send {usd(local)} {c.asset}
        </span>
        <span>Can receive {usd(remote)}</span>
      </div>
      {low && <p className="mt-1 text-xs font-bold text-chili-700">Low outbound float — rebalance soon</p>}
    </div>
  );
}
