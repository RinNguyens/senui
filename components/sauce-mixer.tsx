// SauceMixer: the dipping-sauce mixer. Drag a point between four corners (chua, cay, mặn, ngọt); the bowl in the middle takes the blended colour and the four ratios come back in `onChange`.
// From SenUI (https://senui.app/components/sauce-mixer/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"

export type SauceMixerPoint = { x: number; y: number }
/** Shares of sour, hot, salty and sweet. They add up to 1. */
export type SauceMixerMix = { chua: number; cay: number; man: number; ngot: number }

const unit = (n: number) => Math.max(0, Math.min(1, n))

/** The four shares for a point in the square: chua top left, cay top right, mặn bottom left, ngọt bottom right. */
export function mixAt(p: SauceMixerPoint): SauceMixerMix {
  const x = unit(p.x), y = unit(p.y)
  return { chua: (1 - x) * (1 - y), cay: x * (1 - y), man: (1 - x) * y, ngot: x * y }
}

/** Weighted average of hex colours ("#rrggbb"), as an rgb() string. */
export function blend(colors: string[], weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  const ch = [0, 1, 2].map((k) => Math.round(colors.reduce((a, c, i) => a + parseInt(c.slice(1 + k * 2, 3 + k * 2), 16) * (weights[i] ?? 0), 0) / sum))
  return `rgb(${ch[0]} ${ch[1]} ${ch[2]})`
}

// Where the chili and the garlic float, as shares of the bowl. Fixed, so the server and the browser draw the same bowl.
const BITS = [[38, 30, 20], [62, 36, -35], [50, 56, 70], [30, 58, -10], [68, 62, 40], [44, 72, -60], [56, 24, 15], [26, 42, 55], [72, 48, -25], [40, 46, 85], [60, 74, 5], [50, 38, -45]]

