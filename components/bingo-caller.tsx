// BingoCaller: a lô tô caller. Each press draws a number from 1 to 90 that has not come up yet, the big ball shows it, and the board of called numbers fills in.
// From SenUI (https://senui.app/components/bingo-caller/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

/** A number from 1 to max that is not in `called` yet, or null when every number is out. */
export function drawLoTo(called: number[], max = 90, random: () => number = Math.random): number | null {
  const left = Array.from({ length: max }, (_, i) => i + 1).filter((n) => !called.includes(n))
  return left.length ? left[Math.floor(random() * left.length)] : null
}

// One colour for each ten, like the balls in the caller's cage.
const TENS = ["#d6281f", "#e8590c", "#e0a100", "#2f9e44", "#0c8599", "#1c7ed6", "#5f3dc4", "#a61e4d", "#5c4033"]
const css = `
.sen-lo-to-ball { animation: sen-lo-to-in .55s cubic-bezier(.3, 1.5, .5, 1) both; }
.sen-lo-to-cell { transition: background-color .3s, color .3s; }
@keyframes sen-lo-to-in { from { opacity: 0; transform: translateY(-45%) rotate(-160deg) scale(.6); } 60% { opacity: 1; } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .sen-lo-to-ball { animation: none; } .sen-lo-to-cell { transition: none; } }
`

export type BingoCallerProps = {
  /** The highest number. Lô tô is played with 90. */
  max?: number
  /** Called with the new number and everything called so far, in order. */
  onCall?: (number: number, called: number[]) => void
  /** Width in px: the ball takes a third of it, the board the rest. */
  width?: number
  /** Colour of the numbers already called on the board. Each ball takes the colour of its ten. */
  accent?: string
  /** The words on the button. */
  callLabel?: string
  /** The words on the button once every number is out. */
  resetLabel?: string
  className?: string
  style?: CSSProperties
}

export function BingoCaller({ max = 90, onCall, width = 360, accent = "#d6281f", callLabel = "Kêu số", resetLabel = "Ván mới", className, style }: BingoCallerProps) {
  const [called, setCalled] = useState<number[]>([])
  const last = called.length ? called[called.length - 1] : null
  const over = called.length >= max
  const call = () => {
    if (over) return setCalled([])
    const n = drawLoTo(called, max)
    if (n === null) return
    const next = [...called, n]
    setCalled(next)
    onCall?.(n, next)
  }
  const ball = width * 0.29, cell = (width * 0.66) / 10
  const hue = last === null ? "#8a8278" : TENS[Math.floor((last - 1) / 10) % TENS.length]
  return (
    <div className={className} style={{ display: "flex", alignItems: "center", gap: width * 0.05, width, maxWidth: "100%", fontFamily: "system-ui, sans-serif", fontVariantNumeric: "tabular-nums", ...style }}>
      <style href="sen-lo-to" precedence="default">{css}</style>
      <div style={{ flex: "none", width: ball, display: "grid", justifyItems: "center", gap: width * 0.03 }}>
        <output aria-live="polite" aria-label={last === null ? undefined : `Số ${last}`} key={last ?? 0} className="sen-lo-to-ball"
          style={{ display: "grid", placeItems: "center", width: ball, height: ball, borderRadius: "50%", background: `radial-gradient(circle at 32% 26%, rgb(255 255 255 / .55), transparent 34%), radial-gradient(circle at 60% 70%, transparent 40%, rgb(0 0 0 / .32)), ${hue}`, boxShadow: "0 6px 12px -6px rgb(0 0 0 / .6)" }}>
          <span style={{ display: "grid", placeItems: "center", width: "62%", height: "62%", borderRadius: "50%", background: "#fffdf6", color: "#1f1a15", fontWeight: 800, fontSize: ball * 0.34, letterSpacing: "-.03em", boxShadow: `0 0 0 ${Math.max(1, ball * 0.02)}px ${hue}, inset 0 1px 3px rgb(0 0 0 / .25)` }}>{last ?? "?"}</span>
        </output>
        <button type="button" onClick={call} style={{ padding: `${width * 0.016}px ${width * 0.035}px`, border: 0, borderRadius: 999, background: accent, color: "#fff", font: "inherit", fontWeight: 700, fontSize: Math.max(11, width * 0.038), whiteSpace: "nowrap", cursor: "pointer" }}>{over ? resetLabel : callLabel}</button>
        <span style={{ fontSize: Math.max(10, width * 0.032), opacity: 0.6 }}>{called.length}/{max}</span>
      </div>
      <ol aria-label="Các số đã kêu" style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: Math.max(1, cell * 0.08), margin: 0, padding: 0, listStyle: "none" }}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
          const out = called.includes(n)
          return (
            <li key={n} className="sen-lo-to-cell" aria-hidden={!out} style={{ display: "grid", placeItems: "center", aspectRatio: "1", borderRadius: "22%", fontSize: cell * 0.46, fontWeight: out ? 700 : 500, lineHeight: 1,
              background: out ? accent : "color-mix(in srgb, currentColor 9%, transparent)", color: out ? "#fff" : "color-mix(in srgb, currentColor 45%, transparent)", outline: n === last ? `${Math.max(1.5, cell * 0.09)}px solid currentColor` : undefined, outlineOffset: 1 }}>{n}</li>
          )
        })}
      </ol>
    </div>
  )
}
