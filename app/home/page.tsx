"use client";

import Link from "next/link";
import { useStore } from "@/components/StoreProvider";
import { Card, LangSwitcher, Logo, Screen } from "@/components/ui";
import { TransferRow } from "@/components/TransferRow";
import { IconPlus, IconSend, IconUsers } from "@/components/icons";
import { Hibiscus } from "@/components/motifs";
import { CORRIDORS, MOCK_MYR_TO_USD } from "@/lib/config";
import { fmtLocal, fmtMyr, round2 } from "@/lib/money";
import { firstName } from "@/lib/share";

export default function Home() {
  return (
    <Screen>
      <HomeInner />
    </Screen>
  );
}

function HomeInner() {
  const { t, user, balanceMyr, transfers, reset } = useStore();
  if (!user) return null;
  const c = CORRIDORS[user.homeCountry];
  const approxLocal = balanceMyr * MOCK_MYR_TO_USD * c.mockUsdToLocal;
  const saved = round2(transfers.filter((x) => x.status === "arrived").reduce((s, x) => s + Math.max(0, x.savedVsAvgMyr), 0));

  return (
    <>
      <section className="kl-night relative overflow-hidden rounded-b-4xl px-5 pb-6 pt-5 text-cream shadow-lift">
        <Hibiscus size={150} className="pointer-events-none absolute -right-10 top-24 opacity-25" petal="#f5a93f" core="#fcc06a" vein="#8a500a" />
        <div className="relative flex items-center justify-between gap-2">
          <Logo light size={34} />
          <LangSwitcher dark />
        </div>
        <p className="relative mt-6 text-lg font-semibold text-cream/90">
          {t("hello")}, <span className="font-display font-extrabold text-teh-300">{firstName(user.name)}</span> 👋
        </p>
        <p className="relative mt-4 text-xs font-bold uppercase tracking-[0.16em] text-gold-300">{t("balance")}</p>
        <p className="relative font-display text-[2.9rem] font-extrabold leading-[1.05] tracking-tight">{fmtMyr(balanceMyr)}</p>
        <p className="relative mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-base font-semibold text-cream ring-1 ring-white/15">
          ≈ {fmtLocal(approxLocal, c.currency)} {c.flag}
        </p>

        <div className="relative mt-6 grid grid-cols-[1fr_auto] gap-3">
          <Link
            href="/send"
            className="kl-press flex min-h-[64px] items-center justify-center gap-3 rounded-2xl bg-teh-400 font-display text-[1.35rem] font-extrabold text-ink shadow-press shadow-teh-600"
          >
            <IconSend width={26} height={26} strokeWidth={2.5} /> {t("kirim")}
          </Link>
          <Link
            href="/topup"
            className="kl-press flex min-h-[64px] items-center gap-2 rounded-2xl bg-white/10 px-4 text-base font-bold text-cream ring-2 ring-white/40 backdrop-blur"
          >
            <IconPlus /> {t("topUp")}
          </Link>
        </div>
      </section>

      <div className="space-y-4 px-4 pt-5">
        {saved > 0 && (
          <div className="kl-rise relative flex items-center gap-3 overflow-hidden rounded-3xl bg-brand-600 p-4 text-white shadow-card">
            <div className="kl-songket absolute inset-0 opacity-60" aria-hidden />
            <Hibiscus size={44} className="relative shrink-0" petal="#fcc06a" core="#fff4dc" vein="#8a500a" />
            <span className="relative min-w-0 flex-1">
              <span className="block text-sm font-bold text-brand-50">{t("saveCount")}</span>
              <span className="block text-xs font-semibold leading-snug text-brand-100">{t("savedNudge")}</span>
            </span>
            <span className="relative font-display text-2xl font-extrabold text-teh-200">{fmtMyr(saved)}</span>
          </div>
        )}

        <Card>
          <div className="mb-1 flex items-center justify-between px-2">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-night">{t("recent")}</h2>
            {transfers.length > 0 && (
              <Link href="/history" className="min-h-[44px] content-center rounded-full px-3 text-sm font-bold text-chili-600">
                {t("seeAll")} →
              </Link>
            )}
          </div>
          {transfers.length === 0 ? (
            <p className="px-2 py-4 text-base text-ink-mute">{t("noTransfers")}</p>
          ) : (
            transfers.slice(0, 3).map((tr) => <TransferRow key={tr.id} tr={tr} />)
          )}
        </Card>

        <Link href="/recipients" className="kl-press flex min-h-[68px] items-center gap-3 rounded-3xl bg-white px-4 shadow-card ring-1 ring-night/5">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-chili-50 text-chili-600">
            <IconUsers />
          </span>
          <span className="flex-1 text-base font-bold text-night">{t("recipients")}</span>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-cream text-lg font-bold text-night">›</span>
        </Link>

        <button onClick={reset} className="mx-auto block min-h-[44px] text-sm font-semibold text-ink-mute underline underline-offset-4">
          {t("signOut")}
        </button>
      </div>
    </>
  );
}
