// RideTracker: a ride tracker. A motorbike marker moves through the streets along the route toward the destination pin as `progress` goes from 0 to 1, with the minutes left counted down underneath.
// From SenUI (https://senui.app/components/ride-tracker/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

type Pt = [x: number, y: number]
// The route on a 300 × 124 map: right-angle turns through a grid of streets, as a ride through town goes.
const ROUTE: Pt[] = [[28, 100], [92, 100], [92, 64], [160, 64], [160, 28], [232, 28], [232, 64], [274, 64]]
const STREETS = "M0 100H300M0 64H300M0 28H300M28 0V124M92 0V124M160 0V124M232 0V124M274 0V124"

/** The point a share of the way (0 to 1) along a line of points. */
export function along(pts: Pt[], share: number): { x: number; y: number } {
  const legs = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]))
  let left = Math.min(1, Math.max(0, share)) * legs.reduce((a, b) => a + b, 0)
  for (let i = 0; i < legs.length; i++) {
    if (left <= legs[i] || i === legs.length - 1) {
      const u = legs[i] ? Math.min(1, left / legs[i]) : 0
      return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u }
    }
    left -= legs[i]
  }
  return { x: pts[0][0], y: pts[0][1] }
}

/** Whole minutes still to go, rounded up: a ride that is nearly there still says 1. */
export const minutesLeft = (progress: number, total: number) => Math.max(0, Math.ceil(total * (1 - Math.min(1, Math.max(0, progress))) - 1e-6))

export type RideTrackerProps = {
  /** How far along the route the bike is, from 0 to 1. */
  progress?: number
  /** Minutes the whole ride takes. */
  minutes?: number
  /** Where the ride ends. */
  to?: string
  /** The driver's name. */
  driver?: string
  /** The number plate. */
  plate?: string
  /** Widest it gets, in px. It shrinks with its container. */
  width?: number
  /** Colour of the bike and of the route already ridden. */
  accent?: string
  /** Colour of the streets and the text. Defaults to the text colour. */
  color?: string
  className?: string
  style?: CSSProperties
}

const clamp = (x: number) => Math.min(1, Math.max(0, x))

export function RideTracker({ progress = 0.4, minutes = 12, to = "Chợ Lớn", driver = "Anh Tư", plate = "59-X1 000.00", width = 340, accent = "#1f9d61", color = "currentColor", className, style }: RideTrackerProps) {
  // What is drawn runs after the prop, so a jump in `progress` becomes a ride and not a teleport.
  const [shown, setShown] = useState(clamp(progress))
  const pos = useRef(shown)
  useEffect(() => {
    const from = pos.current, target = clamp(progress)
    if (from === target) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { pos.current = target; setShown(target); return }
    const t0 = performance.now(), time = 500 + 1600 * Math.abs(target - from)
    let raf = requestAnimationFrame(function step(now: number) {
      const k = Math.min(1, (now - t0) / time), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2
      pos.current = from + (target - from) * e
      setShown(pos.current)
      if (k < 1) raf = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(raf)
  }, [progress])

  const here = along(ROUTE, shown), end = ROUTE[ROUTE.length - 1], start = ROUTE[0]
  const left = minutesLeft(shown, minutes)
  const line = "M" + ROUTE.map((p) => p.join(" ")).join("L")
  const tiny: CSSProperties = { fontSize: ".72em", opacity: 0.65, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }
  return (
    <div className={className} style={{ width: "100%", maxWidth: width, color, fontFamily: "system-ui, sans-serif", fontSize: 14, lineHeight: 1.25, borderRadius: 14, overflow: "hidden", border: "1px solid color-mix(in srgb, currentColor 16%, transparent)", background: "color-mix(in srgb, currentColor 5%, transparent)", ...style }}>
      <svg role="progressbar" aria-label={`${driver} đang tới ${to}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(shown * 100)} viewBox="0 0 300 124" width="100%" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
        <path d={STREETS} stroke="currentColor" strokeWidth="9" opacity=".07" strokeLinecap="butt" />
        <rect x="103" y="75" width="46" height="14" rx="4" fill={accent} opacity=".14" />
        <path d={line} stroke="currentColor" strokeWidth="2.5" strokeDasharray="1 6" opacity=".45" />
        <path d={line} stroke={accent} strokeWidth="4" pathLength={1} strokeDasharray={`${shown} 1`} />
        <circle cx={start[0]} cy={start[1]} r="4.5" fill={accent} /><circle cx={start[0]} cy={start[1]} r="1.8" fill="#fff" />
        <g transform={`translate(${end[0]} ${end[1]})`}>
          <path d="M0 0c-5-7-8.5-10.5-8.5-15a8.5 8.5 0 1 1 17 0c0 4.5-3.5 8-8.5 15Z" fill="currentColor" /><circle cy="-15" r="3.2" fill={accent} />
        </g>
        {/* The bike sits in a badge so it reads at any size; it faces the way it still has to go. */}
        <g transform={`translate(${here.x.toFixed(1)} ${here.y.toFixed(1)})`}>
          <circle r="13" fill={accent} opacity=".25" /><circle r="10.5" fill={accent} stroke="#fff" strokeWidth="1.5" />
          <g transform={`scale(${end[0] < here.x ? -1 : 1} 1)`} stroke="#fff" strokeWidth="1.3">
            <circle cx="-4.6" cy="3.6" r="2.1" /><circle cx="4.8" cy="3.6" r="2.1" />
            <path d="M-4.6 3.6-1.5.3H2.6L4.8 3.6M2.6.3 1.8-2.8H4M-1.2-3.4 2-2.6M-1.2-3.6-1.8.3" />
            <circle cx="-.8" cy="-5.6" r="1.7" fill="#fff" stroke="none" />
          </g>
        </g>
      </svg>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 14px 11px", borderTop: "1px solid color-mix(in srgb, currentColor 12%, transparent)" }}>
        <div style={{ minWidth: 0 }}>
          <div aria-live="polite" style={{ fontWeight: 800, fontSize: "1.25em", letterSpacing: "-.01em", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{left > 0 ? `Còn ${left} phút` : "Đã tới nơi"}</div>
          <div style={tiny}>tới {to}</div>
        </div>
        <div style={{ minWidth: 0, textAlign: "right" }}>
          <div style={tiny}>{driver}</div>
          <div style={{ display: "inline-block", marginTop: 2, padding: "1px 6px", borderRadius: 4, background: "#fff", color: "#16181c", border: "1px solid #16181c", fontFamily: "ui-monospace, monospace", fontSize: ".72em", fontWeight: 700, whiteSpace: "nowrap" }}>{plate}</div>
        </div>
      </div>
    </div>
  )
}
