// Milestone: the kilometre stone at the side of a Vietnamese road, white with a red cap, showing a place and how far it is. The distance rolls up like an odometer when it comes into view, which makes it a stat counter.
// From SenUI (https://senui.app/components/milestone/), first published in vnlogos Studio. MIT.
import { useLayoutEffect, useRef, type CSSProperties } from "react"

/** Where each digit wheel of an odometer stands for a value, left to right, from 0 to 10. The last wheel turns all the time; every other one only steps while the wheel to its right goes from 9 to 0. */
export function odometer(value: number, wheels: number) {
  const x = Math.max(0, value)
  return Array.from({ length: wheels }, (_, i) => {
    const k = wheels - 1 - i, p = x / 10 ** k, whole = Math.floor(p)
    return (whole % 10) + (k === 0 ? p - whole : Math.max(0, ((x / 10 ** (k - 1)) % 10) - 9))
  })
}

export type MilestoneProps = {
  /** The place the road leads to. */
  place?: string
  /** How far it is. Whole numbers. */
  distance?: number
  /** The road, painted on the cap: "QL1A", "ĐT741". */
  road?: string
  /** The unit after the number. */
  unit?: string
  /** Colour of the cap. Red is a national road, green a provincial one. */
  cap?: string
  /** Seconds the number takes to roll up. */
  duration?: number
  /** The widest it grows, in px. It shrinks with its container. */
  width?: number
  className?: string
  style?: CSSProperties
}

export function Milestone({ place = "Hà Nội", distance = 35, road = "QL1A", unit = "km", cap = "#c8201a", duration = 1.6, width = 150, className, style }: MilestoneProps) {
  const target = Math.max(0, Math.round(distance))
  const wheels = String(target).length
  const root = useRef<HTMLDivElement>(null)
  const strips = useRef<(HTMLSpanElement | null)[]>([])
  const shown = useRef<number | null>(null)

  // The server paints the final number. In the browser it drops to zero before the first paint and rolls up once the stone is on screen.
  useLayoutEffect(() => {
    const paint = (x: number) => odometer(x, wheels).forEach((p, i) => {
      const el = strips.current[i]
      if (!el) return
      el.style.transform = `translateY(${((-p / 11) * 100).toFixed(3)}%)`
      // A leading wheel shows nothing until the number reaches it, so 7 never reads 07.
      const k = wheels - 1 - i
      el.style.opacity = String(k === 0 ? 1 : Math.min(1, Math.max(0, x - (10 ** k - 1))))
    })
    const from = shown.current ?? 0
    const el = root.current
    if (!el || from === target || matchMedia("(prefers-reduced-motion: reduce)").matches) { shown.current = target; paint(target); return }
    paint(from)
    let raf = 0, t0 = 0
    const step = (now: number) => {
      t0 ||= now
      const u = Math.min(1, (now - t0) / (duration * 1000)), x = from + (target - from) * (1 - (1 - u) ** 3)
      shown.current = x
      paint(x)
      if (u < 1) raf = requestAnimationFrame(step)
    }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); raf = requestAnimationFrame(step) } }, { threshold: 0.5 })
    io.observe(el)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [target, wheels, duration])

  // The stone is a block with a half-round top: the corner radius is half its width, which is about a third of its height.
  const shape: CSSProperties = { position: "absolute", inset: 0, borderRadius: "50% 50% 3% 3% / 34.5% 34.5% 2% 2%", overflow: "hidden" }
  const font = "'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif"
  return (
    <div ref={root} className={className} role="img" aria-label={`Cột cây số ${road}: ${place} ${target} ${unit}`}
      style={{ position: "relative", width: "100%", maxWidth: width, paddingBottom: "4cqw", containerType: "inline-size", ...style }}>
      {/* Its shadow on the verge. */}
      <svg aria-hidden="true" viewBox="0 0 100 12" style={{ position: "absolute", left: 0, bottom: 0, width: "100%" }}>
        <ellipse cx="52" cy="6" rx="46" ry="3.8" fill="rgb(0 0 0 / .26)" />
      </svg>
      <div style={{ position: "relative", width: "72cqw", height: "104cqw", margin: "0 auto 0 9cqw" }}>
        {/* The side of the block, seen a little from the right. */}
        <div aria-hidden="true" style={{ ...shape, transform: "translate(9cqw, -2.6cqw)", background: "linear-gradient(90deg, #b9b3a5, #9c968a)" }}>
          <div style={{ height: "41%", background: `color-mix(in srgb, ${cap} 62%, #000)` }} />
        </div>
        <div style={{ ...shape, background: "linear-gradient(100deg, #fbfaf5, #ece9df 70%, #dcd8cc)", boxShadow: "inset -.8cqw 0 0 rgb(0 0 0 / .06)", color: "#1b1a18", fontFamily: font, fontStretch: "condensed", textAlign: "center" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: "41%", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: "5cqw", background: `linear-gradient(100deg, color-mix(in srgb, ${cap} 88%, #fff), ${cap} 60%)`, color: "#fff", fontSize: "11cqw", fontWeight: 700, letterSpacing: ".02em" }}>{road}</div>
          <div style={{ position: "absolute", left: "6%", right: "6%", top: "46%", fontSize: "9.4cqw", fontWeight: 700, lineHeight: 1.05, textTransform: "uppercase", textWrap: "balance" }}>{place}</div>
          <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: "7%", display: "flex", justifyContent: "center", alignItems: "baseline", gap: "1.6cqw", fontWeight: 700 }}>
            <span style={{ display: "flex", fontSize: "23cqw", lineHeight: 1, fontVariantNumeric: "tabular-nums", letterSpacing: "-.02em" }}>
              {Array.from({ length: wheels }, (_, i) => (
                <span key={`${wheels}-${i}`} style={{ position: "relative", display: "block", height: "1em", overflow: "hidden" }}>
                  <span ref={(el) => { strips.current[i] = el }} style={{ display: "block", transform: `translateY(${((-odometer(target, wheels)[i] / 11) * 100).toFixed(3)}%)` }}>
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, n) => <span key={n} style={{ display: "block", height: "1em" }}>{d}</span>)}
                  </span>
                </span>
              ))}
            </span>
            <span style={{ fontSize: "9cqw" }}>{unit}</span>
          </div>
          {/* Weather: grime collects towards the foot of the stone. */}
          <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(transparent 70%, rgb(90 80 60 / .16))" }} />
        </div>
      </div>
      {/* The grass that always grows up around its foot. */}
      <svg aria-hidden="true" viewBox="0 0 100 12" style={{ position: "absolute", left: 0, bottom: "1cqw", width: "100%" }}>
        <path d="M8 9q2-7 4-9q-1 6 1 9zM14 9q3-5 7-6q-4 3-4 6zM78 9q1-6 4-8q-1 5 0 8zM84 9q3-4 7-5q-4 3-4 5zM88 9q1-5 3-6q0 4-1 6z" fill="#6f8a3c" />
      </svg>
    </div>
  )
}
