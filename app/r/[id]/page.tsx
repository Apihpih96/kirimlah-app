import type { Metadata } from "next";
import { decodeReceipt, type PublicReceipt } from "@/lib/share";
import { CORRIDORS } from "@/lib/config";
import { fmtLocal, fmtMyr } from "@/lib/money";
import { Hibiscus, LogoMark, SongketBand, SongketStar } from "@/components/motifs";

/**
 * Public page for the family. No login, no app install, no crypto words.
 * Works on any phone because the (non-sensitive) receipt is in the URL.
 * TODO(prod): opaque id -> server lookup; show live status from cash-out agent (get_invoice == Paid).
 */
type Props = { params: Promise<{ id: string }> };

/** Decode + check the corridor fields too, so a hand-edited link can't render "undefined" amounts. */
function load(id: string): PublicReceipt | null {
  const r = decodeReceipt(id);
  if (!r || !CORRIDORS[r.k] || CORRIDORS[r.k].currency !== r.c || !Number.isFinite(r.t)) return null;
  if (typeof r.s !== "string" || typeof r.m !== "string" || typeof r.h !== "string") return null;
  return r;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = load((await params).id);
  if (!r) return { title: "KirimLah" };
  const title = `${fmtMyr(r.a)} from ${r.s} has arrived 🎉`;
  return { title, description: `${fmtLocal(r.r, r.c)} sent to your ${r.m}.`, openGraph: { title } };
}

const TZ: Record<string, { tz: string; label: string }> = {
  BD: { tz: "Asia/Dhaka", label: "Bangladesh" },
  ID: { tz: "Asia/Jakarta", label: "Jakarta" },
  NP: { tz: "Asia/Kathmandu", label: "Nepal" },
};

const GREETING: Record<string, { hello: string; line: (s: string, m: string) => string }> = {
  BD: { hello: "আসসালামু আলাইকুম", line: (s, m) => `${s} আপনাকে টাকা পাঠিয়েছেন। টাকা আপনার ${m}-এ পৌঁছে গেছে।` },
  ID: { hello: "Halo", line: (s, m) => `${s} mengirim uang untuk Anda. Uang sudah masuk ke ${m} Anda.` },
  NP: { hello: "नमस्ते", line: (s, m) => `${s} ले तपाईंलाई पैसा पठाउनुभएको छ। पैसा तपाईंको ${m} मा पुगेको छ।` },
};

function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={36} />
      <span className="font-display text-[1.6rem] font-extrabold leading-none tracking-tight text-cream">
        Kirim<span className="text-teh-300">Lah</span>
      </span>
    </span>
  );
}

export default async function RecipientPage({ params }: Props) {
  const r = load((await params).id);
  if (!r) {
    return (
      <div className="kl-night flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center text-cream">
        <Wordmark />
        <p className="text-lg font-bold">This link is not valid.</p>
      </div>
    );
  }
  const c = CORRIDORS[r.k];
  const g = GREETING[r.k];
  const pickup = r.m === "Agent pickup";
  const zone = TZ[r.k] ?? TZ.BD;

  return (
    <div className="flex min-h-dvh flex-col pb-8">
      <section className="kl-night relative overflow-hidden rounded-b-4xl px-5 pb-8 pt-5 text-center text-cream shadow-lift">
        <SongketStar size={300} className="kl-spin-slower pointer-events-none absolute -right-28 -top-28 opacity-20" />
        <Hibiscus size={120} className="pointer-events-none absolute -bottom-8 -left-8 opacity-30" petal="#f5a93f" core="#fcc06a" vein="#8a500a" />
        <div className="relative flex justify-start">
          <Wordmark />
        </div>

        <div className="relative mt-7 flex justify-center">
          <span className="kl-pop grid h-20 w-20 place-items-center rounded-full bg-cream text-4xl shadow-lift ring-4 ring-gold-300/70">{c.flag}</span>
        </div>
        <p className="relative mt-4 text-lg font-semibold text-teh-200">
          {g?.hello}, {r.n}
        </p>
        <h1 className="relative mx-auto mt-2 max-w-[18ch] font-display text-[1.85rem] font-extrabold leading-[1.1] tracking-tight">
          {fmtMyr(r.a)} from {r.s} has arrived {pickup ? "for pickup" : `in your ${r.m}`}
        </h1>
        <p className="relative mt-5 font-display text-[2.7rem] font-extrabold leading-none tracking-tight text-teh-300">{fmtLocal(r.r, r.c)}</p>
      </section>

      <div className="px-5">
        {g && <p className="mt-6 text-center text-xl font-semibold leading-relaxed text-night">{g.line(r.s, r.m)}</p>}

        <div className="mt-6 overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-night/5">
          <SongketBand />
          <div className="divide-y divide-dashed divide-night/10 px-4 py-1 text-base">
            <div className="flex justify-between gap-4 py-2.5">
              <span className="shrink-0 text-ink-soft">{pickup ? "Collect at" : "Sent to"}</span>
              <span className="text-right font-bold text-night">{pickup ? "Any KirimLah agent (show this page)" : r.m}</span>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <span className="shrink-0 text-ink-soft">Time</span>
              <span className="text-right font-bold text-night">
                {new Date(r.t).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: zone.tz })}
              </span>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <span className="shrink-0 text-ink-soft">Ref</span>
              <span className="font-mono font-bold text-night">KL-{r.h.toUpperCase()}</span>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-auto px-5 pt-8 text-center text-xs text-ink-mute">Prototype demo — no real money was moved. Time shown in {zone.label} time.</p>
    </div>
  );
}
