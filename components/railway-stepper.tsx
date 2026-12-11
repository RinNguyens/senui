// RailwayStepper: a route stepper. The steps are stations on a railway line and a small train runs along it to the current one, slower for a longer leg, turning round when it has to go back.
// From SenUI (https://senui.app/components/railway-stepper/), first published in vnlogos Studio. MIT.
import { useEffect, useState, type CSSProperties } from "react"

const EASE = "cubic-bezier(.45, 0, .25, 1)"
const css = `
.sen-tau-thong-nhat { container-type: inline-size; }
.sen-tau-thong-nhat-train { transition: left var(--sen-tau-thong-nhat-t) ${EASE}; }
.sen-tau-thong-nhat-done { transition: width var(--sen-tau-thong-nhat-t) ${EASE}; }
.sen-tau-thong-nhat-train[data-run] svg { animation: sen-tau-thong-nhat-rock .26s ease-in-out infinite alternate; }
.sen-tau-thong-nhat-stop { transition: opacity .3s; }
@keyframes sen-tau-thong-nhat-rock { from { transform: translateY(0) rotate(-.7deg); } to { transform: translateY(-1px) rotate(.7deg); } }
/* On a narrow line the names would run into each other, so every other one drops a row. */
@container (max-width: 460px) { .sen-tau-thong-nhat-stop:nth-of-type(even) > span:last-child { transform: translateY(1.3em); } }
@media (prefers-reduced-motion: reduce) { .sen-tau-thong-nhat-train, .sen-tau-thong-nhat-done { transition: none; } .sen-tau-thong-nhat-train[data-run] svg { animation: none; } }
`

const STATIONS = ["Hà Nội", "Vinh", "Huế", "Đà Nẵng", "Nha Trang", "Sài Gòn"]

export type RailwayStepperProps = {
  /** The stations, in order along the line. */
  stations?: string[]
  /** Index of the station the train is at. Change it and the train runs there. */
  current?: number
  /** Called with the index when a station is picked. */
  onChange?: (index: number) => void
  /** Colour of the train, the line already travelled and the stations passed. */
  color?: string
  /** Seconds the train takes per leg. */
  pace?: number
  /** What a screen reader calls the whole line. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function RailwayStepper({ stations = STATIONS, current = 0, onChange, color = "#2f6fc0", pace = 0.45, ariaLabel = "Hành trình", className, style }: RailwayStepperProps) {
  const last = Math.max(0, stations.length - 1)
  const fit = (i: number) => Math.min(last, Math.max(0, Math.round(i)))
  const [at, setAt] = useState(fit(current))
  const [seen, setSeen] = useState(current)
  const [run, setRun] = useState({ dir: 1, secs: 0, on: false })
  const move = (to: number) => {
    if (to === at) return
    setRun({ dir: to > at ? 1 : -1, secs: 0.5 + pace * Math.abs(to - at), on: true })
    setAt(to)
  }
  // The prop moves the train; so does a click. Whichever came last wins.
  if (seen !== current) { setSeen(current); move(fit(current)) }
  useEffect(() => {
    if (!run.on) return
    const t = setTimeout(() => setRun((r) => ({ ...r, on: false })), run.secs * 1000)
    return () => clearTimeout(t)
  }, [run])

  const share = (i: number) => (last ? (i / last) * 100 : 50)
  const bar: CSSProperties = { position: "absolute", left: -30, right: -30, top: 25, height: 2, borderRadius: 1 }
  return (
    <div role="group" aria-label={ariaLabel} className={`sen-tau-thong-nhat${className ? ` ${className}` : ""}`}
      style={{ width: "100%", fontFamily: "system-ui, sans-serif", fontSize: 12, lineHeight: 1.3, "--sen-tau-thong-nhat-t": `${run.secs}s`, ...style } as CSSProperties}>
      <style href="sen-tau-thong-nhat" precedence="default">{css}</style>
      <div style={{ position: "relative", height: 72, margin: "0 36px" }}>
        {/* The rail, the sleepers under it, and the part of the line already travelled. */}
        <div aria-hidden="true" style={{ ...bar, background: "currentColor", opacity: 0.3 }} />
        <div aria-hidden="true" style={{ ...bar, top: 27, height: 4, background: "repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 9px)", opacity: 0.2 }} />
        <div aria-hidden="true" className="sen-tau-thong-nhat-done" style={{ ...bar, left: 0, right: "auto", width: `${share(at)}%`, background: color }} />
        {stations.map((name, i) => (
          <button key={i} type="button" className="sen-tau-thong-nhat-stop" aria-current={i === at ? "step" : undefined} onClick={() => { move(i); onChange?.(i) }}
            style={{ position: "absolute", left: `${share(i)}%`, top: 15, transform: "translateX(-50%)", display: "grid", justifyItems: "center", gap: 6, padding: "5px 5px 0", border: 0, background: "none", color: "inherit", font: "inherit", cursor: "pointer", opacity: i > at ? 0.6 : 1 }}>
            <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: "50%", background: i <= at ? color : "currentColor", boxShadow: i === at ? `0 0 0 3px color-mix(in srgb, ${color} 30%, transparent)` : undefined }} />
            <span style={{ whiteSpace: "nowrap", fontWeight: i === at ? 700 : 500 }}>{name}</span>
          </button>
        ))}
        <div aria-hidden="true" className="sen-tau-thong-nhat-train" data-run={run.on || undefined} style={{ position: "absolute", left: `${share(at)}%`, top: 4, width: 70, marginLeft: -35, pointerEvents: "none" }}>
          {/* Drawn heading right; mirrored when the next station is behind it. */}
          <svg viewBox="0 0 70 21" width="70" height="21" style={{ display: "block", overflow: "visible", scale: `${run.dir} 1` }}>
            <g>
              <path d="M32 15.5h4" stroke="currentColor" strokeWidth="1.4" />
              <rect x="1" y="4" width="31" height="12.5" rx="2" fill={color} />
              <rect x="1" y="10.6" width="31" height="2.6" fill="#f4efe2" /><rect x="1" y="13.2" width="31" height="1" fill="#c9372c" />
              {[4, 11, 18, 25].map((x) => <rect key={x} x={x} y="6" width="4.6" height="3.4" rx=".6" fill="#f4efe2" opacity=".9" />)}
              <path d="M36 16.5V6a2 2 0 0 1 2-2h21.5c2.2 0 3.6 1 4.8 3l3.5 6c.6 1 .2 3.5-1.8 3.5Z" fill={color} />
              <path d="M36 10.6h31l1.2 2.6H36Z" fill="#f4efe2" /><path d="M36 13.2h32.6l.2 1H36Z" fill="#c9372c" />
              <path d="M57.5 5.8h3.2l2.2 3.6h-5.4Z" fill="#f4efe2" opacity=".9" />
              <rect x="40" y="5.8" width="9" height="2.6" rx=".6" fill="#000" opacity=".28" />
              <circle cx="68" cy="14.6" r="1" fill="#ffd66b" />
              {[6, 12, 21, 27, 41, 47, 57, 63].map((x) => <circle key={x} cx={x} cy="18" r="2.2" fill="currentColor" />)}
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}
