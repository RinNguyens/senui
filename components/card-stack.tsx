// Card Stack: a deck of cards; drag or swipe the top one aside, or press an arrow key or a button, and it flies off and springs to the back of the deck.
// From SenUI (https://senui.app/components/card-stack/). MIT.
import { Children, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react"

// A damped spring (stiffness 200, damping 20, mass 1) sampled into a CSS linear() curve, so every card settles like one: a small overshoot, then rest.
const SPRING = (() => {
  const w = Math.sqrt(200), z = 20 / (2 * w), wd = w * Math.sqrt(1 - z * z), pts: string[] = []
  for (let i = 0; i < 32; i++) { const t = (i / 32) * 0.7; pts.push((1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))).toFixed(3)) }
  return `linear(${pts.join(",")},1)`
})()

const css = `
.sen-cstack{display:grid;justify-items:center;gap:18px}
.sen-cstack-stage{position:relative;border-radius:20px;outline:0;touch-action:pan-y}
.sen-cstack-stage:focus-visible{outline:2px solid currentColor;outline-offset:6px}
.sen-cstack-card{position:absolute;inset:0;border-radius:inherit;overflow:hidden;transform-origin:50% 100%;user-select:none;-webkit-user-select:none;box-shadow:0 1px 2px rgb(0 0 0/.08),0 14px 34px -10px rgb(0 0 0/.3);transition:transform var(--sen-cstack-t) cubic-bezier(.2,.9,.3,1.15),opacity calc(var(--sen-cstack-t)/2);transition:transform var(--sen-cstack-t) ${SPRING},opacity calc(var(--sen-cstack-t)/2)}
.sen-cstack-card[data-top]{cursor:grab}
.sen-cstack-card[data-drag]{cursor:grabbing}
.sen-cstack-card img{-webkit-user-drag:none}
.sen-cstack-bar{display:flex;align-items:center;gap:12px}
.sen-cstack-btn{display:grid;place-items:center;width:38px;height:38px;padding:0;border-radius:50%;border:1px solid color-mix(in srgb,currentColor 16%,transparent);background:none;color:inherit;cursor:pointer;transition:background-color .2s,scale .2s}
.sen-cstack-btn:hover{background:color-mix(in srgb,currentColor 7%,transparent)}
.sen-cstack-btn:active{scale:.92}
.sen-cstack-btn:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.sen-cstack-n{min-width:3.2em;text-align:center;font-size:13px;font-variant-numeric:tabular-nums;opacity:.6}
.sen-cstack-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:reduce){.sen-cstack-card{transition:none!important}}
`

