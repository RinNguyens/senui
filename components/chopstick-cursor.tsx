// ChopstickCursor: chopsticks as a cursor. Inside the area a pair of chopsticks follows the pointer and closes when you press; with them you can pick up any child and put it down somewhere else.
// From SenUI (https://senui.app/components/chopstick-cursor/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

// Each stick turns about the end the hand holds, so the tips are what open and close.
const css = `
.sen-duagap-pair { position: absolute; width: 0; height: 0; z-index: 9; pointer-events: none; transform: rotate(var(--sen-lean)); filter: drop-shadow(2px 5px 3px rgb(0 0 0 / .28)); }
.sen-duagap-stick { position: absolute; left: 0; transform-origin: 100% 50%; clip-path: polygon(0 30%, 100% 0, 100% 100%, 0 70%); transition: transform .09s ease-out; }
.sen-duagap-stick:first-child { transform: rotate(var(--sen-open)); }
.sen-duagap-stick:last-child { transform: rotate(calc(var(--sen-open) * -1)); }
.sen-duagap-pair[data-shut] .sen-duagap-stick:first-child { transform: rotate(1.3deg); }
.sen-duagap-pair[data-shut] .sen-duagap-stick:last-child { transform: rotate(-1.3deg); }
.sen-duagap-food { display: contents; }
.sen-duagap-food > * { transition: scale .15s ease-out; }
@media (prefers-reduced-motion: reduce) { .sen-duagap-stick, .sen-duagap-food > * { transition: none; } }
`

export type ChopstickCursorProps = {
  /** The things on the table. Each direct child can be picked up; lay them out with `style` or `className` on the area. */
  children?: ReactNode
  /** Let the chopsticks pick up and move the children. */
  pick?: boolean
  /** Called when a child is put down, with how far it now sits from where it started, in px. */
  onDrop?: (el: HTMLElement, x: number, y: number) => void
  /** Length of the chopsticks in px. */
  length?: number
  /** Colour of the wood. */
  color?: string
  /** Degrees the pair leans: 40 comes in from the lower right, as a right hand holds them. */
  lean?: number
  /** Hide the normal cursor inside the area. */
  hideCursor?: boolean
  className?: string
  style?: CSSProperties
}

export function ChopstickCursor({ children, pick = true, onDrop, length = 120, color = "#b9813f", lean = 40, hideCursor = true, className, style }: ChopstickCursorProps) {
  const root = useRef<HTMLDivElement>(null)
  const pair = useRef<HTMLDivElement>(null)
  const food = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const area = root.current, sticks = pair.current, table = food.current
    if (!area || !sticks || !table) return
    let held: HTMLElement | null = null
    let sx = 0, sy = 0, bx = 0, by = 0
    const follow = (e: PointerEvent) => {
      const r = area.getBoundingClientRect()
      sticks.style.left = `${e.clientX - r.left}px`; sticks.style.top = `${e.clientY - r.top}px`
      // `translate` is its own property, so whatever transform the child already has is left alone.
      if (held) held.style.translate = `${bx + e.clientX - sx}px ${by + e.clientY - sy}px`
    }
    const down = (e: PointerEvent) => {
      follow(e)
      sticks.dataset.shut = ""
      const hit = pick ? [...table.children].find((c) => c.contains(e.target as Node)) : undefined
      if (!(hit instanceof HTMLElement)) return
      e.preventDefault()
      held = hit; sx = e.clientX; sy = e.clientY
      bx = Number(hit.dataset.senX ?? 0); by = Number(hit.dataset.senY ?? 0)
      hit.style.scale = "1.08"; hit.style.zIndex = "8"; hit.style.position ||= "relative"
      area.setPointerCapture(e.pointerId)
    }
    const up = (e: PointerEvent) => {
      delete sticks.dataset.shut
      if (!held) return
      const x = bx + e.clientX - sx, y = by + e.clientY - sy
      held.dataset.senX = String(x); held.dataset.senY = String(y)
      held.style.scale = ""; held.style.zIndex = ""
      onDrop?.(held, x, y)
      held = null
    }
    area.addEventListener("pointermove", follow); area.addEventListener("pointerdown", down)
    area.addEventListener("pointerup", up); area.addEventListener("pointercancel", up)
    return () => {
      area.removeEventListener("pointermove", follow); area.removeEventListener("pointerdown", down)
      area.removeEventListener("pointerup", up); area.removeEventListener("pointercancel", up)
    }
  }, [pick, onDrop])
  const thick = Math.max(5, length * 0.055)
  const wood = `linear-gradient(90deg, color-mix(in srgb, ${color} 55%, #2a1608) 0, ${color} 26%, color-mix(in srgb, ${color} 88%, #fff) 60%, ${color} 84%, color-mix(in srgb, ${color} 60%, #2a1608) 84.5%)`
  return (
    <div ref={root} className={className} style={{ position: "relative", cursor: hideCursor ? "none" : undefined, touchAction: pick ? "none" : undefined, userSelect: "none", ...style }}>
      <style href="sen-dua-gap" precedence="default">{css}</style>
      <div ref={food} className="sen-duagap-food">{children}</div>
      {/* Until the pointer arrives the pair rests over the table, so the area never looks empty. */}
      <div ref={pair} aria-hidden="true" className="sen-duagap-pair" style={{ left: "58%", top: "42%", "--sen-lean": `${lean}deg`, "--sen-open": "6deg" } as CSSProperties}>
        {[0, 1].map((i) => <div key={i} className="sen-duagap-stick" style={{ top: -thick / 2, width: length, height: thick, background: wood }} />)}
      </div>
    </div>
  )
}
