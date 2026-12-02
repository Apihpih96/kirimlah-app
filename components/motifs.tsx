import type { CSSProperties, SVGProps } from "react";

/**
 * KirimLah visual motifs — all inline SVG, no external assets.
 * Bunga raya (hibiscus, Malaysia's national flower) + songket geometry.
 */

const PETAL = "M0 0C-9-3-11-15-4-19.5C-1.5-21 1.5-21 4-19.5C11-15 9-3 0 0Z";

/** Five-petal bunga raya. `petal` and `core` colours are overridable. */
export function Hibiscus({
  size = 40,
  petal = "#d7263d",
  core = "#f5a93f",
  vein = "#8f1325",
  ...rest
}: { size?: number; petal?: string; core?: string; vein?: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="-24 -24 48 48" aria-hidden {...rest}>
      <g fill={petal}>
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d={PETAL} transform={`rotate(${a})`} />
        ))}
      </g>
      <g stroke={vein} strokeOpacity=".45" strokeWidth="1.2" strokeLinecap="round">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d="M0-3V-13" transform={`rotate(${a})`} />
        ))}
      </g>
      <circle r="4" fill={core} />
      <path d="M0 0 7-12" stroke={core} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="7.5" cy="-13" r="2" fill={core} />
    </svg>
  );
}

/** KirimLah mark: chili-red tile, paper plane taking off from a bunga raya, songket corner. */
export function LogoMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} role="img" aria-label="KirimLah">
      <defs>
        <linearGradient id="klm-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e8495c" />
          <stop offset="1" stopColor="#b81a30" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#klm-bg)" />
      {/* songket corner ornament */}
      <g fill="none" stroke="#ecc964" strokeOpacity=".55" strokeWidth="1.2">
        <path d="M48 6 42 0M48 14 34 0" />
        <path d="M0 40 8 48M0 32 16 48" strokeOpacity=".35" />
      </g>
      {/* trail */}
      <path d="M17 31C20 24 24 21 30 19" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2" strokeDasharray="0.1 4.2" strokeLinecap="round" />
      {/* bunga raya */}
      <g transform="translate(15 33) scale(.42)">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d={PETAL} fill="#f5a93f" transform={`rotate(${a})`} />
        ))}
        <circle r="5" fill="#fff4dc" />
      </g>
      {/* paper plane */}
      <g transform="translate(22.5 7.5) scale(.82)">
        <path d="M22 2 15 22l-4-9-9-4 20-7Z" fill="#fff" />
        <path d="M22 2 11 13" stroke="#b81a30" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Eight-point songket star (bintang), used as a slow-spinning halo. */
export function SongketStar({ size = 200, color = "#dfb03a", className = "", style }: { size?: number; color?: string; className?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" className={className} style={style} aria-hidden>
      <g fill="none" stroke={color} strokeWidth="1.2">
        <rect x="-30" y="-30" width="60" height="60" />
        <rect x="-30" y="-30" width="60" height="60" transform="rotate(45)" />
        <rect x="-19" y="-19" width="38" height="38" strokeOpacity=".7" />
        <rect x="-19" y="-19" width="38" height="38" transform="rotate(45)" strokeOpacity=".7" />
        <circle r="46" strokeDasharray="1 5" strokeLinecap="round" strokeWidth="2" />
      </g>
      <g fill={color}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M0-44 3-38 0-32-3-38Z" transform={`rotate(${a})`} />
        ))}
      </g>
    </svg>
  );
}

/** Songket band — a woven strip used as a card top border / divider. */
export function SongketBand({ className = "" }: { className?: string }) {
  return <div className={`kl-band w-full ${className}`} aria-hidden />;
}

/** Petal burst for the Sampai! moment. Pure CSS animation. */
export function PetalBurst({ count = 14 }: { count?: number }) {
  const colors = ["#d7263d", "#f5a93f", "#dfb03a", "#1f9455", "#e8495c"];
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {Array.from({ length: count }).map((_, i) => {
        const a = (360 / count) * i;
        const d = i % 2 ? -104 : -78;
        const color = colors[i % colors.length];
        return (
          <span
            key={i}
            className="kl-petal"
            style={{ "--a": `${a}deg`, "--d": `${d}px`, animationDelay: `${(i % 3) * 60}ms` } as CSSProperties}
          >
            {i % 3 === 0 ? (
              <svg viewBox="-12 -22 24 24" width="14" height="14"><path d={PETAL} fill={color} /></svg>
            ) : (
              <svg viewBox="0 0 10 10" width="12" height="12"><path d="M5 0 10 5 5 10 0 5Z" fill={color} /></svg>
            )}
          </span>
        );
      })}
    </div>
  );
}
