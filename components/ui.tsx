"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useStore } from "./StoreProvider";
import { IconBack, IconClock, IconHome, IconSend, IconStore, IconUsers } from "./icons";
import { LANGS } from "@/lib/i18n";
import { LogoMark, SongketBand } from "./motifs";
import type { TransferStatus } from "@/lib/types";

type Variant = "primary" | "secondary" | "ghost" | "sun";

export function Button({
  variant = "primary",
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    // teh-tarik amber, ink text: high contrast, warm, unmistakable
    primary:
      "bg-teh-400 text-ink shadow-press shadow-teh-600 hover:bg-teh-300 disabled:bg-cream-deep disabled:text-ink-mute disabled:shadow-none",
    secondary: "bg-white text-night border-2 border-night shadow-press shadow-night/20 hover:bg-night-50",
    ghost: "bg-transparent text-night hover:bg-night-50",
    sun: "bg-night text-cream shadow-press shadow-night-900 hover:bg-night-700",
  };
  return (
    <button
      className={`kl-press min-h-[56px] w-full rounded-2xl px-5 font-display text-lg font-bold tracking-tight focus:outline-none focus-visible:ring-4 focus-visible:ring-teh-200 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  const bg = /(^|\s)bg-/.test(className) ? "" : "bg-white";
  return <div className={`rounded-3xl p-4 shadow-card ring-1 ring-night/5 ${bg} ${className}`}>{children}</div>;
}

export function Logo({ light = false, size = 36 }: { light?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span className={`font-display text-[1.6rem] font-extrabold leading-none tracking-tight ${light ? "text-cream" : "text-night"}`}>
        Kirim<span className={light ? "text-teh-300" : "text-chili-500"}>Lah</span>
      </span>
    </span>
  );
}

export function TopBar({ title, back = true, right }: { title: string; back?: boolean | string; right?: ReactNode }) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 bg-cream/95 px-3 backdrop-blur-md">
      {back ? (
        <button
          aria-label="Back"
          onClick={() => (typeof back === "string" ? router.push(back) : router.back())}
          className="kl-press grid h-12 w-12 place-items-center rounded-full bg-white text-night shadow-card ring-1 ring-night/5"
        >
          <IconBack width={26} height={26} strokeWidth={2.4} />
        </button>
      ) : (
        <span className="w-2" />
      )}
      <h1 className="flex-1 truncate pl-1 font-display text-[1.4rem] font-extrabold tracking-tight text-night">{title}</h1>
      {right}
    </header>
  );
}

export function BottomNav() {
  const { t } = useStore();
  const path = usePathname();
  const items = [
    { href: "/home", label: t("home"), Icon: IconHome },
    { href: "/send", label: t("kirim"), Icon: IconSend },
    { href: "/recipients", label: t("recipients"), Icon: IconUsers },
    { href: "/history", label: t("history"), Icon: IconClock },
    { href: "/agent", label: t("agent"), Icon: IconStore },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md overflow-hidden rounded-t-3xl bg-night pb-[env(safe-area-inset-bottom)] shadow-lift">
      <SongketBand className="opacity-90" />
      <ul className="grid grid-cols-5 px-1">
        {items.map(({ href, label, Icon }) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[62px] flex-col items-center justify-center gap-1 text-[12px] font-bold ${
                  active ? "text-teh-300" : "text-night-100/80"
                }`}
              >
                <span className={`grid h-8 w-12 place-items-center rounded-full transition ${active ? "bg-teh-400 text-ink" : ""}`}>
                  <Icon width={22} height={22} strokeWidth={active ? 2.5 : 2} />
                </span>
                <span className="max-w-full truncate px-1">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Redirects to /welcome when no user is signed up (after localStorage hydration). */
export function RequireUser({ children }: { children: ReactNode }) {
  const { hydrated, user } = useStore();
  const router = useRouter();
  useEffect(() => {
    if (hydrated && !user) router.replace("/welcome");
  }, [hydrated, user, router]);
  if (!hydrated || !user) {
    return <div className="grid min-h-dvh place-items-center"><LogoMark size={56} className="kl-bob" /></div>;
  }
  return <>{children}</>;
}

export function LangSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useStore();
  return (
    <div
      className={`flex gap-0.5 rounded-full p-1 ${dark ? "bg-white/10 ring-1 ring-white/20 backdrop-blur" : "bg-white shadow-card ring-1 ring-night/5"}`}
      role="group"
      aria-label="Language"
    >
      {LANGS.map((l) => {
        const on = lang === l.code;
        return (
          <button
            key={l.code}
            onClick={() => setLang(l.code)}
            aria-pressed={on}
            className={`min-h-[36px] min-w-[42px] rounded-full px-2.5 text-sm font-bold transition ${
              on ? (dark ? "bg-teh-400 text-ink" : "bg-night text-cream") : dark ? "text-cream/85" : "text-ink-soft"
            }`}
          >
            {l.code === "en" ? "EN" : l.code === "ms" ? "BM" : "বাং"}
          </button>
        );
      })}
    </div>
  );
}

export function StatusPill({ status }: { status: TransferStatus }) {
  const { t } = useStore();
  const map = {
    sending: { cls: "bg-teh-100 text-teh-700", label: t("statusSending") },
    arrived: { cls: "bg-brand-100 text-brand-800", label: t("statusArrived") },
    failed: { cls: "bg-chili-50 text-chili-700", label: t("statusFailed") },
  } as const;
  const m = map[status];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${m.cls}`}>{m.label}</span>;
}

export function DemoNote({ children }: { children?: ReactNode }) {
  const { t } = useStore();
  return (
    <p className="mt-3 rounded-2xl border border-dashed border-teh-400 bg-teh-50 px-3 py-2 text-xs font-bold text-teh-700">
      {children ?? t("demoMode")}
    </p>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-base font-bold text-night">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-ink-mute">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full min-h-[56px] rounded-2xl border-2 border-night/10 bg-white px-4 text-lg font-semibold text-ink placeholder:text-ink-mute/60 transition focus:border-teh-400 focus:shadow-glow focus:outline-none";

export function timeAgo(ts: number, t: (k: "justNow" | "minutesAgo") => string): string {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return t("justNow");
  if (mins < 60) return `${mins} ${t("minutesAgo")}`;
  return new Date(ts).toLocaleString("en-MY", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function Screen({ children, nav = true }: { children: ReactNode; nav?: boolean }) {
  return (
    <RequireUser>
      <div className={nav ? "pb-28" : "pb-6"}>{children}</div>
      {nav && <BottomNav />}
    </RequireUser>
  );
}

export const LANG_LIST = LANGS;
