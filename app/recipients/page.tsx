"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { Button, Card, Field, Screen, TopBar, inputCls } from "@/components/ui";
import { IconPlus, IconSend } from "@/components/icons";
import { CORRIDORS, type CountryCode, type PayoutMethod } from "@/lib/config";

const PHONE_HINT: Record<CountryCode, string> = {
  BD: "+880 17xx-xxxxxx",
  ID: "+62 812-xxxx-xxxx",
  NP: "+977 98x-xxxxxxx",
};

export default function Recipients() {
  return (
    <Screen>
      <RecipientsInner />
    </Screen>
  );
}

function RecipientsInner() {
  const { t, user, recipients, addRecipient } = useStore();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [country, setCountry] = useState<CountryCode>(user?.homeCountry ?? "BD");
  const [method, setMethod] = useState<PayoutMethod>(CORRIDORS[user?.homeCountry ?? "BD"].defaultPayout);
  const [account, setAccount] = useState("");

  const valid = name.trim().length > 1 && account.replace(/\D/g, "").length >= 7;
  const chip = (on: boolean) =>
    `kl-press min-h-[56px] rounded-2xl border-2 px-1 text-sm font-bold ${
      on ? "border-teh-400 bg-teh-50 text-night shadow-glow" : "border-night/10 bg-white text-ink-soft"
    }`;

  return (
    <>
      <TopBar
        title={t("recipients")}
        back="/home"
        right={
          !adding && (
            <button
              onClick={() => setAdding(true)}
              aria-label={t("addRecipient")}
              className="kl-press grid h-12 w-12 place-items-center rounded-full bg-chili-500 text-white shadow-press shadow-chili-700"
            >
              <IconPlus strokeWidth={2.6} />
            </button>
          )
        }
      />
      <div className="space-y-3 px-4">
        {adding && (
          <Card className="kl-rise">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!valid) return;
                addRecipient({ name: name.trim(), relation: relation.trim() || "Family", country, payoutMethod: method, account: account.trim() });
                setAdding(false);
                setName("");
                setRelation("");
                setAccount("");
              }}
            >
              <h2 className="font-display text-xl font-extrabold tracking-tight text-night">{t("addRecipient")}</h2>
              <Field label={t("name")}>
                <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Rina Begum" autoFocus />
              </Field>
              <Field label={t("relation")}>
                <input className={inputCls} value={relation} onChange={(e) => setRelation(e.target.value)} placeholder="Sister" />
              </Field>
              <fieldset>
                <legend className="mb-1.5 text-base font-bold text-night">{t("country")}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(CORRIDORS) as CountryCode[]).map((c) => (
                    <button
                      type="button"
                      key={c}
                      aria-pressed={country === c}
                      onClick={() => {
                        setCountry(c);
                        setMethod(CORRIDORS[c].defaultPayout);
                      }}
                      className={chip(country === c)}
                    >
                      {CORRIDORS[c].flag} {CORRIDORS[c].currency}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-1.5 text-base font-bold text-night">{t("payoutMethod")}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {CORRIDORS[country].payoutMethods.map((m) => (
                    <button type="button" key={m} aria-pressed={method === m} onClick={() => setMethod(m)} className={chip(method === m)}>
                      {m}
                    </button>
                  ))}
                </div>
              </fieldset>
              <Field label={t("walletNumber")}>
                <input className={inputCls} inputMode="tel" value={account} onChange={(e) => setAccount(e.target.value)} placeholder={PHONE_HINT[country]} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="secondary" onClick={() => setAdding(false)}>
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={!valid}>
                  {t("save")}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {recipients.map((r) => (
          <div key={r.id} className="flex items-center gap-3 rounded-3xl bg-white p-3 pl-4 shadow-card ring-1 ring-night/5">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-teh-50 text-2xl ring-1 ring-teh-200">{CORRIDORS[r.country].flag}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-lg font-extrabold tracking-tight text-night">{r.name}</span>
              <span className="block truncate text-sm text-ink-mute">
                {r.relation} · {r.payoutMethod}
              </span>
              <span className="block truncate font-mono text-xs text-ink-mute">{r.account}</span>
            </span>
            <Link
              href={`/send?to=${r.id}`}
              aria-label={`${t("kirim")} ${r.name}`}
              className="kl-press grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-teh-400 text-ink shadow-press shadow-teh-600"
            >
              <IconSend strokeWidth={2.4} />
            </Link>
          </div>
        ))}

        {!adding && (
          <Button variant="secondary" onClick={() => setAdding(true)}>
            + {t("addRecipient")}
          </Button>
        )}
        <p className="px-1 text-xs text-ink-mute">{t("payoutsMocked")}</p>
      </div>
    </>
  );
}
