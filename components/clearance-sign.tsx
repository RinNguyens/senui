// ClearanceSign: the clearance sign of a street shop. A piece of cardboard cut by hand, lettered in marker ("XẢ HÀNG −50%"), held up by one strip of tape and swinging a little.
// From SenUI (https://senui.app/components/clearance-sign/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each stay one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [...s]
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}


// A small seeded generator (mulberry32): the same seed always cuts and letters the sign the same way.
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const p = "sen-xa-hang"
const css = `
.${p}-swing { transform-origin: 50% 0; animation: ${p}-swing 2.6s ease-in-out infinite alternate; }
@keyframes ${p}-swing { from { transform: rotate(calc(var(--s) * -1)); } to { transform: rotate(var(--s)); } }
@media (prefers-reduced-motion: reduce) { .${p}-swing { animation: none; } }
`
// Tape torn off the roll: both ends are jagged.
const TAPE = `polygon(${[0, 1, 2, 3, 4, 5, 6].map((i) => `${i % 2 ? 4 : 0}% ${(i / 6) * 100}%`).join(", ")}, ${[6, 5, 4, 3, 2, 1, 0].map((i) => `${i % 2 ? 96 : 100}% ${(i / 6) * 100}%`).join(", ")})`

export type ClearanceSignProps = {
  /** The first line, in black marker. */
  title?: string
  /** The big line, in red: the discount or the price. */
  big?: string
  /** The small line at the bottom. */
  note?: string
  /** Width in px. */
  width?: number
  /** Colour of the cardboard. */
  board?: string
  /** Colour of the black marker. */
  ink?: string
  /** Colour of the red marker. */
  red?: string
  /** How far it swings to each side, in degrees. 0 keeps it still. */
  swing?: number
  /** A different seed cuts the cardboard and tilts the letters differently. */
  seed?: number
  className?: string
  style?: CSSProperties
}

export function ClearanceSign({ title = "XẢ HÀNG", big = "−50%", note = "Nghỉ bán, thanh lý toàn bộ", width = 240, board = "#b98d5b", ink = "#1b1612", red = "#c81e1e", swing = 2.5, seed = 1, className, style }: ClearanceSignProps) {
  const id = `${p}-${useId().replace(/[^a-z0-9]/gi, "")}`
  const rand = rng(seed)
  const j = (k: number) => (rand() - 0.5) * k
  // Nobody cuts cardboard square: every corner is a little off and every edge bows a little.
  const cut = `polygon(${[[0, 0], [50, 0], [100, 0], [100, 50], [100, 100], [50, 100], [0, 100], [0, 50]].map(([x, y], i) => `${Math.abs(x - (i % 2 ? 0.6 : 1.6) - j(i % 2 ? 1.2 : 3.2)).toFixed(2)}% ${Math.abs(y - (i % 2 ? 0.6 : 1.6) - j(i % 2 ? 1.2 : 3.2)).toFixed(2)}%`).join(", ")})`
  // Hand lettering: each letter sits a little high or low and leans its own way.
  const letters = (text: string, lean: number) => graphemes(text).map((ch, i) => <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${j(0.09).toFixed(3)}em) rotate(${j(lean).toFixed(1)}deg) scale(${(1 + j(0.1)).toFixed(3)})` }}>{ch}</span>)
  const fit = (text: string, most: number, wide: number) => Math.min(width * most, (width * 0.84) / (Math.max(1, graphemes(text).length) * wide))
  const marker: CSSProperties = { fontWeight: 700, WebkitTextStroke: "0.035em", lineHeight: 1.05 }
  return (
    <div className={className} role="img" aria-label={[title, big, note].filter(Boolean).join(". ")} style={{ position: "relative", width, paddingTop: width * 0.045, fontFamily: 'Arial, "Helvetica Neue", Helvetica, sans-serif', ...style }}>
      <style href={p} precedence="default">{css}</style>
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        {/* A marker never draws a clean edge: the noise pushes the outline of every stroke around. */}
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={width * 0.02} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div aria-hidden="true" className={swing ? `${p}-swing` : undefined} style={{ "--s": `${swing}deg`, filter: "drop-shadow(0 3px 5px rgb(0 0 0 / .35))" } as CSSProperties}>
        <div style={{ position: "relative", clipPath: cut, padding: `${width * 0.1}px ${width * 0.06}px ${width * 0.09}px`, textAlign: "center", background: `linear-gradient(172deg, rgb(255 255 255 / .14), transparent 45%, rgb(0 0 0 / .12)), repeating-linear-gradient(90deg, rgb(0 0 0 / .05) 0 1px, transparent 1px 6px), ${board}` }}>
          <div style={{ filter: `url(#${id})`, mixBlendMode: "multiply", opacity: 0.94 }}>
            <div style={{ ...marker, color: ink, fontSize: fit(title, 0.17, 0.74) }}>{letters(title, 5)}</div>
            <div style={{ ...marker, color: red, fontSize: fit(big, 0.36, 0.64), transform: "rotate(-4deg)", margin: "0.02em 0 0" }}>{letters(big, 4)}</div>
            <svg viewBox="0 0 120 12" width="74%" style={{ display: "block", margin: `${-width * 0.012}px auto 0`, overflow: "visible", transform: "rotate(-3deg)" }} fill="none" stroke={red} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5Q34 1 62 4T117 3L18 10Q60 6 104 9" />
            </svg>
            {note && <div style={{ ...marker, WebkitTextStroke: "0.02em", color: ink, fontSize: Math.min(width * 0.068, (width * 0.86) / (graphemes(note).length * 0.5)), marginTop: width * 0.04, transform: "rotate(-1deg)" }}>{note}</div>}
          </div>
          {/* The cut bottom edge shows the flutes inside the cardboard. */}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: Math.max(4, width * 0.022), background: `repeating-linear-gradient(90deg, color-mix(in srgb, ${board} 58%, #000) 0 2px, color-mix(in srgb, ${board} 84%, #fff) 2px 5px)` }} />
        </div>
      </div>
      <span aria-hidden="true" style={{ position: "absolute", top: 0, left: "50%", width: width * 0.3, height: width * 0.085, marginLeft: -width * 0.15, transform: "rotate(-2.5deg)", background: "linear-gradient(rgb(244 234 196 / .78), rgb(226 212 160 / .7))", clipPath: TAPE }} />
    </div>
  )
}
