// Hand-drawn SVG stickers. Each one has a white die-cut edge and a soft shadow (see styles/stickers.css),
// so they read as stickers slapped onto the paper, not as icons.
import "../styles/stickers.css";
import type { CSSProperties, ReactNode } from "react";

const INK = "#1b1915";
const RED = "#a8321d";
const GOLD = "#d9a43a";
const PAPER = "#f5efe3";

function Sticker({ children, tilt = 0, size = 96, className = "", label, style }: { children: ReactNode; tilt?: number; size?: number; className?: string; label?: string; style?: CSSProperties }) {
  return (
    <span
      className={`sticker ${className}`}
      style={{ ["--tilt" as string]: `${tilt}deg`, width: size, height: size, ...style }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {children}
    </span>
  );
}

/** Round rubber stamp: "Printed on Netlify · Vol. 2026" around a little press. */
export function StampSticker({ tilt = -12, size = 118, className }: { tilt?: number; size?: number; className?: string }) {
  return (
    <Sticker tilt={tilt} size={size} className={`sticker--stamp ${className ?? ""}`} label="Printed on Netlify, volume 2026">
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        <defs>
          <path id="stamp-ring" d="M60,60 m-41,0 a41,41 0 1,1 82,0 a41,41 0 1,1 -82,0" />
        </defs>
        <circle cx="60" cy="60" r="56" fill="#fff" />
        <circle cx="60" cy="60" r="52" fill={RED} />
        <circle cx="60" cy="60" r="47" fill="none" stroke={PAPER} strokeWidth="1.2" strokeDasharray="2 3" />
        <g className="stamp__spin">
          <text fill={PAPER} fontFamily="Inter Variable, sans-serif" fontSize="10.5" fontWeight="650">
            {/* textLength = the ring's circumference (2π·41 ≈ 257.6), so the words meet exactly at the seam */}
            <textPath href="#stamp-ring" textLength="256" lengthAdjust="spacing">
              {"PRINTED\u00a0\u00a0ON\u00a0\u00a0NETLIFY\u00a0\u00a0·\u00a0\u00a0VOL.\u00a0\u00a02026\u00a0\u00a0·\u00a0\u00a0THE\u00a0\u00a0ANNOTATED\u00a0\u00a0YEAR\u00a0\u00a0·\u00a0\u00a0"}
            </textPath>
          </text>
        </g>
        <circle cx="60" cy="60" r="27" fill={PAPER} />
        {/* a tiny platen press */}
        <rect x="46" y="62" width="28" height="7" rx="1.5" fill={INK} />
        <rect x="49" y="48" width="22" height="10" rx="1.5" fill="none" stroke={INK} strokeWidth="2.4" />
        <path d="M60 48 V40 M53 40 H67" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M52 73 h16" stroke={RED} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </Sticker>
  );
}

/** A pencil drawing its own wobbly underline. */
export function PencilSticker({ tilt = 8, size = 104, className }: { tilt?: number; size?: number; className?: string }) {
  return (
    <Sticker tilt={tilt} size={size} className={className}>
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        <path d="M14 86 C30 78 42 92 58 84 S86 76 104 84" fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" />
        <g transform="rotate(-38 60 56)">
          <rect x="22" y="40" width="74" height="22" rx="4" fill="#fff" />
          <rect x="26" y="44" width="58" height="14" rx="2" fill={GOLD} />
          <rect x="26" y="44" width="10" height="14" fill={RED} />
          <rect x="36" y="44" width="4" height="14" fill="#c9c1ae" />
          <path d="M84 44 L98 51 L84 58 Z" fill="#e8d3a8" />
          <path d="M93 48.5 L98 51 L93 53.5 Z" fill={INK} />
        </g>
        <path className="pencil__line" d="M14 86 C30 78 42 92 58 84 S86 76 104 84" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      </svg>
    </Sticker>
  );
}

/** A ribboned bookmark with a star. */
export function BookmarkSticker({ tilt = -6, size = 84, className }: { tilt?: number; size?: number; className?: string }) {
  return (
    <Sticker tilt={tilt} size={size} className={className}>
      <svg viewBox="0 0 100 120" width="100%" height="100%">
        <path d="M22 6 H78 a6 6 0 0 1 6 6 V112 L50 88 L16 112 V12 a6 6 0 0 1 6 -6 Z" fill="#fff" />
        <path d="M27 12 H73 V100 L50 82 L27 100 Z" fill={INK} />
        <path d="M50 32 l5.3 10.8 11.9 1.7 -8.6 8.4 2 11.8 -10.6 -5.6 -10.6 5.6 2 -11.8 -8.6 -8.4 11.9 -1.7 Z" fill={GOLD} />
      </svg>
    </Sticker>
  );
}

/** An ink bottle: "fresh ink". */
export function InkSticker({ tilt = 10, size = 92, className }: { tilt?: number; size?: number; className?: string }) {
  return (
    <Sticker tilt={tilt} size={size} className={className}>
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        <path d="M38 30 H82 V44 C98 50 102 62 102 76 V98 a10 10 0 0 1 -10 10 H28 a10 10 0 0 1 -10 -10 V76 C18 62 22 50 38 44 Z" fill="#fff" />
        <path d="M44 36 H76 V48 C90 53 94 63 94 75 V96 a6 6 0 0 1 -6 6 H32 a6 6 0 0 1 -6 -6 V75 C26 63 30 53 44 48 Z" fill={INK} />
        <rect x="44" y="24" width="32" height="12" rx="3" fill={RED} stroke="#fff" strokeWidth="5" paintOrder="stroke" />
        <rect x="34" y="66" width="52" height="22" rx="3" fill={PAPER} />
        <text x="60" y="81.5" textAnchor="middle" fill={INK} fontFamily="Fraunces Variable, serif" fontStyle="italic" fontSize="13" fontWeight="600">
          fresh ink
        </text>
      </svg>
    </Sticker>
  );
}

/* ---- the four desks of the press, as small stickers ---- */

export function TagSticker({ size = 64 }: { size?: number }) {
  return (
    <Sticker tilt={-6} size={size}>
      <svg viewBox="0 0 80 80" width="100%" height="100%">
        <path d="M10 14 a4 4 0 0 1 4 -4 H40 L72 42 a4 4 0 0 1 0 6 L48 72 a4 4 0 0 1 -6 0 L10 40 Z" fill="#fff" />
        <path d="M16 18 a2 2 0 0 1 2 -2 H38 L66 44 L46 64 L16 34 Z" fill={GOLD} />
        <circle cx="29" cy="29" r="5" fill={PAPER} stroke={INK} strokeWidth="2.5" />
        <path d="M36 46 l12 -12 M42 52 l8 -8" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </Sticker>
  );
}

export function BarsSticker({ size = 64 }: { size?: number }) {
  return (
    <Sticker tilt={5} size={size}>
      <svg viewBox="0 0 80 80" width="100%" height="100%">
        <rect x="6" y="8" width="68" height="64" rx="12" fill="#fff" />
        <rect x="12" y="14" width="56" height="52" rx="8" fill={INK} />
        <rect x="20" y="40" width="8" height="18" rx="2" fill={PAPER} />
        <rect x="32" y="28" width="8" height="30" rx="2" fill={GOLD} />
        <rect x="44" y="34" width="8" height="24" rx="2" fill={PAPER} />
        <rect x="56" y="22" width="6" height="36" rx="2" fill={RED} />
      </svg>
    </Sticker>
  );
}

export function NibSticker({ size = 64 }: { size?: number }) {
  return (
    <Sticker tilt={-4} size={size}>
      <svg viewBox="0 0 80 80" width="100%" height="100%">
        <path d="M40 4 L66 30 L52 70 H28 L14 30 Z" fill="#fff" />
        <path d="M40 10 L60 31 L48 64 H32 L20 31 Z" fill={RED} />
        <path d="M40 30 V60" stroke={PAPER} strokeWidth="2.4" />
        <circle cx="40" cy="32" r="4.6" fill={PAPER} />
        <rect x="30" y="62" width="20" height="8" rx="2" fill={INK} />
      </svg>
    </Sticker>
  );
}

export function PaletteSticker({ size = 64 }: { size?: number }) {
  return (
    <Sticker tilt={7} size={size}>
      <svg viewBox="0 0 80 80" width="100%" height="100%">
        <path d="M40 6 C62 6 76 20 76 36 C76 48 66 50 58 48 C50 46 46 52 50 60 C54 70 46 76 38 74 C18 72 4 58 4 40 C4 20 20 6 40 6 Z" fill="#fff" />
        <path d="M40 12 C58 12 70 23 70 36 C70 44 63 44 57 42 C46 39 39 48 44 59 C47 66 42 69 37 68 C22 66 10 55 10 40 C10 24 23 12 40 12 Z" fill={PAPER} stroke={INK} strokeWidth="2.4" />
        <circle cx="26" cy="32" r="5" fill={RED} />
        <circle cx="38" cy="22" r="5" fill={GOLD} />
        <circle cx="54" cy="26" r="5" fill={INK} />
        <circle cx="24" cy="48" r="5" fill="#3d6b5c" />
      </svg>
    </Sticker>
  );
}
