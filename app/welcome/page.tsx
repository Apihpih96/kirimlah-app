"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import { Button, Field, LangSwitcher, Logo, inputCls } from "@/components/ui";
import { CORRIDORS, DEMO, type CountryCode } from "@/lib/config";
import { LANGS } from "@/lib/i18n";
import { IconBolt, IconGlobe, IconWallet } from "@/components/icons";
import { Hibiscus, SongketStar } from "@/components/motifs";
import { hashPin } from "@/lib/pin";

type Step = "intro" | "phone" | "otp" | "profile";

export default function Welcome() {
  const { t, lang, setLang, signUp } = useStore();
  const router = useRouter();
  const [step, setStep] = useState<Step>("intro");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryCode>("BD");
  const [pin, setPin] = useState("");

  // Accept local format too ("012-345 6789"): drop a leading trunk 0 after +60.
  const phoneDigits = phone.replace(/\D/g, "").replace(/^0/, "");
  const phoneOk = /^1\d{8,9}$/.test(phoneDigits);

  const [saving, setSaving] = useState(false);

  async function finish() {
    if (saving) return;
    setSaving(true);
    const { pinHash, pinSalt } = await hashPin(pin);
    signUp({ name: name.trim(), phone: `+60${phoneDigits}`, homeCountry: country, lang, pinHash, pinSalt });
    router.replace("/home");
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex items-center justify-between gap-2 px-5 pt-5">
        <Logo />
        <LangSwitcher />
      </div>

      {step === "intro" && (
        <div className="flex flex-1 flex-col px-5 pb-8 pt-6">
          <div className="kl-night kl-rise relative overflow-hidden rounded-4xl p-6 pb-7 text-cream shadow-lift">
            <SongketStar size={240} className="kl-spin-slower pointer-events-none absolute -right-24 -top-24 opacity-25" />
            <Hibiscus size={112} className="kl-bob pointer-events-none absolute -bottom-9 -right-7 drop-shadow-[0_8px_20px_rgba(215,38,61,.45)]" />
            <p className="relative inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-teh-200 ring-1 ring-white/15">
              {t("introKicker")}
            </p>
            <h1 className="relative mt-5 max-w-[12ch] pr-2 font-display text-[2.2rem] min-[380px]:text-[2.35rem] font-extrabold leading-[1.02] tracking-tight">
              {t("tagline")}
            </h1>
            <p className="relative mt-4 pr-20 font-display text-xl font-bold text-teh-300">RM → ৳ · Rp · Rs</p>
          </div>

          <ul className="kl-rise-2 mt-5 grid gap-2.5">
            {[
              { Icon: IconBolt, text: "bKash · DANA · eSewa", tone: "bg-chili-500 text-white" },
              { Icon: IconWallet, text: t("arrives"), tone: "bg-teh-400 text-ink" },
              { Icon: IconGlobe, text: "English · BM · বাংলা", tone: "bg-brand-600 text-white" },
            ].map(({ Icon, text, tone }) => (
              <li key={text} className="flex min-h-[60px] items-center gap-3 rounded-2xl bg-white px-3 shadow-card ring-1 ring-night/5">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
                  <Icon width={22} height={22} strokeWidth={2.4} />
                </span>
                <span className="text-base font-bold text-night">{text}</span>
              </li>
            ))}
          </ul>

          <div className="kl-rise-3 mt-auto pt-6">
            <Button onClick={() => setStep("phone")}>{t("getStarted")} →</Button>
            <p className="mt-3 text-center text-xs font-semibold text-ink-mute">{t("demoMode")}</p>
          </div>
        </div>
      )}

      {step === "phone" && (
        <form
          className="flex flex-1 flex-col gap-5 px-5 pb-8 pt-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (phoneOk) setStep("otp");
          }}
        >
          <Field label={t("phoneLabel")}>
            <div className="flex gap-2">
              <span className={`grid w-24 shrink-0 min-h-[56px] rounded-2xl border-2 border-night/10 bg-white text-lg font-semibold place-items-center`}>🇲🇾 +60</span>
              <input
                className={inputCls}
                inputMode="tel"
                autoFocus
                placeholder={t("phonePlaceholder")}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </Field>
          <div className="mt-auto grid gap-3">
            <Button type="submit" disabled={!phoneOk}>{t("sendCode")}</Button>
            <Button type="button" variant="ghost" onClick={() => setStep("intro")}>{t("back")}</Button>
          </div>
        </form>
      )}

      {step === "otp" && (
        <form
          className="flex flex-1 flex-col gap-5 px-5 pb-8 pt-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (otp.length === 6) setStep("profile");
          }}
        >
          <p className="text-base text-ink-soft">
            {t("otpSent")} <b className="text-ink">+60 {phoneDigits}</b>
          </p>
          <Field label={t("otpLabel")} hint={<>{t("otpDemo")} <b>{DEMO.otpHint}</b></>}>
            <input
              className={`${inputCls} text-center text-3xl tracking-[0.5em]`}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </Field>
          <div className="mt-auto grid gap-3">
            <Button type="submit" disabled={otp.length !== 6}>{t("verify")}</Button>
            <Button type="button" variant="ghost" onClick={() => setStep("phone")}>{t("back")}</Button>
          </div>
        </form>
      )}

      {step === "profile" && (
        <form
          className="flex flex-1 flex-col gap-5 px-5 pb-8 pt-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim() && pin.length === 4) finish();
          }}
        >
          <Field label={t("yourName")}>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Adi Rahman" autoFocus />
          </Field>

          <fieldset>
            <legend className="mb-1.5 text-base font-bold text-night">{t("homeCountry")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(CORRIDORS) as CountryCode[]).map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setCountry(c)}
                  className={`flex min-h-[72px] flex-col items-center justify-center kl-press rounded-2xl border-2 text-sm font-bold ${
                    country === c ? "border-teh-400 bg-teh-50 text-night shadow-glow" : "border-night/10 bg-white text-ink-soft"
                  }`}
                >
                  <span className="text-2xl">{CORRIDORS[c].flag}</span>
                  {CORRIDORS[c].countryName}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-1.5 text-base font-bold text-night">{t("language")}</legend>
            <div className="grid grid-cols-3 gap-2">
              {LANGS.map((l) => (
                <button
                  type="button"
                  key={l.code}
                  onClick={() => setLang(l.code)}
                  className={`min-h-[56px] kl-press rounded-2xl border-2 text-sm font-bold ${
                    lang === l.code ? "border-teh-400 bg-teh-50 text-night shadow-glow" : "border-night/10 bg-white text-ink-soft"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </fieldset>

          <Field label={t("createPin")} hint={t("pinHelp")}>
            <input
              className={`${inputCls} text-center text-3xl tracking-[0.6em]`}
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            />
          </Field>

          <div className="mt-auto pt-2">
            <Button type="submit" disabled={saving || !name.trim() || pin.length !== 4}>{t("continue")}</Button>
          </div>
        </form>
      )}
    </div>
  );
}