// The same tilt for the same card and seed, on the server and in every browser.
function tilt(i: number, seed: number) {
  let h = Math.imul(i + 1, 374761393) ^ Math.imul(seed, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1
}

export type CardStackProps = {
  /** The cards, top first. Each child is one card and fills it. */
  children: ReactNode
  /** Card width in px; it shrinks on narrow screens. */
  width?: number
  /** Card height in px. */
  height?: number
  /** How far each card behind peeks out below the one in front, in px. */
  offset?: number
  /** How many cards show at once. */
  visible?: number
  /** Most a card behind is tilted, in degrees. */
  rotate?: number
  /** How far a drag must go, in px, before the card flies off. A quick flick also counts. */
  threshold?: number
  /** Show the two buttons and the count under the deck. */
  buttons?: boolean
  /** Called with the index of the card now on top. */
  onChange?: (index: number) => void
  /** Multiplies the speed of the flight and the spring. */
  speed?: number
  /** Changes the tilt of the cards behind. */
  seed?: number
  /** What a screen reader calls the deck. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function CardStack({ children, width = 260, height = 340, offset = 14, visible = 3, rotate = 4, threshold = 90, buttons = true, onChange, speed = 1, seed = 1, label = "Cards", className, style }: CardStackProps) {
  const cards = Children.toArray(children), n = cards.length
  const [order, setOrder] = useState(() => cards.map((_, i) => i))
  const [fly, setFly] = useState<{ i: number; dir: number; y: number } | null>(null)
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const timer = useRef(0), grip = useRef({ x: 0, y: 0, lx: 0, lt: 0, vx: 0 })
  if (order.length !== n) setOrder(cards.map((_, i) => i))
  useEffect(() => () => clearTimeout(timer.current), [])

  // While a card is in the air, the next one is already on top.
  const rest = fly ? order.filter((i) => i !== fly.i) : order
  const top = rest[0]

  const send = (dir: number, y = 0) => {
    if (n < 2) return
    let o = order
    if (fly) { clearTimeout(timer.current); o = [...order.slice(1), order[0]] }
    const next = [...o.slice(1), o[0]]
    setDrag(null)
    onChange?.(next[0])
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setOrder(next); setFly(null); return }
    setOrder(o)
    setFly({ i: o[0], dir, y })
    timer.current = window.setTimeout(() => { setOrder(next); setFly(null) }, 230 / speed)
  }

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    grip.current = { x: e.clientX, y: e.clientY, lx: e.clientX, lt: e.timeStamp, vx: 0 }
    setDrag({ x: 0, y: 0 })
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return
    const g = grip.current, dt = e.timeStamp - g.lt
    if (dt > 0) { g.vx = g.vx * 0.5 + ((e.clientX - g.lx) / dt) * 0.5; g.lx = e.clientX; g.lt = e.timeStamp }
    setDrag({ x: e.clientX - g.x, y: (e.clientY - g.y) * 0.35 })
  }
  const up = () => {
    if (!drag) return
    const vx = grip.current.vx
    if (Math.abs(drag.x) > threshold || (Math.abs(vx) > 0.6 && Math.abs(drag.x) > 20)) send(Math.sign(drag.x), drag.y)
    else setDrag(null)
  }

  const place = (i: number): CSSProperties => {
    if (fly?.i === i) return { transform: `translate(${fly.dir * 135}%,${fly.y}px) rotate(${fly.dir * 16}deg)`, zIndex: n + 1, transition: `transform ${230 / speed}ms cubic-bezier(.3,.7,.4,1)`, pointerEvents: "none" }
    const d = rest.indexOf(i)
    if (d === 0 && drag) return { transform: `translate(${drag.x}px,${drag.y}px) rotate(${drag.x * 0.06}deg)`, zIndex: n, transition: "none" }
    const k = Math.min(d, visible - 1)
    return { transform: `translateY(${k * offset}px) scale(${1 - k * 0.05}) rotate(${d ? tilt(i, seed) * rotate : 0}deg)`, zIndex: n - d, opacity: d < visible ? 1 : 0 }
  }

  const arrow = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>

  return (
    <div className={`sen-cstack ${className ?? ""}`} style={{ "--sen-cstack-t": `${700 / speed}ms`, ...style } as CSSProperties}>
      <style href="sen-card-stack" precedence="default">{css}</style>
      <div className="sen-cstack-stage" tabIndex={0} role="group" aria-roledescription="card stack" aria-label={label}
        style={{ width: `min(100%, ${width}px)`, height, marginBottom: (Math.min(visible, n) - 1) * offset }}
        onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); send(e.key === "ArrowLeft" ? -1 : 1) } }}>
        {cards.map((c, i) => (
          <div key={i} className="sen-cstack-card" style={place(i)} data-top={i === top || undefined} data-drag={(i === top && !!drag) || undefined}
            aria-hidden={i !== top || undefined} inert={i !== top}
            {...(i === top ? { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up } : {})}>
            {c}
          </div>
        ))}
      </div>
      <div className={buttons ? "sen-cstack-bar" : "sen-cstack-sr"}>
        {buttons && <button type="button" className="sen-cstack-btn" aria-label="Swipe left" onClick={() => send(-1)}>{arrow("M15 6l-6 6 6 6")}</button>}
        <span className="sen-cstack-n" aria-live="polite">{(top ?? 0) + 1} / {n}</span>
        {buttons && <button type="button" className="sen-cstack-btn" aria-label="Swipe right" onClick={() => send(1)}>{arrow("M9 6l6 6-6 6")}</button>}
      </div>
    </div>
  )
}
