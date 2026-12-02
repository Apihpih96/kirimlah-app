import { RUSD_DECIMALS, type CurrencyCode } from "./config";

export function fmtMyr(n: number): string {
  return `RM${n.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const SYMBOLS: Record<CurrencyCode, string> = { BDT: "৳", IDR: "Rp", NPR: "Rs" };

export function fmtLocal(n: number, currency: CurrencyCode): string {
  const decimals = currency === "IDR" ? 0 : 2;
  const s = n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${SYMBOLS[currency]} ${s}`;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Human RUSD amount (e.g. 71.0948) -> raw base units bigint (8 decimals). */
export function rusdToBaseUnits(amount: number): bigint {
  const fixed = amount.toFixed(RUSD_DECIMALS);
  const [whole, frac = ""] = fixed.split(".");
  return BigInt(whole) * 10n ** BigInt(RUSD_DECIMALS) + BigInt(frac.padEnd(RUSD_DECIMALS, "0"));
}

export function baseUnitsToRusd(units: bigint): string {
  const base = 10n ** BigInt(RUSD_DECIMALS);
  const whole = units / base;
  const frac = (units % base).toString().padStart(RUSD_DECIMALS, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}

/** Fiber JSON-RPC encodes numbers as 0x-prefixed hex strings. */
export function toHex(n: bigint | number): string {
  return "0x" + BigInt(n).toString(16);
}

export function fromHex(h: string): bigint {
  return BigInt(h);
}
