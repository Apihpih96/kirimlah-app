import type { CountryCode, CurrencyCode, PayoutMethod } from "./config";

export type Lang = "en" | "ms" | "bn";

export interface User {
  name: string;
  phone: string;
  homeCountry: CountryCode;
  lang: Lang;
  pinHash: string; // PBKDF2-SHA256 of the 4-digit PIN (lib/pin.ts); the PIN itself is never stored
  pinSalt: string; // random per-user salt, hex
  /** @deprecated plain-text PIN from older prototype builds; migrated to pinHash on load, then removed. */
  pin?: string;
  customerCode: string; // shown to agents at top-up
  createdAt: number;
}

export interface Recipient {
  id: string;
  name: string;
  relation: string;
  country: CountryCode;
  payoutMethod: PayoutMethod;
  account: string; // e-wallet number or pickup phone
}

export type TransferStatus = "sending" | "arrived" | "failed";

export interface Transfer {
  id: string;
  recipientId: string;
  recipientName: string;
  country: CountryCode;
  currency: CurrencyCode;
  payoutMethod: PayoutMethod;
  account: string;
  amountMyr: number;
  feeMyr: number;
  totalMyr: number;
  receiveAmount: number;
  rusdAmount: string; // human decimal string
  savedVsAvgMyr: number;
  paymentHash: string;
  status: TransferStatus;
  createdAt: number;
  arrivedAt?: number;
  publicId: string;
}

export interface TopUp {
  id: string;
  amountMyr: number;
  agentName: string;
  createdAt: number;
}
