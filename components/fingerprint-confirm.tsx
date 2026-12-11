// FingerprintConfirm: confirm with a fingerprint (điểm chỉ). Press and hold, and a red-ink print fills in ridge by ridge; let go early and it fades back, hold to the end and onConfirm fires.
// From SenUI (https://senui.app/components/fingerprint-confirm/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"

const css = `
.sen-diemchi { display: inline-grid; justify-items: center; gap: .5em; padding: .25em; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
.sen-diemchi:disabled { cursor: not-allowed; opacity: .5; }
.sen-diemchi[aria-pressed="true"] { cursor: default; }
.sen-diemchi svg { transition: transform .18s ease-out; }
.sen-diemchi:active:not(:disabled):not([aria-pressed="true"]) svg { transform: scale(.96); }
.sen-diemchi-done { transform-box: fill-box; transform-origin: center; animation: sen-diemchi-press .4s cubic-bezier(.2, .9, .3, 1.3); }
@keyframes sen-diemchi-press { from { transform: scale(1.09); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .sen-diemchi svg { transition: none; } .sen-diemchi-done { animation: none; } }
`

const at = (cy: number, rx: number, ry: number, deg: number) => `${(50 + rx * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(cy + ry * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`
// Ring k of the whorl, from angle a0 round over the top to a1. The centre sinks a little as rings grow, the way a real print leans.
const ring = (k: number, a0: number, a1: number) => {
  const rx = 4.3 * k, ry = 5.2 * k, cy = 50 + k * 1.5
  return `M${at(cy, rx, ry, a0)}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${at(cy, rx, ry, a1)}`
}
/** The ridges of the print, from the core outwards, as SVG paths on a 100 × 120 box. */
export const RIDGES = [
  ring(1, 110, 430), ring(2, 80, 300), ring(2, 320, 420), ring(3, 130, 250), ring(3, 265, 410), ring(4, 120, 400),
  ring(5, 140, 215), ring(5, 228, 395), ring(6, 128, 330), ring(6, 342, 408), ring(7, 140, 290), ring(7, 302, 398),
  ring(8, 150, 262), ring(8, 276, 386),
  "M22 94Q50 85 78 94", "M26 101Q50 93 74 101", "M32 108Q50 101 68 108", "M40 114Q50 110 60 114",
]

export type FingerprintConfirmProps = {
  /** Called once, when the print is complete. */
  onConfirm?: () => void
  /** Controlled state. Leave it out and the print keeps its own. */
  confirmed?: boolean
  /** How long to hold, in ms. */
  duration?: number
  /** Width of the print in px. */
  size?: number
  /** Colour of the ink. */
  ink?: string
  /** The caption while waiting. */
  label?: string
  /** The caption once the print is made. */
  doneLabel?: string
  /** No pressing. */
  disabled?: boolean
  className?: string
  style?: CSSProperties
}

export function FingerprintConfirm({ onConfirm, confirmed, duration = 1300, size = 84, ink = "#b3261e", label = "Giữ để điểm chỉ", doneLabel = "Đã điểm chỉ", disabled, className, style }: FingerprintConfirmProps) {
  const id = `sen-diemchi-${useId().replace(/[^a-z0-9]/gi, "")}`
  const [own, setOwn] = useState(false)
  const done = confirmed ?? own
  const root = useRef<HTMLButtonElement>(null)
  const hold = useRef({ p: 0, dir: 0, raf: 0, last: 0 })

  // Ridge i starts when the ones before it are drawn, so the print grows from the core outwards.
  const paint = (p: number) => root.current?.querySelectorAll<SVGPathElement>("[data-ridge]").forEach((el, i) => {
    const f = Math.min(1, Math.max(0, p * RIDGES.length - i))
    el.style.strokeDashoffset = String(1 - f)
    el.style.opacity = f > 0 ? "1" : "0"
  })
  const finish = () => { hold.current.dir = 0; hold.current.p = 1; setOwn(true); onConfirm?.() }
  const tick = (now: number) => {
    const h = hold.current
    const dt = Math.min(50, now - h.last)
    h.last = now
    // Filling takes the whole duration; letting go drains it about three times faster.
    h.p = Math.min(1, Math.max(0, h.p + (h.dir > 0 ? dt / duration : -dt / (duration * 0.35))))
    paint(h.p)
    if (h.p >= 1) return finish()
    if (h.p <= 0 && h.dir < 0) { h.dir = 0; return }
    h.raf = requestAnimationFrame(tick)
  }
  const press = () => {
    const h = hold.current
    if (done || disabled || h.dir > 0) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish()
    cancelAnimationFrame(h.raf)
    h.dir = 1; h.last = performance.now()
    h.raf = requestAnimationFrame(tick)
  }
  const release = () => { if (hold.current.dir > 0) hold.current.dir = -1 }

  useEffect(() => { if (!done) hold.current.p = 0 }, [done])
  useEffect(() => { const h = hold.current; return () => cancelAnimationFrame(h.raf) }, [])

  const still: CSSProperties = { strokeDasharray: "1 1", strokeDashoffset: done ? 0 : 1, opacity: done ? 1 : 0 }
  return (
    <button ref={root} type="button" disabled={disabled} aria-pressed={done} className={`sen-diemchi${className ? ` ${className}` : ""}`} style={style}
      onPointerDown={(e) => { if (e.button === 0) press() }} onPointerUp={release} onPointerLeave={release} onPointerCancel={release} onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) press() }} onKeyUp={release}>
      <style href="sen-diemchi" precedence="default">{css}</style>
      <svg aria-hidden="true" width={size} height={size * 1.2} viewBox="0 0 100 120" fill="none" strokeLinecap="round" style={{ display: "block", overflow: "visible" }}>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          {/* Ink from a pad never prints evenly: coarse noise eats small patches out of the ridges. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -6 4.4" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
        <ellipse cx="50" cy="66" rx="41" ry="52" stroke={done ? ink : "currentColor"} strokeOpacity={done ? 0.55 : 0.3} strokeWidth="1.2" strokeDasharray={done ? undefined : "3 5"} />
        <g stroke="currentColor" strokeOpacity=".16" strokeWidth="2.6">{RIDGES.map((d, i) => <path key={i} d={d} />)}</g>
        <g className={done ? "sen-diemchi-done" : undefined} stroke={ink} strokeWidth="3" filter={`url(#${id})`}>
          {RIDGES.map((d, i) => <path key={i} data-ridge="" pathLength={1} d={d} style={still} />)}
        </g>
      </svg>
      <span style={{ fontSize: ".82em", fontWeight: 600, letterSpacing: ".02em", color: done ? ink : undefined, opacity: done ? 1 : 0.75 }}>{done ? doneLabel : label}</span>
    </button>
  )
}
