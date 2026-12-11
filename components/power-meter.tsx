// PowerMeter: the household electricity meter. Number drums roll to the kWh reading the way an odometer does, each one dragging the next as it passes nine, and the aluminium disc behind its slot turns faster the more power is being drawn.
// From SenUI (https://senui.app/components/power-meter/), first published in vnlogos Studio. MIT.
import { useLayoutEffect, useRef, type CSSProperties } from "react"

/** How far round each drum of an odometer is for a reading, left to right: 0 to 10, where 3.5 is halfway from 3 to 4. The last drum counts tenths and turns steadily; every other drum only moves while the drum to its right passes from 9 to 0. */
export function drumTurns(value: number, drums: number) {
  const x = Math.max(0, value) * 10
  return Array.from({ length: drums }, (_, i) => {
    const k = drums - 1 - i, p = x / 10 ** k, whole = Math.floor(p), f = p - whole, span = 10 ** -k
    return (whole % 10) + (k === 0 ? f : Math.max(0, (f - (1 - span)) / span))
  })
}

const DRUMS = 6
const css = `
.sen-cong-to-mark { animation: sen-cong-to-turn 8s infinite; }
/* The disc is seen edge on, so its mark crosses the slot slow, fast, slow, then is away round the back for as long again. */
@keyframes sen-cong-to-turn {
  0% { transform: translateX(-9cqw); animation-timing-function: cubic-bezier(.37, 0, .63, 1); }
  50%, 100% { transform: translateX(47cqw); }
}
@media (prefers-reduced-motion: reduce) { .sen-cong-to-mark { animation: none; transform: translateX(19cqw); } }
`

export type PowerMeterProps = {
  /** The reading in kWh. The red drum on the right counts tenths. */
  value: number
  /** Power being drawn, in kW: it sets how fast the disc turns. 0 stops it. */
  rate?: number
  /** The widest it grows, in px. It shrinks with its container. */
  width?: number
  /** The line printed across the top of the faceplate. */
  label?: string
  /** Colour of the faceplate. */
  plate?: string
  /** Colour of the case. */
  color?: string
  className?: string
  style?: CSSProperties
}

