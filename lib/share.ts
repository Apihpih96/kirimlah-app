import type { CountryCode, CurrencyCode, PayoutMethod } from "./config";

/**
 * The recipient link (/r/[id]) has to work on the family's phone, which has no
 * access to the sender's localStorage. So the prototype packs a minimal,
 * non-sensitive receipt into the URL itself (base64url JSON).
 * TODO(prod): replace with an opaque server-side transfer id + DB lookup.
 */
export interface PublicReceipt {
  s: string; // sender first name
  a: number; // amount in RM
  r: number; // amount received, local currency
  c: CurrencyCode;
  k: CountryCode;
  n: string; // recipient first name
  m: PayoutMethod;
  t: number; // arrived at (ms)
  h: string; // short payment reference
}

function toB64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeReceipt(r: PublicReceipt): string {
  return toB64Url(JSON.stringify(r));
}

export function decodeReceipt(id: string): PublicReceipt | null {
  try {
    const r = JSON.parse(fromB64Url(decodeURIComponent(id))) as PublicReceipt;
    if (!Number.isFinite(r.a) || !Number.isFinite(r.r) || r.a <= 0 || r.r < 0 || !r.c || typeof r.n !== "string" || !r.n) return null;
    if ([r.s, r.n, r.m, r.h].some((v) => typeof v === "string" && v.length > 40)) return null;
    return r;
  } catch {
    return null;
  }
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

/** Short human reference for a payment (last 8 hex chars of the payment hash; first chars of mock hashes are a timestamp). */
export function paymentRef(hash?: string): string {
  return hash ? `KL-${hash.slice(-8).toUpperCase()}` : "KL-00000000";
}
