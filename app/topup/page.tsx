"use client";

import { useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { Button, Card, DemoNote, Screen, TopBar } from "@/components/ui";
import { FakeQr } from "@/components/FakeQr";
import { IconCheck, IconStore } from "@/components/icons";
import { SongketBand } from "@/components/motifs";
import { MOCK_AGENTS } from "@/lib/agents";
import { fmtMyr } from "@/lib/money";

const AMOUNTS = [100, 300, 500];

export default function TopUp() {
  return (
    <Screen>
      <TopUpInner />
    </Screen>
  );
}

function TopUpInner() {
  const { t, user, credit, balanceMyr } = useStore();
  const [amount, setAmount] = useState(300);
  const [done, setDone] = useState<number | null>(null);
  if (!user) return null;

  return (
    <>
      <TopBar title={t("topUpTitle")} back="/home" />
      <div className="space-y-4 px-4">
        <section className="kl-night relative overflow-hidden rounded-3xl text-center text-cream shadow-lift">
          <div className="px-5 pb-5 pt-5">
            <p className="text-base font-semibold text-cream/85">{t("topUpHelp")}</p>
            <div className="mx-auto mt-4 w-fit rounded-3xl bg-cream p-3 shadow-lift ring-4 ring-teh-400">
              <FakeQr value={user.customerCode} size={188} />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-gold-300">{t("yourCode")}</p>
            <p className="font-display text-[2.4rem] font-extrabold leading-tight tracking-[0.12em] text-teh-300">{user.customerCode}</p>
          </div>
          <SongketBand />
        </section>

        <Card>
          <h2 className="mb-1 px-1 font-display text-xl font-extrabold tracking-tight text-night">{t("nearbyAgents")}</h2>
          <ul className="divide-y divide-dashed divide-night/10">
            {MOCK_AGENTS.map((a) => (
              <li key={a.id} className="flex min-h-[64px] items-center gap-3 px-1 py-2">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-chili-50 text-chili-600">
                  <IconStore width={22} height={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-night">{a.name}</span>
                  <span className="block truncate text-sm text-ink-mute">
                    {a.area} · {a.open}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-teh-50 px-2.5 py-1 text-sm font-bold text-teh-700 ring-1 ring-teh-200">{a.distance}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 px-1 text-sm font-semibold text-ink-mute">{t("orDuitNow")} (mock)</p>
        </Card>

        <div className="rounded-3xl border-2 border-dashed border-teh-400 bg-teh-50/80 p-4">
          <p className="mb-2 text-sm font-bold text-teh-700">{t("simulateCredit")}</p>
          <div className="mb-3 grid grid-cols-3 gap-2">
            {AMOUNTS.map((a) => (
              <button
                key={a}
                onClick={() => setAmount(a)}
                aria-pressed={amount === a}
                className={`kl-press min-h-[52px] rounded-2xl border-2 font-display text-lg font-extrabold ${
                  amount === a ? "border-night bg-night text-cream" : "border-night/10 bg-white text-night"
                }`}
              >
                RM{a}
              </button>
            ))}
          </div>
          <Button
            variant="sun"
            onClick={() => {
              credit(amount, MOCK_AGENTS[1].name);
              setDone(amount);
            }}
          >
            + {fmtMyr(amount)}
          </Button>
          {done !== null && (
            <p key={balanceMyr} className="kl-pop mt-3 flex items-start gap-2 rounded-2xl bg-brand-50 p-3 font-bold text-brand-800 ring-1 ring-brand-200" role="status">
              <IconCheck className="shrink-0" />
              <span>
                {fmtMyr(done)} {t("credited")} → {fmtMyr(balanceMyr)}
              </span>
            </p>
          )}
        </div>
        <DemoNote />
      </div>
    </>
  );
}
