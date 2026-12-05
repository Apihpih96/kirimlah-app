"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, uid } from "@/components/StoreProvider";
import { Button, Card, Screen, TopBar } from "@/components/ui";
import { PinSheet } from "@/components/PinSheet";
import { IconBolt, IconSend } from "@/components/icons";
import { Hibiscus } from "@/components/motifs";
import { CORRIDORS, PRICING, QUICK_AMOUNTS_MYR, RATES_AS_OF_LABEL } from "@/lib/config";
import { fmtLocal, fmtMyr } from "@/lib/money";
import type { CreateTransferResponse, Quote } from "@/lib/fiber-types";
import type { Transfer } from "@/lib/types";
import { encodeReceipt, firstName } from "@/lib/share";

export default function SendPage() {
  return (
    <Screen>
      <Suspense fallback={null}>
        <SendInner />
      </Suspense>
    </Screen>
  );
}

function SendInner() {
  const { t, user, recipients, balanceMyr, addTransfer } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const [recipientId, setRecipientId] = useState<string>(params.get("to") ?? recipients[0]?.id ?? "");
  const [amountStr, setAmountStr] = useState(params.get("amount") ?? "300");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteErr, setQuoteErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sendErr, setSendErr] = useState<string | null>(null);

  const recipient = recipients.find((r) => r.id === recipientId) ?? recipients[0];
  const amount = Number(amountStr) || 0;
  const corridor = recipient ? CORRIDORS[recipient.country] : null;

  useEffect(() => {
    if (!recipient) return;
    if (amount < PRICING.minSendMyr || amount > PRICING.maxSendMyr) {
      setQuote(null);
      setLoading(false);
      setQuoteErr(amount ? `${t("min")} RM${PRICING.minSendMyr} – max RM${PRICING.maxSendMyr}` : null);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const id = setTimeout(async () => {
      try {
        const res = await fetch("/api/quote", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ amountMyr: amount, country: recipient.country }),
          signal: ctrl.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Quote failed");
        setQuote(data as Quote);
        setQuoteErr(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setQuoteErr((e as Error).message);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [amount, recipient, t]);

  const insufficient = !!quote && quote.totalMyr > balanceMyr;

  const doSend = useCallback(async () => {
    if (!quote || !recipient || !user) return;
    setBusy(true);
    setSendErr(null);
    const id = uid("trf");
    try {
      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amountMyr: quote.amountMyr, country: recipient.country, transferId: id }),
      });
      const data = (await res.json()) as CreateTransferResponse & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Send failed");
      const q = data.quote;
      const tr: Transfer = {
        id,
        recipientId: recipient.id,
        recipientName: recipient.name,
        country: recipient.country,
        currency: q.currency,
        payoutMethod: recipient.payoutMethod,
        account: recipient.account,
        amountMyr: q.amountMyr,
        feeMyr: q.feeMyr,
        totalMyr: q.totalMyr,
        receiveAmount: q.receiveAmount,
        rusdAmount: q.rusdAmount,
        savedVsAvgMyr: q.savedVsAvgMyr,
        paymentHash: data.payment.paymentHash,
        status: data.payment.status === "Failed" ? "failed" : "sending",
        createdAt: Date.now(),
        publicId: encodeReceipt({
          s: firstName(user.name),
          a: q.amountMyr,
          r: q.receiveAmount,
          c: q.currency,
          k: recipient.country,
          n: firstName(recipient.name),
          m: recipient.payoutMethod,
          t: Date.now(),
          h: data.payment.paymentHash.slice(-8),
        }),
      };
      addTransfer(tr);
      router.push(`/transfer/${id}`);
    } catch (e) {
      setSendErr((e as Error).message);
      setBusy(false);
      setPinOpen(false);
    }
  }, [quote, recipient, user, addTransfer, router]);

  const savingsPct = useMemo(() => (quote ? Math.max(0, quote.avgCostPct - quote.ourCostPct) : 0), [quote]);

  if (!recipient || !corridor) {
    return (
      <>
        <TopBar title={t("sendMoney")} back="/home" />
        <div className="px-4">
          <Card>
            <p className="mb-3">{t("chooseRecipient")}</p>
            <Link href="/recipients" className="font-bold text-chili-600 underline">
              {t("addRecipient")}
            </Link>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar title={t("sendMoney")} back="/home" />
      <div className="space-y-4 px-4">
        <section>
          <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-[0.14em] text-ink-mute">{t("sendTo")}</h2>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {recipients.map((r) => (
              <button
                key={r.id}
                onClick={() => setRecipientId(r.id)}
                className={`kl-press flex min-h-[60px] shrink-0 items-center gap-2 rounded-2xl border-2 px-3 text-left ${
                  r.id === recipient.id ? "border-teh-400 bg-teh-50 shadow-glow" : "border-night/10 bg-white"
                }`}
              >
                <span className="text-xl">{CORRIDORS[r.country].flag}</span>
                <span>
                  <span className="block text-base font-extrabold leading-tight text-night">{r.name}</span>
                  <span className="block text-xs font-semibold text-ink-mute">{r.payoutMethod}</span>
                </span>
              </button>
            ))}
            <Link href="/recipients" className="kl-press grid min-h-[60px] min-w-[60px] shrink-0 place-items-center rounded-2xl border-2 border-dashed border-chili-400 px-4 text-2xl font-bold text-chili-600" aria-label={t("addRecipient")}>
              +
            </Link>
          </div>
        </section>

        <Card>
          <label htmlFor="amt" className="text-xs font-bold uppercase tracking-[0.14em] text-ink-mute">
            {t("youSend")}
          </label>
          <div className="mt-1 flex items-baseline gap-2 border-b-2 border-dashed border-night/15 pb-2 transition focus-within:border-solid focus-within:border-teh-400">
            <span className="font-display text-3xl font-extrabold text-chili-500">RM</span>
            <input
              id="amt"
              inputMode="decimal"
              className="w-full min-w-0 bg-transparent font-display text-[3.2rem] font-extrabold leading-tight tracking-tight text-night focus:outline-none"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value.replace(/[^\d.]/g, "").slice(0, 7))}
            />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {QUICK_AMOUNTS_MYR.map((a) => (
              <button
                key={a}
                onClick={() => setAmountStr(String(a))}
                className={`kl-press min-h-[48px] rounded-xl border-2 text-base font-extrabold ${
                  amount === a ? "border-night bg-night text-cream" : "border-night/10 bg-cream/60 text-night"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-mute">
            {t("balance")}: <b className="text-night">{fmtMyr(balanceMyr)}</b>
          </p>
        </Card>

        <div className={`kl-night relative overflow-hidden rounded-3xl p-5 text-cream shadow-lift transition-opacity ${loading ? "opacity-80" : ""}`}>
          <Hibiscus size={88} className="pointer-events-none absolute -bottom-7 -right-6 opacity-90" />
          <p className="relative text-xs font-bold uppercase tracking-[0.14em] text-gold-300">
            {recipient.name} · {t("theyGet")}
          </p>
          <p className="relative mt-1 font-display text-[2.5rem] font-extrabold leading-tight tracking-tight text-teh-300" aria-live="polite">
            {quote ? fmtLocal(quote.receiveAmount, quote.currency) : "—"}
          </p>
          <p className="relative mt-2 flex flex-wrap items-center gap-1.5 pr-10 text-sm font-semibold text-cream [&>span]:whitespace-nowrap">
            <span className="rounded-full bg-white/10 px-2.5 py-1 ring-1 ring-white/15">{corridor.flag} {recipient.payoutMethod}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 ring-1 ring-white/15">
              <IconBolt className="text-teh-300" width={15} height={15} /> {t("arrives")}
            </span>
          </p>
          {quoteErr && <p className="relative mt-2 rounded-lg bg-chili-500/90 p-2 text-sm font-bold text-white">{quoteErr}</p>}
        </div>

        {quote && (
          <Card className="space-y-2.5 text-base">
            <Row label={t("rate")} value={`RM1 = ${quote.rateMyrToLocal.toFixed(quote.currency === "IDR" ? 0 : 2)} ${quote.currency}`} />
            <Row label={t("fee")} value={fmtMyr(quote.feeMyr)} sub={t("feeSplit", { service: quote.serviceFeeMyr.toFixed(2), network: quote.networkFeeMyr.toFixed(2) })} />
            <div className="border-t-2 border-dashed border-night/10 pt-2.5">
              <Row label={t("total")} value={fmtMyr(quote.totalMyr)} strong />
            </div>

            {quote.savedVsAvgMyr > 0 ? (
              <div className="relative mt-1 overflow-hidden rounded-2xl bg-teh-50 p-3 ring-1 ring-teh-200">
                <p className="font-display text-xl font-extrabold text-night">
                  {t("youSave")} <span className="text-brand-600">{fmtMyr(quote.savedVsAvgMyr)}</span> 🎉
                </p>
                <p className="text-sm font-semibold text-ink-soft">{t("vsAverage", { country: corridor.countryName })}</p>
                <CostBars ours={quote.ourCostPct} avg={quote.avgCostPct} t={t} />
                <p className="mt-2 text-[11px] leading-snug text-ink-mute">
                  Avg: World Bank Remittance Prices Worldwide, Q3 2025 ({quote.avgCostPct}% total cost, MY→{corridor.countryName}). KirimLah cost = fees + {PRICING.fxSpreadPct}% FX spread
                  {savingsPct > 0 ? ` (${savingsPct.toFixed(1)} pts cheaper)` : ""}.
                </p>
              </div>
            ) : (
              <p className="rounded-xl bg-cream p-2 text-sm text-ink-soft">
                {t("ourCost")}: {quote.ourCostPct}% · {t("avgCost")}: {quote.avgCostPct}%
              </p>
            )}
            <p className="inline-flex items-center gap-1 rounded-full bg-chili-50 px-2.5 py-1 text-[11px] font-bold text-chili-700">⚠ {RATES_AS_OF_LABEL}</p>
          </Card>
        )}

        {sendErr && <p className="rounded-xl bg-chili-50 p-3 font-bold text-chili-700">{sendErr}</p>}
        {insufficient && (
          <p className="rounded-xl bg-chili-50 p-3 font-bold text-chili-700">
            {t("notEnough")}{" "}
            <Link href="/topup" className="underline">
              {t("topUp")}
            </Link>
          </p>
        )}

        <Button disabled={!quote || loading || insufficient || busy} onClick={() => setPinOpen(true)} className="flex items-center justify-center gap-2">
          <IconSend width={22} height={22} strokeWidth={2.5} /> {t("confirmSend")} {quote ? `· ${fmtMyr(quote.totalMyr)}` : ""}
        </Button>
      </div>

      <PinSheet
        open={pinOpen}
        busy={busy}
        onClose={() => !busy && setPinOpen(false)}
        onSuccess={doSend}
        summary={quote ? <>{fmtMyr(quote.totalMyr)} → <b>{fmtLocal(quote.receiveAmount, quote.currency)}</b></> : null}
      />
    </>
  );
}

function Row({ label, value, sub, strong }: { label: string; value: string; sub?: string; strong?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-ink-soft">{label}</span>
      <span className="text-right">
        <span className={`block text-night ${strong ? "font-display text-2xl font-extrabold" : "font-bold"}`}>{value}</span>
        {sub && <span className="block text-xs text-ink-mute">{sub}</span>}
      </span>
    </div>
  );
}

function CostBars({ ours, avg, t }: { ours: number; avg: number; t: (k: "ourCost" | "avgCost") => string }) {
  const max = Math.max(ours, avg, 1);
  return (
    <div className="mt-3 space-y-1.5 text-sm font-bold">
      <div>
        <div className="flex justify-between"><span>{t("avgCost")}</span><span>{avg.toFixed(2)}%</span></div>
        <div className="h-3 rounded-full bg-white"><div className="h-3 rounded-full bg-chili-400" style={{ width: `${(avg / max) * 100}%` }} /></div>
      </div>
      <div>
        <div className="flex justify-between"><span>{t("ourCost")}</span><span>{ours.toFixed(2)}%</span></div>
        <div className="h-3 rounded-full bg-white"><div className="h-3 rounded-full bg-brand-500" style={{ width: `${(ours / max) * 100}%` }} /></div>
      </div>
    </div>
  );
}
