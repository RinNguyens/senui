// Abacus: an abacus that shows a number. Each rod has one bead above the bar worth five and four below worth one, and the beads slide to the bar when they count. Click a bead or use the arrow keys on a rod to set the number yourself.
// From SenUI (https://senui.app/components/abacus/), first published in vnlogos Studio. MIT.
import { useEffect, useState, type CSSProperties, type KeyboardEvent } from "react"

/** The digit on each rod, left to right, for a whole number: abacusDigits(205, 5) is [0, 0, 2, 0, 5]. */
export function abacusDigits(value: number, rods: number) {
  const n = Math.min(10 ** rods - 1, Math.max(0, Math.floor(value)))
  return Array.from({ length: rods }, (_, i) => Math.floor(n / 10 ** (rods - 1 - i)) % 10)
}

const PLACE = ["đơn vị", "chục", "trăm", "nghìn", "chục nghìn", "trăm nghìn", "triệu", "chục triệu", "trăm triệu", "tỷ"]
const css = `
.sen-ban-tinh-bead { transition: transform .28s cubic-bezier(.3, 1.4, .5, 1); }
.sen-ban-tinh-rod:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; border-radius: 4px; }
@media (prefers-reduced-motion: reduce) { .sen-ban-tinh-bead { transition: none; } }
`

export type AbacusProps = {
  /** The number shown. Whole and not negative; anything above what the rods can hold is capped. */
  value: number
  /** Called with the new number when a bead is moved by hand. Leave it out and the abacus only displays. */
  onChange?: (value: number) => void
  /** How many rods, so how many digits. */
  rods?: number
  /** Height of one bead in px. Everything else follows from it. */
  bead?: number
  /** Colour of the beads. */
  color?: string
  /** Colour of the frame and the bar. */
  frame?: string
  /** Write the digit under each rod. */
  digits?: boolean
  className?: string
  style?: CSSProperties
}

export function Abacus({ value, onChange, rods = 7, bead = 16, color = "#8a3b1e", frame = "#2c1a10", digits = true, className, style }: AbacusProps) {
  const [own, setOwn] = useState(value)
  useEffect(() => setOwn(value), [value])
  const ds = abacusDigits(own, rods)
  const set = (rod: number, digit: number) => {
    if (!onChange) return
    const next = ds.map((d, i) => (i === rod ? Math.min(9, Math.max(0, digit)) : d)).reduce((a, d) => a * 10 + d, 0)
    setOwn(next)
    onChange(next)
  }
  const key = (e: KeyboardEvent, rod: number) => {
    const by = ({ ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 } as Record<string, number | undefined>)[e.key]
    if (by) { e.preventDefault(); set(rod, ds[rod] + by) }
  }
  const h = bead, w = Math.round(bead * 1.62), rail = Math.max(4, Math.round(bead * 0.34))
  // A bead is a flattened double cone: wide in the middle, with the light catching its upper slope.
  const look: CSSProperties = { position: "absolute", left: 0, width: "100%", height: h, padding: 0, border: 0, borderRadius: "50% / 50%", background: `radial-gradient(ellipse 60% 34% at 50% 26%, rgb(255 255 255 / .42), transparent), linear-gradient(${color}, color-mix(in srgb, ${color} 62%, #000))`, boxShadow: "inset 0 -1px 1px rgb(0 0 0 / .35), 0 1px 1px rgb(0 0 0 / .3)", cursor: onChange ? "pointer" : "default" }
  return (
    <div className={className} role="group" aria-label={`Bàn tính: ${String(ds.reduce((a, d) => a * 10 + d, 0)).replace(/\B(?=(\d{3})+$)/g, ".")}`} style={{ display: "inline-block", maxWidth: "100%", fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-ban-tinh" precedence="default">{css}</style>
      <div style={{ position: "relative", display: "flex", gap: Math.round(bead * 0.16), padding: `${rail}px ${rail * 1.6}px`, border: `${rail}px solid ${frame}`, borderRadius: rail * 1.3, background: "color-mix(in srgb, currentColor 6%, transparent)", boxShadow: "inset 0 2px 6px rgb(0 0 0 / .35), 0 6px 14px -8px rgb(0 0 0 / .6)" }}>
        {/* The bar the beads are counted against, with a dot at every third rod to read thousands by. */}
        <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: rail + h * 2, height: rail, background: frame, zIndex: 1, boxShadow: "0 1px 0 rgb(255 255 255 / .12)" }} />
        {ds.map((d, rod) => {
          const five = d >= 5, ones = d % 5, place = rods - 1 - rod
          return (
            <div key={rod} className="sen-ban-tinh-rod" role={onChange ? "spinbutton" : undefined} tabIndex={onChange ? 0 : undefined} aria-label={onChange ? `Hàng ${place < PLACE.length ? PLACE[place] : `10^${place}`}` : undefined} aria-valuenow={onChange ? d : undefined} aria-valuemin={onChange ? 0 : undefined} aria-valuemax={onChange ? 9 : undefined}
              onKeyDown={(e) => key(e, rod)} style={{ position: "relative", width: w, height: h * 7 + rail, flex: "none" }}>
              <span aria-hidden="true" style={{ position: "absolute", left: "50%", top: -rail, bottom: -rail, width: Math.max(2, bead * 0.12), marginLeft: -Math.max(1, bead * 0.06), background: `linear-gradient(90deg, #6d5a45, #c9b596, #6d5a45)` }} />
              {place % 3 === 0 && <span aria-hidden="true" style={{ position: "absolute", zIndex: 2, left: "50%", top: h * 2 + rail / 2, width: rail * 0.4, height: rail * 0.4, margin: -rail * 0.2, borderRadius: "50%", background: "#e6d9bf" }} />}
              <span aria-hidden="true" className="sen-ban-tinh-bead" onClick={() => set(rod, five ? ones : ones + 5)} style={{ ...look, top: 0, transform: `translateY(${five ? h : 0}px)` }} />
              {[0, 1, 2, 3].map((i) => (
                // Counted beads sit up against the bar; the rest rest on the bottom rail, one bead's gap below.
                <span key={i} aria-hidden="true" className="sen-ban-tinh-bead" onClick={() => set(rod, (five ? 5 : 0) + (i < ones ? i : i + 1))} style={{ ...look, top: h * 2 + rail, transform: `translateY(${(i < ones ? i : i + 1) * h}px)` }} />
              ))}
            </div>
          )
        })}
      </div>
      {digits && (
        <div aria-hidden="true" style={{ display: "flex", gap: Math.round(bead * 0.16), padding: `${bead * 0.3}px ${rail * 2.6}px 0`, fontSize: Math.max(10, bead * 0.72), fontWeight: 600, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>
          {ds.map((d, i) => <span key={i} style={{ width: w, flex: "none", textAlign: "center", opacity: ds.slice(0, i + 1).some(Boolean) || i === rods - 1 ? 1 : 0.3 }}>{d}</span>)}
        </div>
      )}
    </div>
  )
}
