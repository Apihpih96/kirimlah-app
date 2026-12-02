"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import { LogoMark, SongketStar } from "@/components/motifs";

export default function Index() {
  const { hydrated, user } = useStore();
  const router = useRouter();
  useEffect(() => {
    if (hydrated) router.replace(user ? "/home" : "/welcome");
  }, [hydrated, user, router]);
  return (
    <div className="kl-night relative grid min-h-dvh place-items-center overflow-hidden">
      <SongketStar size={320} className="kl-spin-slower pointer-events-none absolute opacity-30" />
      <div className="relative flex flex-col items-center gap-4">
        <LogoMark size={72} className="kl-bob" />
        <span className="font-display text-[2rem] font-extrabold leading-none tracking-tight text-cream">
          Kirim<span className="text-teh-300">Lah</span>
        </span>
      </div>
    </div>
  );
}
