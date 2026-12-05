import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 bg-cream px-6 text-center text-ink">
      <p className="text-6xl font-extrabold text-night">404</p>
      <h1 className="text-xl font-bold text-ink">This page went missing</h1>
      <p className="text-sm text-ink-mute">The link may be old or mistyped.</p>
      <Link href="/" className="mt-2 rounded-2xl bg-night px-6 py-3 font-bold text-white">
        Back to KirimLah
      </Link>
    </main>
  );
}
