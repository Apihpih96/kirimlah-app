"use client";

import { useStore } from "@/components/StoreProvider";
import { Card, Screen, TopBar, timeAgo } from "@/components/ui";
import { TransferRow } from "@/components/TransferRow";
import { IconPlus } from "@/components/icons";
import { Hibiscus } from "@/components/motifs";
import { fmtMyr, round2 } from "@/lib/money";

export default function History() {
  return (
    <Screen>
      <HistoryInner />
    </Screen>
  );
}

function HistoryInner() {
  const { t, transfers, topups } = useStore();
  const arrived = transfers.filter((x) => x.status === "arrived");
  const sent = round2(arrived.reduce((s, x) => s + x.amountMyr, 0));
  const saved = round2(arrived.reduce((s, x) => s + Math.max(0, x.savedVsAvgMyr), 0));

  return (
    <>
      <TopBar title={t("history")} back="/home" />
      <div className="space-y-4 px-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="kl-night relative overflow-hidden rounded-3xl p-4 text-cream shadow-lift">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-gold-300">{t("totalSent")}</p>
            <p className="mt-1 break-words font-display text-[1.55rem] font-extrabold leading-tight tracking-tight">{fmtMyr(sent)}</p>
            <p className="mt-0.5 text-xs font-semibold text-cream/70">
              {arrived.length} × {t("statusArrived")}
            </p>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-brand-600 p-4 text-white shadow-card">
            <div className="kl-songket absolute inset-0 opacity-50" aria-hidden />
            <Hibiscus size={60} className="pointer-events-none absolute -bottom-4 -right-4 opacity-60" petal="#fcc06a" core="#fff4dc" vein="#8a500a" />
            <p className="relative text-xs font-bold uppercase tracking-[0.12em] text-brand-50">{t("saveCount")}</p>
            <p className="relative mt-1 break-words font-display text-[1.55rem] font-extrabold leading-tight tracking-tight text-teh-200">{fmtMyr(saved)}</p>
          </div>
        </div>

        <Card>
          <h2 className="mb-1 px-2 font-display text-xl font-extrabold tracking-tight text-night">{t("sendMoney")}</h2>
          {transfers.length === 0 ? (
            <p className="px-2 py-4 text-base text-ink-mute">{t("noTransfers")}</p>
          ) : (
            transfers.map((tr) => <TransferRow key={tr.id} tr={tr} />)
          )}
        </Card>

        <Card>
          <h2 className="mb-1 px-2 font-display text-xl font-extrabold tracking-tight text-night">{t("topUps")}</h2>
          {topups.map((tp) => (
            <div key={tp.id} className="flex min-h-[64px] items-center gap-3 px-2">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teh-100 text-teh-700">
                <IconPlus width={20} height={20} strokeWidth={2.6} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 block font-bold leading-snug text-night">{tp.agentName}</span>
                <span className="block text-sm text-ink-mute">{timeAgo(tp.createdAt, t)}</span>
              </span>
              <span className="shrink-0 font-display font-extrabold text-brand-700">+{fmtMyr(tp.amountMyr)}</span>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
