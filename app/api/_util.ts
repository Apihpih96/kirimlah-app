import { NextResponse } from "next/server";

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function errMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
