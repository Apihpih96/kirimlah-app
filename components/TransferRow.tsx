"use client";

import Link from "next/link";
import type { Transfer } from "@/lib/types";
import { CORRIDORS } from "@/lib/config";
import { fmtLocal, fmtMyr } from "@/lib/money";
import { StatusPill, timeAgo } from "./ui";
import { useStore } from "./StoreProvider";

export function TransferRow({ tr }: { tr: Transfer }) {
  const { t } = useStore();
  return (
    <Link href={`/transfer/${tr.id}`} className="kl-press flex min-h-[72px] items-center gap-3 rounded-2xl px-2 py-2 hover:bg-cream">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-teh-50 text-xl ring-1 ring-teh-200">{CORRIDORS[tr.country].flag}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-bold text-night">{tr.recipientName}</span>
        <span className="block truncate text-sm text-ink-mute">
          {tr.payoutMethod} · {timeAgo(tr.createdAt, t)}
        </span>
      </span>
      <span className="text-right">
        <span className="block font-display text-base font-extrabold text-night">{fmtMyr(tr.amountMyr)}</span>
        <span className="block text-xs font-semibold text-ink-mute">{fmtLocal(tr.receiveAmount, tr.currency)}</span>
        <span className="mt-0.5 inline-block"><StatusPill status={tr.status} /></span>
      </span>
    </Link>
  );
}
