"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "./StoreProvider";
import { SongketBand } from "./motifs";
import { verifyPin } from "@/lib/pin";

export function PinSheet({
  open,
  onClose,
  onSuccess,
  busy,
  summary,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  busy?: boolean;
  summary?: React.ReactNode;
}) {
  const { t, user } = useStore();
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(0);
  const submitted = useRef(false);

  useEffect(() => {
    if (!open) {
      setPin("");
      setError(false);
      submitted.current = false;
    }
  }, [open]);

  const onSuccessRef = useRef(onSuccess);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    if (pin.length !== 4 || submitted.current) return;
    let cancelled = false;
    let h: ReturnType<typeof setTimeout> | undefined;
    const hash = user?.pinHash;
    const salt = user?.pinSalt;
    (hash && salt ? verifyPin(pin, hash, salt) : Promise.resolve(false)).then((ok) => {
      if (cancelled || submitted.current) return;
      if (ok) {
        submitted.current = true;
        onSuccessRef.current();
        return;
      }
      setError(true);
      setShake((n) => n + 1);
      h = setTimeout(() => setPin(""), 350);
    });
    return () => {
      cancelled = true;
      if (h) clearTimeout(h);
    };
  }, [pin, user?.pinHash, user?.pinSalt]);

  const press = useCallback(
    (d: string) => {
      if (busy || submitted.current) return;
      setError(false);
      setPin((p) => (p.length < 4 ? p + d : p));
    },
    [busy],
  );
  const del = useCallback(() => {
    if (busy || submitted.current) return;
    setPin((p) => p.slice(0, -1));
  }, [busy]);

  // Physical keyboard support (desktop demos)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") del();
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, press, del, onClose]);

  if (!open) return null;

  const key =
    "kl-press min-h-[60px] rounded-2xl bg-white font-display text-[1.7rem] font-extrabold text-night shadow-press shadow-night/10 ring-1 ring-night/5 disabled:opacity-50";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-night-900/60 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={t("enterPin")}>
      <div className="kl-rise w-full max-w-md overflow-hidden rounded-t-[2rem] bg-cream shadow-lift">
        <SongketBand />
        <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-night/15" />
          <h2 className="text-center font-display text-2xl font-extrabold tracking-tight text-night">{t("enterPin")}</h2>
          {summary && <div className="mt-1 text-center text-base text-ink-soft">{summary}</div>}
          <div key={shake} className={`my-5 flex justify-center gap-4 ${error ? "kl-shake" : ""}`} aria-live="polite">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-5 w-5 rounded-full border-2 transition ${
                  error ? "border-chili-500 bg-chili-500" : i < pin.length ? "scale-110 border-night bg-teh-400" : "border-night/30 bg-white"
                }`}
              />
            ))}
          </div>
          <p className={`h-6 text-center text-sm font-bold ${error ? "text-chili-600" : "text-night"}`} role="status">
            {error ? t("wrongPin") : busy ? t("sending") : ""}
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2.5">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button key={d} onClick={() => press(d)} disabled={busy} className={key}>
                {d}
              </button>
            ))}
            <button onClick={onClose} disabled={busy} className="min-h-[60px] rounded-2xl text-base font-bold text-ink-soft disabled:opacity-50">
              {t("cancel")}
            </button>
            <button onClick={() => press("0")} disabled={busy} className={key}>
              0
            </button>
            <button onClick={del} disabled={busy} aria-label="Delete" className="min-h-[60px] rounded-2xl text-2xl font-bold text-ink-soft disabled:opacity-50">
              ⌫
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