export function PowerMeter({ value, rate = 1.2, width = 220, label = "CÔNG TƠ ĐIỆN 1 PHA", plate = "#ece7d8", color = "#211e1c", className, style }: PowerMeterProps) {
  const strips = useRef<(HTMLSpanElement | null)[]>([])
  const shown = useRef<number | null>(null)
  const place = (p: number) => `translateY(${((-p / 11) * 100).toFixed(3)}%)`
  // On the first paint the last unit and a half rolls in; after that the drums roll from wherever they are to the new reading.
  useLayoutEffect(() => {
    const paint = (x: number) => drumTurns(x, DRUMS).forEach((p, i) => { const el = strips.current[i]; if (el) el.style.transform = place(p) })
    const from = shown.current ?? Math.max(0, value - 1.5)
    if (from === value || matchMedia("(prefers-reduced-motion: reduce)").matches) { shown.current = value; paint(value); return }
    let raf = 0
    const t0 = performance.now(), ms = Math.min(2800, 900 + Math.abs(value - from) * 40)
    const step = (now: number) => {
      const u = Math.min(1, Math.max(0, (now - t0) / ms)), x = from + (value - from) * (1 - (1 - u) ** 3)
      shown.current = x
      paint(x)
      if (u < 1) raf = requestAnimationFrame(step)
    }
    step(t0)
    return () => cancelAnimationFrame(raf)
  }, [value])

  const small: CSSProperties = { fontSize: "3.3cqw", fontWeight: 600, letterSpacing: ".06em", lineHeight: 1.3 }
  const screw: CSSProperties = { width: "4.4cqw", height: "4.4cqw", borderRadius: "50%", background: "linear-gradient(135deg, #b9b4aa 45%, #55504a 46% 54%, #8f8a80 55%)" }
  return (
    <div className={className} role="img" aria-label={`Công tơ điện: ${value.toFixed(1).replace(".", ",")} kWh`} style={{ width: "100%", maxWidth: width, containerType: "inline-size", fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-cong-to" precedence="default">{css}</style>
      <div style={{ padding: "5cqw 5cqw 0", borderRadius: "8cqw 8cqw 4cqw 4cqw", background: `linear-gradient(150deg, color-mix(in srgb, ${color} 82%, #fff), ${color} 40%, color-mix(in srgb, ${color} 70%, #000))`, boxShadow: "inset 0 .6cqw 0 rgb(255 255 255 / .12), 0 4cqw 7cqw -4cqw rgb(0 0 0 / .6)" }}>
        {/* The faceplate behind its glass. */}
        <div style={{ position: "relative", overflow: "hidden", padding: "5cqw 5.5cqw 5cqw", borderRadius: "4.5cqw", background: plate, color: "#1d1b18", textAlign: "center", boxShadow: "inset 0 0 0 .7cqw rgb(0 0 0 / .5), inset 0 2.5cqw 5cqw rgb(0 0 0 / .22)" }}>
          <div style={{ ...small, fontSize: "4.1cqw", fontWeight: 800 }}>{label}</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "2cqw", margin: "3cqw 0 2.4cqw" }}>
            <div aria-hidden="true" style={{ display: "flex", gap: ".7cqw", padding: "1cqw", borderRadius: "1.4cqw", background: "#090909", boxShadow: "0 .4cqw 0 rgb(255 255 255 / .6)" }}>
              {drumTurns(value, DRUMS).map((p, i) => (
                <span key={i} style={{ position: "relative", width: "8.2cqw", height: "11.6cqw", overflow: "hidden", borderRadius: ".8cqw", background: i === DRUMS - 1 ? "#b3231c" : "#1b1b1b" }}>
                  <span ref={(el) => { strips.current[i] = el }} style={{ display: "block", transform: place(p), willChange: "transform" }}>
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, n) => <span key={n} style={{ display: "block", height: "11.6cqw", font: "700 9cqw/11.6cqw ui-monospace, Menlo, Consolas, monospace", color: "#f3efe4" }}>{d}</span>)}
                  </span>
                  {/* The drum is a cylinder: it falls into shadow at the top and bottom of the window. */}
                  <span style={{ position: "absolute", inset: 0, background: "linear-gradient(rgb(0 0 0 / .6), transparent 32%, transparent 68%, rgb(0 0 0 / .6))" }} />
                </span>
              ))}
            </div>
            <span style={{ ...small, fontSize: "5cqw", fontWeight: 800, letterSpacing: 0 }}>kWh</span>
          </div>
          <div style={{ ...small, opacity: 0.75 }}>220V · 5(20)A · 50Hz · 450 vòng/kWh</div>
          <div aria-hidden="true" style={{ position: "relative", width: "47cqw", height: "3.4cqw", margin: "3.4cqw auto 1.2cqw", overflow: "hidden", borderRadius: ".5cqw", background: "linear-gradient(90deg, #77756f, #e9e7e0 30%, #fbfaf6 50%, #dcdad2 72%, #6f6d67)", boxShadow: "0 0 0 .7cqw #14110f, 0 0 0 1.1cqw rgb(0 0 0 / .25)" }}>
            <span className="sen-cong-to-mark" style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "9cqw", background: "#111", animationDuration: `${Math.max(0.35, 8 / Math.max(rate, 0.01)).toFixed(2)}s`, animationPlayState: rate > 0 ? "running" : "paused" }} />
          </div>
          <div style={{ ...small, fontSize: "2.9cqw", opacity: 0.6 }}>→ &nbsp; No. 000000 &nbsp; Cấp 2</div>
          <span aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, rgb(255 255 255 / .34), transparent 28%, transparent 70%, rgb(255 255 255 / .12))", pointerEvents: "none" }} />
        </div>
        {/* The terminal cover, with its two screws and the lead seal nobody may break. */}
        <div aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "4.5cqw 7cqw 0", padding: "3.6cqw 6cqw 4.4cqw", borderRadius: "2.5cqw 2.5cqw 0 0", background: "linear-gradient(rgb(0 0 0 / .5), rgb(0 0 0 / .72))", boxShadow: "inset 0 .5cqw 0 rgb(255 255 255 / .1)" }}>
          <span style={screw} />
          <span style={{ width: "5cqw", height: "5cqw", borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #c9c7c2, #6e6b66)", boxShadow: "0 0 0 .5cqw rgb(0 0 0 / .4)" }} />
          <span style={screw} />
        </div>
      </div>
    </div>
  )
}
