// NumberPlate: a Vietnamese number plate drawn from text like "30A-123.45". White for private vehicles, yellow for commercial ones, blue for the state, on one line or on the two lines of a motorbike plate, with embossed characters.
// From SenUI (https://senui.app/components/number-plate/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties } from "react"

export type NumberPlateKind = "private" | "commercial" | "state"
// [plate, characters]
const KINDS: Record<NumberPlateKind, [string, string]> = { private: ["#f6f6f1", "#14161a"], commercial: ["#f2bf0c", "#14161a"], state: ["#1f4fa8", "#f6f6f1"] }
const FONT = '"DIN Alternate", Bahnschrift, "Roboto Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif'

/** Split a plate for the two-line layout: "29-B1 123.45" gives ["29-B1", "123.45"], "30A-123.45" gives ["30A", "123.45"]. */
export function splitPlate(text: string): [string, string] {
  const t = text.trim(), at = t.includes(" ") ? t.lastIndexOf(" ") : t.indexOf("-")
  return at < 0 ? [t, ""] : [t.slice(0, at).trim(), t.slice(at + 1).trim()]
}

export type NumberPlateProps = {
  /** What the plate says. Use a made-up number. */
  text?: string
  /** White (private), yellow (commercial) or blue (state). */
  kind?: NumberPlateKind
  /** 1 for the long plate of a car, 2 for the squarer two-line plate of a motorbike. */
  lines?: 1 | 2
  /** Width in px. The height follows. */
  width?: number
  /** Override the colour of the plate. */
  plate?: string
  /** Override the colour of the characters and the border. */
  ink?: string
  /** What a screen reader says. Defaults to "Biển số" and the text. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function NumberPlate({ text = "30A-123.45", kind = "private", lines = 1, width = 260, plate, ink, ariaLabel, className, style }: NumberPlateProps) {
  const id = `sen-bienso-${useId().replace(/[^a-z0-9]/gi, "")}`
  const bg = plate ?? KINDS[kind][0], fg = ink ?? KINDS[kind][1]
  const W = lines === 1 ? 520 : 280, H = lines === 1 ? 112 : 200
  const fs = lines === 1 ? 80 : 76
  const rows = lines === 1 ? [text.trim()] : splitPlate(text)
  // Characters are pressed out of the sheet: a lit edge up and to the left, a shadow down and to the right.
  const row = (s: string, y: number) => {
    const max = W - 44, long = s.length * fs * 0.52 > max
    const p = { x: W / 2, y, textAnchor: "middle" as const, dominantBaseline: "central" as const, textLength: long ? max : undefined, lengthAdjust: long ? "spacingAndGlyphs" as const : undefined }
    return (
      <g key={y}>
        <text {...p} dx="2" dy="2.6" fill="#000" opacity=".3">{s}</text>
        <text {...p} dx="-1.1" dy="-1.3" fill="#fff" opacity=".55">{s}</text>
        <text {...p} fill={fg}>{s}</text>
      </g>
    )
  }
  return (
    <svg className={className} role="img" aria-label={ariaLabel ?? `Biển số ${text}`} viewBox={`0 0 ${W} ${H}`} width={width} style={{ display: "block", maxWidth: "100%", height: "auto", filter: "drop-shadow(0 3px 5px rgb(0 0 0 / .35))", ...style }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".3" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".16" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} rx="12" fill={bg} />
      {/* The raised rim, with the same lit and shaded edges as the characters. */}
      <rect x="9.6" y="10" width={W - 16} height={H - 16} rx="7" fill="none" stroke="#000" strokeWidth="5" opacity=".25" />
      <rect x="8" y="8" width={W - 16} height={H - 16} rx="7" fill="none" stroke={fg} strokeWidth="5" />
      <g fontFamily={FONT} fontWeight="700" fontSize={fs} letterSpacing="2" style={{ fontVariantNumeric: "tabular-nums" }}>
        {rows.map((s, i) => row(s, lines === 1 ? H / 2 + 3 : 60 + i * 82))}
      </g>
      <rect width={W} height={H} rx="12" fill={`url(#${id})`} />
    </svg>
  )
}
