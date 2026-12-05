"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import { Screen, StatusPill, TopBar } from "@/components/ui";
import { IconCheck, IconWhatsApp } from "@/components/icons";
import { Hibiscus, PetalBurst, SongketBand, SongketStar } from "@/components/motifs";
import { CORRIDORS } from "@/lib/config";
import { fmtLocal, fmtMyr } from "@/lib/money";
import type { PaymentResult } from "@/lib/fiber-types";
import { firstName, paymentRef } from "@/lib/share";

export default function TransferPage() {
  return (
    <Screen nav={false}>
      <TransferInner />
    </Screen>
  );
}

function TransferInner() {
  const { id } = useParams<{ id: string }>();
  const { t, transfers, updateTransfer, user } = useStore();
  const tr = transfers.find((x) => x.id === id);
  const [stage, setStage] = useState(0);
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  // Poll the payment until Success/Failed  (server: Fiber get_payment)
  const trId = tr?.id;
  const trStatus = tr?.status;
  const trHash = tr?.paymentHash;
  useEffect(() => {
    if (!trId || !trHash || trStatus !== "sending") return;
    let cancelled = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/payments/${trHash}`, { cache: "no-store" });
        if (!res.ok) return;
        const p = (await res.json()) as PaymentResult;
        if (cancelled || !p?.status) return;
        setStage(p.status === "Created" ? 1 : p.status === "Inflight" ? 2 : 3);
        if (p.status === "Success") updateTransfer(trId, { status: "arrived", arrivedAt: Date.now() });
        else if (p.status === "Failed") updateTransfer(trId, { status: "failed" });
      } catch {
        /* transient; keep polling */
      }
    };
    tick();
    const h = setInterval(tick, 700);
    return () => {
      cancelled = true;
      clearInterval(h);
    };
  }, [trId, trStatus, trHash, updateTransfer]);

  if (!tr) {
    return (
      <>
        <TopBar title={t("receipt")} back="/history" />
        <div className="mx-4 mt-6 flex flex-col items-center rounded-3xl bg-white p-6 text-center shadow-card ring-1 ring-night/5">
          <Hibiscus size={56} className="opacity-60" />
          <p className="mt-3 text-base font-bold text-ink-soft">{t("notFound")}</p>
          <Link href="/history" className="kl-press mt-4 inline-flex min-h-[48px] items-center rounded-2xl bg-night px-5 font-display font-bold text-cream">
            {t("history")}
          </Link>
        </div>
      </>
    );
  }

  const c = CORRIDORS[tr.country];
  const steps = [
    t("stepPaid", { amount: fmtMyr(tr.totalMyr) }),
    t("stepNetwork"),
    t("stepDelivered", { method: tr.payoutMethod }),
  ];

  if (tr.status === "sending") {
    return (
      <div className="kl-night relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-10 text-center text-cream">
        <SongketStar size={420} className="kl-spin-slower pointer-events-none absolute -bottom-56 left-1/2 -ml-[210px] opacity-15" />
        <p className="relative max-w-full truncate rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-teh-200 ring-1 ring-white/15">
          {t("flyingTo", { name: firstName(tr.recipientName) })}
        </p>

        {/* Arc from Malaysia to home. Coordinates match .kl-arc-fly's offset-path in globals.css (300x120 box). */}
        <div className="relative mt-8 h-[120px] w-[300px] shrink-0" aria-hidden>
          <svg width="300" height="120" viewBox="0 0 300 120" className="absolute inset-0">
            <path
              d="M 34 96 C 90 -6, 210 -6, 266 96"
              fill="none"
              stroke="#dfb03a"
              strokeOpacity=".9"
              strokeWidth="3"
              strokeDasharray="2 10"
              strokeLinecap="round"
              className="kl-dash"
            />
          </svg>
          <span className="absolute left-[12px] top-[74px] grid h-11 w-11 place-items-center rounded-full bg-white/10 text-2xl ring-2 ring-gold-300/60">🇲🇾</span>
          <span className="absolute left-[244px] top-[74px] grid h-11 w-11 place-items-center rounded-full bg-white/10 text-2xl ring-2 ring-gold-300/60">{c.flag}</span>
          <span className="kl-arc-fly absolute left-0 top-0 block">
            <Hibiscus size={38} className="drop-shadow-[0_4px_10px_rgba(215,38,61,.6)]" />
          </span>
          <span className="kl-arc-fly kl-delay absolute left-0 top-0 block">
            <Hibiscus size={26} petal="#f5a93f" core="#fff4dc" vein="#8a500a" />
          </span>
        </div>

        <h1 className="relative mt-6 font-display text-[2.4rem] font-extrabold leading-none tracking-tight" role="status">
          {t("sending")}
        </h1>
        <p className="relative mt-2 text-lg font-semibold text-cream/85">{t("sendingSub")}</p>
        <p className="relative mt-4 font-display text-[2.2rem] font-extrabold leading-none tracking-tight text-teh-300">
          {fmtLocal(tr.receiveAmount, tr.currency)}
        </p>

        <ol className="relative mt-8 w-full max-w-[340px] space-y-1 rounded-3xl bg-white/[0.07] p-3 text-left ring-1 ring-white/10 backdrop-blur">
          {steps.map((s, i) => {
            const done = stage > i;
            const active = stage === i;
            return (
              <li key={i} className="flex min-h-[48px] items-center gap-3 text-base font-semibold">
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-display font-extrabold transition ${
                    done ? "bg-brand-500 text-white" : active ? "bg-teh-400 text-ink ring-4 ring-teh-400/30" : "bg-white/10 text-cream/60 ring-1 ring-white/20"
                  }`}
                >
                  {done ? <IconCheck width={20} height={20} strokeWidth={3} /> : i + 1}
                </span>
                <span className={done ? "text-cream" : active ? "text-teh-200" : "text-cream/60"}>{s}</span>
                {active && <span className="kl-twinkle ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-teh-300" aria-hidden />}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const link = `${origin}/r/${tr.publicId}`;
  const waText =
    tr.status === "arrived"
      ? `✅ ${fmtMyr(tr.amountMyr)} → ${fmtLocal(tr.receiveAmount, tr.currency)} sudah sampai ke ${tr.payoutMethod} ${tr.recipientName}. ${link}`
      : "";
  const elapsed = tr.arrivedAt ? Math.max(1, Math.round((tr.arrivedAt - tr.createdAt) / 1000)) : null;

  return (
    <div className="pb-8">
      <TopBar title={t("receipt")} back="/home" />
      <div className="px-4">
        {tr.status === "arrived" ? (
          <section className="flex flex-col items-center pb-5 text-center">
            <div className="relative grid h-44 w-44 place-items-center">
              <SongketStar size={176} color="#c4951f" className="kl-spin-slow absolute inset-0 opacity-70" />
              <PetalBurst count={16} />
              <span className="kl-pop relative block">
                <span className="kl-glow grid h-24 w-24 place-items-center rounded-full bg-brand-600 text-white shadow-lift ring-4 ring-cream">
                  <IconCheck width={54} height={54} strokeWidth={3.2} />
                </span>
              </span>
            </div>
            <h1 className="kl-rise font-display text-[3.2rem] font-extrabold leading-none tracking-tight text-chili-500">{t("sampai")}</h1>
            <p className="kl-rise-2 mt-3 font-display text-[2.1rem] font-extrabold leading-none tracking-tight text-night">
              {fmtLocal(tr.receiveAmount, tr.currency)}
            </p>
            <p className="kl-rise-2 mt-2 max-w-[30ch] text-base font-semibold text-ink-soft">
              {t("arrivedIn", { name: tr.recipientName, method: tr.payoutMethod })}
            </p>
            <p className="kl-rise-3 mt-3 inline-flex flex-wrap items-center justify-center gap-x-2 rounded-full bg-brand-600 px-4 py-1.5 text-sm font-bold text-white shadow-card">
              <span>{t("duitSampai")}</span>
              {elapsed && <span className="text-teh-200">⚡ {elapsed}s</span>}
            </p>
          </section>
        ) : (
          <section className="relative mb-4 overflow-hidden rounded-3xl bg-chili-600 p-5 text-center text-white shadow-lift">
            <div className="kl-batik-night absolute inset-0 opacity-70" aria-hidden />
            <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-white font-display text-4xl font-extrabold text-chili-600">!</span>
            <h1 className="relative mt-3 font-display text-[2rem] font-extrabold leading-none tracking-tight">{t("failedTitle")}</h1>
            <p className="relative mt-2 text-base font-semibold text-chili-50">{t("failedRefund", { amount: fmtMyr(tr.totalMyr) })}</p>
            <Link
              href={`/send?to=${tr.recipientId}&amount=${tr.amountMyr}`}
              className="kl-press relative mt-4 inline-flex min-h-[52px] items-center justify-center rounded-2xl bg-white px-6 font-display text-lg font-bold text-chili-700 shadow-press shadow-chili-700"
            >
              {t("tryAgain")}
            </Link>
          </section>
        )}

        <div className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-night/5">
          <SongketBand />
          <div className="space-y-2.5 p-4 text-base">
            <div className="flex items-center justify-between gap-2 pb-1">
              <span className="font-display text-xl font-extrabold tracking-tight text-night">{t("receipt")}</span>
              <StatusPill status={tr.status} />
            </div>
            <R k={t("sendTo")} v={`${c.flag} ${tr.recipientName}`} />
            <R k={t("payoutMethod")} v={tr.payoutMethod} sub={tr.account} />
            <R k={t("youSend")} v={fmtMyr(tr.amountMyr)} />
            <R k={t("fee")} v={fmtMyr(tr.feeMyr)} />
            <div className="border-t-2 border-dashed border-night/10 pt-2.5">
              <R k={t("total")} v={fmtMyr(tr.totalMyr)} bold />
            </div>
            <R k={t("theyGet")} v={fmtLocal(tr.receiveAmount, tr.currency)} bold />
            {tr.savedVsAvgMyr > 0 && <R k={t("youSave")} v={fmtMyr(tr.savedVsAvgMyr)} green />}
            <R k={t("date")} v={new Date(tr.createdAt).toLocaleString("en-MY")} />
            <R k={t("ref")} v={paymentRef(tr.paymentHash)} mono />
            <p className="pt-1 text-xs text-ink-mute">
              {t("from")} {user?.name} · {user?.phone}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3">
          {tr.status === "arrived" && (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noreferrer"
              className="kl-press flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#25D366] font-display text-lg font-bold text-ink shadow-press shadow-[#128C7E]"
            >
              <IconWhatsApp /> {t("shareWhatsApp")}
            </a>
          )}
          {tr.status === "arrived" && (
            <Link
              href={`/r/${tr.publicId}`}
              className="flex min-h-[48px] items-center justify-center text-center text-sm font-bold text-chili-600 underline underline-offset-4"
            >
              {t("previewLink")} →
            </Link>
          )}
          <Link
            href="/home"
            className="kl-press flex min-h-[56px] items-center justify-center rounded-2xl border-2 border-night bg-white font-display text-lg font-bold text-night shadow-press shadow-night/20"
          >
            {t("done")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function R({ k, v, sub, bold, green, mono }: { k: string; v: string; sub?: string; bold?: boolean; green?: boolean; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="shrink-0 text-ink-soft">{k}</span>
      <span
        className={`min-w-0 break-words text-right ${bold ? "font-display text-lg font-extrabold" : "font-semibold"} ${green ? "text-brand-700" : bold ? "text-night" : "text-ink"} ${mono ? "font-mono text-sm" : ""}`}
      >
        {v}
        {sub && <span className="block whitespace-nowrap font-mono text-xs font-semibold text-ink-mute">{sub}</span>}
      </span>
    </div>
  );
}