export type SauceMixerProps = {
  /** Controlled position, x and y from 0 to 1. */
  value?: SauceMixerPoint
  /** Where the point starts. */
  defaultValue?: SauceMixerPoint
  /** Called while dragging with the four shares and the point. */
  onChange?: (mix: SauceMixerMix, point: SauceMixerPoint) => void
  /** Side of the square in px. */
  size?: number
  /** Corner names: top left, top right, bottom left, bottom right. */
  labels?: [string, string, string, string]
  /** Corner colours as "#rrggbb", in the same order. */
  colors?: [string, string, string, string]
  /** What a screen reader calls the handle. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function SauceMixer({ value, defaultValue = { x: 0.3, y: 0.62 }, onChange, size = 240, labels = ["Chua", "Cay", "Mặn", "Ngọt"], colors = ["#c8d43c", "#d5301c", "#8a4612", "#f1d591"], ariaLabel = "Pha nước chấm", className, style }: SauceMixerProps) {
  const [own, setOwn] = useState(defaultValue)
  const p = value ?? own
  const m = mixAt(p), parts = [m.chua, m.cay, m.man, m.ngot]
  const sauce = blend(colors, parts)
  const pct = parts.map((v) => Math.round(v * 100))
  const edge = size * 0.07, span = size - edge * 2
  const set = (x: number, y: number) => { const q = { x: unit(x), y: unit(y) }; setOwn(q); onChange?.(mixAt(q), q) }
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointermove" && !e.currentTarget.hasPointerCapture(e.pointerId)) return
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId)
    const r = e.currentTarget.getBoundingClientRect()
    set((e.clientX - r.left - edge) / span, (e.clientY - r.top - edge) / span)
  }
  const keys = (e: KeyboardEvent) => {
    const d = e.shiftKey ? 0.1 : 0.04
    const move = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key]
    if (!move) return
    e.preventDefault(); set(p.x + move[0], p.y + move[1])
  }
  const font = Math.max(10, size * 0.058), knob = Math.max(20, size * 0.11)
  const glow = (i: number, at: string) => `radial-gradient(circle at ${at}, color-mix(in srgb, ${colors[i]} ${Math.round(30 + parts[i] * 60)}%, transparent), transparent 62%)`
  const corner = (i: number): CSSProperties => ({ position: "absolute", [i % 2 ? "right" : "left"]: "6%", [i < 2 ? "top" : "bottom"]: "5%", textAlign: i % 2 ? "right" : "left", fontSize: font, lineHeight: 1.15, fontWeight: 700, pointerEvents: "none" })
  return (
    <div className={className} onPointerDown={drag} onPointerMove={drag}
      style={{ position: "relative", width: size, height: size, borderRadius: size * 0.09, touchAction: "none", userSelect: "none", cursor: "crosshair", fontFamily: "system-ui, sans-serif", background: `${glow(0, "0 0")}, ${glow(1, "100% 0")}, ${glow(2, "0 100%")}, ${glow(3, "100% 100%")}`, boxShadow: "inset 0 0 0 1px color-mix(in srgb, currentColor 22%, transparent)", ...style }}>
      <style href="sen-nuoc-cham" precedence="default">{`.sen-nuoccham-stir { transition: transform 1.1s cubic-bezier(.2, .7, .3, 1); } @media (prefers-reduced-motion: reduce) { .sen-nuoccham-stir { transition: none; } }`}</style>
      {labels.map((l, i) => (
        <span key={i} style={corner(i)}>
          {l}<span style={{ display: "block", fontWeight: 500, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{pct[i]}%</span>
        </span>
      ))}
      {/* The bowl, seen from above: white rim, the sauce, garlic that is always there and chili that comes with the heat. */}
      <div aria-hidden="true" style={{ position: "absolute", inset: "27%", borderRadius: "50%", pointerEvents: "none", background: "radial-gradient(circle at 34% 28%, #fff, #e6e2d8)", boxShadow: `0 ${size * 0.02}px ${size * 0.05}px rgb(0 0 0 / .35), inset 0 0 0 ${size * 0.008}px rgb(255 255 255 / .9)` }}>
        <div style={{ position: "absolute", inset: "13%", borderRadius: "50%", overflow: "hidden", background: `radial-gradient(circle at 40% 36%, color-mix(in srgb, ${sauce} 62%, #fff6dc), ${sauce} 58%, color-mix(in srgb, ${sauce} 86%, #3a1600))`, filter: "saturate(1.45)", boxShadow: "inset 0 2px 5px rgb(0 0 0 / .3)" }}>
          {/* Moving the point stirs the bowl: the bits swing round and drift to a stop. A soft sheen sits on top. */}
          <div className="sen-nuoccham-stir" style={{ position: "absolute", inset: 0, transform: `rotate(${((p.x - p.y) * 160).toFixed(1)}deg)` }}>
            {BITS.map(([x, y, turn], i) => {
              const garlic = i % 3 === 2
              return <span key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: garlic ? "7%" : "9%", height: garlic ? "5%" : "4%", borderRadius: garlic ? "40%" : 2, transform: `rotate(${turn}deg)`, background: garlic ? "#f6edd2" : "#e0261a", opacity: garlic ? 0.85 : i / BITS.length < m.cay * 1.6 ? 0.95 : 0, transition: "opacity .25s" }} />
            })}
          </div>
          <div style={{ position: "absolute", left: "18%", top: "14%", width: "34%", height: "16%", borderRadius: "50%", background: "rgb(255 255 255 / .28)", filter: `blur(${size * 0.006}px)`, transform: "rotate(-24deg)" }} />
        </div>
      </div>
      <div role="slider" tabIndex={0} aria-label={ariaLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.x * 100)} aria-valuetext={labels.map((l, i) => `${l} ${pct[i]}%`).join(", ")} onKeyDown={keys}
        style={{ position: "absolute", left: edge + p.x * span, top: edge + p.y * span, width: knob, height: knob, marginLeft: -knob / 2, marginTop: -knob / 2, borderRadius: "50%", background: sauce, cursor: "grab", boxShadow: "0 0 0 3px #fff, 0 2px 8px rgb(0 0 0 / .45)" }} />
    </div>
  )
}
