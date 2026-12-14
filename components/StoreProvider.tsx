"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lang, Recipient, TopUp, Transfer, User } from "@/lib/types";
import { translate, type DictKey } from "@/lib/i18n";
import { DEMO, CORRIDORS, type CountryCode } from "@/lib/config";
import { round2 } from "@/lib/money";
import { hashPin } from "@/lib/pin";

/**
 * Prototype state lives in localStorage (one device = one user).
 * TODO(prod): server-side ledger (Postgres) for balances; localStorage is NOT a wallet.
 */
const KEY = "kirimlah:v1";

export interface AppState {
  user: User | null;
  lang: Lang;
  balanceMyr: number;
  recipients: Recipient[];
  transfers: Transfer[];
  topups: TopUp[];
}

const EMPTY: AppState = { user: null, lang: "en", balanceMyr: 0, recipients: [], transfers: [], topups: [] };

interface Store extends AppState {
  hydrated: boolean;
  t: (key: DictKey, vars?: Record<string, string>) => string;
  setLang: (lang: Lang) => void;
  signUp: (u: Omit<User, "createdAt" | "customerCode">) => void;
  addRecipient: (r: Omit<Recipient, "id">) => Recipient;
  credit: (amountMyr: number, agentName: string) => void;
  addTransfer: (t: Transfer) => void;
  updateTransfer: (id: string, patch: Partial<Transfer>) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function seedRecipient(country: CountryCode): Omit<Recipient, "id"> {
  const c = CORRIDORS[country];
  const seed: Record<CountryCode, Omit<Recipient, "id">> = {
    BD: { name: "Amma", relation: "Mother", country: "BD", payoutMethod: c.defaultPayout, account: "+880 1712-345678" },
    ID: { name: "Ibu", relation: "Mother", country: "ID", payoutMethod: c.defaultPayout, account: "+62 812-3456-7890" },
    NP: { name: "Aama", relation: "Mother", country: "NP", payoutMethod: c.defaultPayout, account: "+977 980-1234567" },
  };
  return seed[country];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = { ...EMPTY, ...(JSON.parse(raw) as Partial<AppState>) };
        const legacyPin = saved.user?.pin;
        if (saved.user && legacyPin) {
          // Migrate older builds that kept the PIN in plain text: hash it, drop the original.
          const { pin: _drop, ...rest } = saved.user;
          void _drop;
          saved.user = { ...rest, pinHash: "", pinSalt: "" };
          hashPin(legacyPin).then(({ pinHash, pinSalt }) =>
            setState((s) => (s.user ? { ...s, user: { ...s.user, pinHash, pinSalt } } : s)),
          );
        }
        setState(saved);
      }
    } catch {
      /* corrupted storage -> start fresh */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, hydrated]);

  useEffect(() => {
    document.documentElement.lang = state.lang;
  }, [state.lang]);

  const setLang = useCallback((lang: Lang) => setState((s) => ({ ...s, lang, user: s.user ? { ...s.user, lang } : s.user })), []);

  const signUp = useCallback((u: Omit<User, "createdAt" | "customerCode">) => {
    const now = Date.now();
    const code = `KL-${Math.floor(1000 + Math.random() * 9000)}`;
    const rec: Recipient = { id: uid("rcp"), ...seedRecipient(u.homeCountry) };
    setState({
      ...EMPTY,
      lang: u.lang,
      user: { ...u, customerCode: code, createdAt: now },
      // Demo starter balance so the flow can be tried immediately (as if topped up at an agent).
      balanceMyr: DEMO.starterBalanceMyr,
      recipients: [rec],
      topups: [{ id: uid("top"), amountMyr: DEMO.starterBalanceMyr, agentName: "Kedai Runcit Ali Maju (demo)", createdAt: now }],
      transfers: [],
    });
  }, []);

  const addRecipient = useCallback((r: Omit<Recipient, "id">) => {
    const rec: Recipient = { ...r, id: uid("rcp") };
    setState((s) => ({ ...s, recipients: [...s.recipients, rec] }));
    return rec;
  }, []);

  const credit = useCallback((amountMyr: number, agentName: string) => {
    setState((s) => ({
      ...s,
      balanceMyr: round2(s.balanceMyr + amountMyr),
      topups: [{ id: uid("top"), amountMyr, agentName, createdAt: Date.now() }, ...s.topups],
    }));
  }, []);

  const addTransfer = useCallback((t: Transfer) => {
    setState((s) => ({ ...s, balanceMyr: round2(s.balanceMyr - t.totalMyr), transfers: [t, ...s.transfers] }));
  }, []);

  const updateTransfer = useCallback((id: string, patch: Partial<Transfer>) => {
    setState((s) => {
      const prev = s.transfers.find((x) => x.id === id);
      // refund on failure
      const refund = prev && prev.status !== "failed" && patch.status === "failed" ? prev.totalMyr : 0;
      return {
        ...s,
        balanceMyr: round2(s.balanceMyr + refund),
        transfers: s.transfers.map((x) => (x.id === id ? { ...x, ...patch } : x)),
      };
    });
  }, []);

  const reset = useCallback(() => {
    localStorage.removeItem(KEY);
    setState(EMPTY);
  }, []);

  const t = useCallback((key: DictKey, vars?: Record<string, string>) => translate(state.lang, key, vars), [state.lang]);

  const value = useMemo<Store>(
    () => ({ ...state, hydrated, t, setLang, signUp, addRecipient, credit, addTransfer, updateTransfer, reset }),
    [state, hydrated, t, setLang, signUp, addRecipient, credit, addTransfer, updateTransfer, reset],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside <StoreProvider>");
  return v;
}
