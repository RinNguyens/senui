// Swipe Deck: a stack of cards you fling left or right, with spring physics, stamps that fade in as you drag, and buttons and keys that do the same.
// From SenUI (https://senui.app/components/swipe-deck/). MIT. Needs motion.
import { useEffect, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react"

export type SwipeDirection = "left" | "right"

export type SwipeDeckProps = {
  /** The cards, top first. */
  cards: ReactNode[]
  /** Called when a card leaves, with its index in `cards` and the side it went. */
  onSwipe?: (index: number, direction: SwipeDirection) => void
  /** Start again from the first card when the last one has gone. */
  loop?: boolean
  /** Words on the stamps and the buttons: [left, right]. */
  labels?: [string, string]
  /** How far, in pixels, a card has to be dragged to leave. A quick flick also counts. */
  threshold?: number
  /** How many cards show in the stack behind the top one. */
  depth?: number
  /** Shown when every card has gone and `loop` is off. */
  empty?: ReactNode
  className?: string
  style?: CSSProperties
}

const CSS = `
.sen-swipe{position:relative;display:grid;gap:16px;justify-items:center;width:100%}
.sen-swipe-stack{position:relative;width:100%;aspect-ratio:3/4;max-width:var(--sen-swipe-width,320px)}
.sen-swipe-card{position:absolute;inset:0;border-radius:20px;background:var(--sen-swipe-card,#fff);color:#1a1a1a;box-shadow:0 1px 2px rgb(0 0 0/.08),0 12px 32px -12px rgb(0 0 0/.28);overflow:hidden;touch-action:pan-y;user-select:none}
.sen-swipe-card[data-top]{cursor:grab}.sen-swipe-card[data-top]:active{cursor:grabbing}
.sen-swipe-stamp{position:absolute;top:22px;padding:4px 12px;border:3px solid;border-radius:8px;font:800 22px/1.1 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;pointer-events:none}
.sen-swipe-buttons{display:flex;gap:12px}
.sen-swipe-buttons button{min-width:96px;height:40px;padding:0 18px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;font:600 14px system-ui,sans-serif;cursor:pointer}
.sen-swipe-buttons button:focus-visible,.sen-swipe-stack:focus-visible{outline:2px solid var(--sen-swipe-ring,#e8452c);outline-offset:3px}
.sen-swipe-buttons button:disabled{opacity:.4;cursor:default}
`

function TopCard({ children, labels, threshold, calm, onGone, fling }: { children: ReactNode; labels: [string, string]; threshold: number; calm: boolean; onGone: (d: SwipeDirection) => void; fling: SwipeDirection | null }) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-240, 240], [-16, 16])
  const nope = useTransform(x, [-threshold, -24], [1, 0])
  const like = useTransform(x, [24, threshold], [0, 1])
  const [leaving, setLeaving] = useState(false)
  const go = (d: SwipeDirection) => {
    if (leaving) return
    setLeaving(true)
    if (calm) { onGone(d); return }
    animate(x, (d === "left" ? -1 : 1) * 640, { type: "spring", stiffness: 260, damping: 32, velocity: x.getVelocity() }).then(() => onGone(d))
  }
  // A button or arrow key asked this card to leave.
  useEffect(() => { if (fling) go(fling) }, [fling])
  return (
    <motion.div className="sen-swipe-card" data-top="" style={{ x, rotate, zIndex: 10 }} initial={calm ? false : { scale: 0.95, y: 24 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} drag={leaving ? false : "x"} dragSnapToOrigin={!leaving} dragElastic={0.9}
      onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > threshold || Math.abs(info.velocity.x) > 600) go(info.offset.x < 0 ? "left" : "right") }}>
      {children}
      <motion.span aria-hidden="true" className="sen-swipe-stamp" style={{ right: 22, color: "#d23c3c", rotate: 12, opacity: nope }}>{labels[0]}</motion.span>
      <motion.span aria-hidden="true" className="sen-swipe-stamp" style={{ left: 22, color: "#1c9a5c", rotate: -12, opacity: like }}>{labels[1]}</motion.span>
    </motion.div>
  )
}

export function SwipeDeck({ cards, onSwipe, loop = false, labels = ["Nope", "Like"], threshold = 110, depth = 2, empty = "That's all.", className, style }: SwipeDeckProps) {
  const calm = !!useReducedMotion()
  const [at, setAt] = useState(0)
  const [fling, setFling] = useState<SwipeDirection | null>(null)
  const n = cards.length
  const left = loop ? n : Math.max(0, n - at)
  const index = (i: number) => (loop ? (at + i) % n : at + i)
  const gone = (d: SwipeDirection) => { onSwipe?.(index(0), d); setFling(null); setAt((a) => a + 1) }
  const press = (d: SwipeDirection) => { if (left > 0) setFling(d) }
  const keys = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") { press("left"); e.preventDefault() } else if (e.key === "ArrowRight") { press("right"); e.preventDefault() } }
  const shown = Array.from({ length: Math.min(left, depth + 1) }, (_, i) => i).reverse()
  return (
    <div className={`sen-swipe${className ? ` ${className}` : ""}`} style={style}>
      <style>{CSS}</style>
      <div className="sen-swipe-stack" style={{ marginBottom: Math.min(depth, Math.max(0, left - 1)) * 24 }} tabIndex={0} role="group" aria-roledescription="card stack" aria-label={`Card ${Math.min(n, index(0) + 1)} of ${n}. Left and right arrows to choose.`} onKeyDown={keys}>
        {shown.map((i) => i === 0
          ? <TopCard key={at} labels={labels} threshold={threshold} calm={calm} onGone={gone} fling={fling}>{cards[index(0)]}</TopCard>
          : (
            <motion.div key={at + i} className="sen-swipe-card" aria-hidden="true" initial={false}
              animate={{ scale: 1 - i * 0.05, y: i * 24, opacity: 1 - i * 0.2 }} transition={calm ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }} style={{ zIndex: 10 - i }}>
              {cards[index(i)]}
            </motion.div>
          ))}
        {left === 0 && <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>{empty}</div>}
      </div>
      <div className="sen-swipe-buttons">
        <button type="button" onClick={() => press("left")} disabled={left === 0 || !!fling}>{labels[0]}</button>
        <button type="button" onClick={() => press("right")} disabled={left === 0 || !!fling}>{labels[1]}</button>
      </div>
    </div>
  )
}
