// RegionSwitch: a three-way switch for Bắc, Trung, Nam. The track is a small S, the shape of the country, and the knob slides along it to the region you pick.
// From SenUI (https://senui.app/components/region-switch/), first published in vnlogos Studio. MIT.
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react"

export type Mien = "bac" | "trung" | "nam"
/** The three regions, north to south. */
export const MIEN: Mien[] = ["bac", "trung", "nam"]

// The S on a 48 × 84 box: wide across the north, a narrow waist, the south-central coast bulging east, the delta swinging back west.
const curve = (k: number) => [34, 9, 12, 5, 10, 26, 22, 38, 34, 50, 40, 62, 16, 76].map((n) => +(n * k).toFixed(2)).reduce((d, n, i) => d + (i === 0 ? "M" : i === 2 || i === 8 ? "C" : " ") + n, "")
// How far along the curve each region sits.
const STOP = [12, 52, 94]

const css = `
.sen-ba-mien-knob { transition: offset-distance .6s cubic-bezier(.5, 0, .2, 1); }
.sen-ba-mien-opt { transition: opacity .25s; }
.sen-ba-mien-opt:hover { opacity: 1 !important; }
@media (prefers-reduced-motion: reduce) { .sen-ba-mien-knob { transition: none; } }
`

export type RegionSwitchProps = {
  /** The chosen region. Leave it out and the switch keeps its own. */
  value?: Mien
  /** The region chosen at the start when `value` is left out. */
  defaultValue?: Mien
  /** Called with the region when one is picked. */
  onChange?: (value: Mien) => void
  /** The three names, north to south. */
  labels?: [string, string, string]
  /** Height in px. Everything else scales with it. */
  size?: number
  /** Colour of the curve and the names. Defaults to the text colour. */
  color?: string
  /** Colour of the knob. */
  accent?: string
  /** What a screen reader calls the group. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function RegionSwitch({ value, defaultValue = "bac", onChange, labels = ["Bắc", "Trung", "Nam"], size = 84, color = "currentColor", accent = "#e0352b", ariaLabel = "Vùng miền", className, style }: RegionSwitchProps) {
  const [own, setOwn] = useState(defaultValue)
  const opts = useRef<(HTMLButtonElement | null)[]>([])
  const at = MIEN.indexOf(value ?? own)
  const k = size / 84
  const pick = (i: number) => { setOwn(MIEN[i]); onChange?.(MIEN[i]) }
  // A radio group: arrows move the choice and the focus together.
  const key = (e: KeyboardEvent) => {
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (at + step + 3) % 3
    pick(next)
    opts.current[next]?.focus()
  }
  const onPath = (distance: number, d: number): CSSProperties => ({ position: "absolute", left: 0, top: 0, width: d, height: d, borderRadius: "50%", offsetPath: `path("${curve(k)}")`, offsetDistance: `${distance}%`, offsetRotate: "0deg" })
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={className} onKeyDown={key}
      style={{ position: "relative", display: "inline-flex", flexDirection: "column", justifyContent: "space-between", boxSizing: "border-box", height: size, paddingLeft: 50 * k, color, fontFamily: "system-ui, sans-serif", fontSize: Math.max(11, 14 * k), lineHeight: 1.3, ...style }}>
      <style href="sen-ba-mien" precedence="default">{css}</style>
      <svg aria-hidden="true" viewBox="0 0 48 84" width={48 * k} height={size} fill="none" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={curve(1)} stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".28" />
        {/* Hoàng Sa and Trường Sa, out in the East Sea. */}
        <g fill="currentColor" opacity=".4"><circle cx="45" cy="40" r="1" /><circle cx="47" cy="42.5" r=".8" /><circle cx="44" cy="71" r="1" /><circle cx="46.5" cy="73" r=".8" /></g>
      </svg>
      {STOP.map((s, i) => <span key={i} aria-hidden="true" style={{ ...onPath(s, 5 * k), background: "currentColor", opacity: 0.5 }} />)}
      <span aria-hidden="true" className="sen-ba-mien-knob" style={{ ...onPath(STOP[at], 15 * k), background: accent, boxShadow: `0 0 0 ${3 * k}px color-mix(in srgb, ${accent} 28%, transparent), 0 1px 3px rgb(0 0 0 / .35)` }} />
      {MIEN.map((m, i) => (
        <button key={m} ref={(el) => { opts.current[i] = el }} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} className="sen-ba-mien-opt" onClick={() => pick(i)}
          style={{ padding: "0 .4em", border: 0, background: "none", color: "inherit", font: "inherit", fontWeight: i === at ? 700 : 500, textAlign: "left", cursor: "pointer", opacity: i === at ? 1 : 0.55 }}>
          {labels[i]}
        </button>
      ))}
    </div>
  )
}
