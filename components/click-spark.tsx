// Click Spark: short lines burst out from wherever you click inside it, like a spark from a struck match.
// From SenUI (https://senui.app/components/click-spark/). MIT.
import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react"

const css = `
.sen-spark { position: relative; }
.sen-spark-b { position: absolute; width: 0; height: 0; pointer-events: none; z-index: 5; }
.sen-spark-l { position: absolute; left: 0; top: 0; width: 0; height: 0; transform: rotate(var(--sen-spark-a)); }
.sen-spark-l i { position: absolute; left: 0; top: calc(var(--sen-spark-w) / -2); width: var(--sen-spark-len); height: var(--sen-spark-w); border-radius: 9px;
  background: var(--sen-spark-c); transform-origin: 100% 50%; animation: sen-spark-fly var(--sen-spark-d) cubic-bezier(.16,.84,.36,1) both; }
@keyframes sen-spark-fly { 0% { transform: translateX(var(--sen-spark-r0)) scaleX(1); } 100% { transform: translateX(var(--sen-spark-r)) scaleX(0); } }
@keyframes sen-spark-fade { 0% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .sen-spark-l i { animation-name: sen-spark-fade; transform: translateX(calc(var(--sen-spark-r) * .6)) scaleX(.5); }
}
`

type Burst = { id: number; x: number; y: number; turn: number }

export type ClickSparkProps = {
  /** The area that sparks when clicked. */
  children?: ReactNode
  /** Colour of the lines. Defaults to the text colour. */
  color?: string
  /** How many lines in one burst. */
  count?: number
  /** Length of each line in px. */
  size?: number
  /** How far the lines fly, in px. */
  spread?: number
  /** Thickness of the lines in px. */
  thickness?: number
  /** 2 is twice as fast. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function ClickSpark({ children, color = "currentColor", count = 8, size = 12, spread = 30, thickness = 2, speed = 1, className, style }: ClickSparkProps) {
  const [bursts, setBursts] = useState<Burst[]>([])
  const n = useRef(0)
  const fire = (host: HTMLElement, x: number, y: number) => {
    const r = host.getBoundingClientRect(), id = ++n.current
    // Each burst turns a little, so quick clicks in one place do not stamp the same star.
    const turn = ((id * 0.618) % 1) * (360 / Math.max(1, count))
    setBursts((b) => [...b.slice(-11), { id, x: x - r.left - host.clientLeft, y: y - r.top - host.clientTop, turn }])
  }
  const down = (e: PointerEvent<HTMLDivElement>) => { if (e.button === 0) fire(e.currentTarget, e.clientX, e.clientY) }
  // A click from the keyboard (Enter or Space on a button inside) sparks from the middle of that button.
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (e.detail !== 0 || !(e.target instanceof Element)) return
    const t = e.target.getBoundingClientRect()
    fire(e.currentTarget, t.left + t.width / 2, t.top + t.height / 2)
  }
  const done = (id: number) => setBursts((b) => b.filter((x) => x.id !== id))
  const d = 520 / Math.max(0.1, speed)
  return (
    <div className={`sen-spark${className ? " " + className : ""}`} style={style} onPointerDown={down} onClick={click}>
      <style href="sen-click-spark" precedence="default">{css}</style>
      {children}
      {bursts.map((b) => (
        <span key={b.id} className="sen-spark-b" aria-hidden="true" onAnimationEnd={() => done(b.id)}
          style={{ left: b.x, top: b.y, "--sen-spark-c": color, "--sen-spark-len": `${size}px`, "--sen-spark-w": `${thickness}px`, "--sen-spark-r0": `${Math.max(2, spread * 0.15) - size}px`, "--sen-spark-r": `${spread - size}px`, "--sen-spark-d": `${d}ms` } as CSSProperties}>
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className="sen-spark-l" style={{ "--sen-spark-a": `${b.turn + (i * 360) / count}deg` } as CSSProperties}><i /></span>
          ))}
        </span>
      ))}
    </div>
  )
}
