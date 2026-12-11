// Reorder List: a list you sort by dragging, where the row in your hand leans with the pull and the others spring out of its way; the keyboard and screen readers can do the same.
// From SenUI (https://senui.app/components/reorder-list/). MIT.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"

// A damped spring sampled into a CSS linear() easing: a little overshoot, then settled.
const SPRING = "linear(" + Array.from({ length: 31 }, (_, i) => { const t = i / 30 * 5.2; return i === 30 ? 1 : +(1 - Math.exp(-t * 1.25) * (Math.cos(t * 2.1) + 0.6 * Math.sin(t * 2.1))).toFixed(3) }).join(",") + ")"

const css = `
.sen-rl { --sen-rl-ease: cubic-bezier(.25, 1.3, .45, 1); list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
@supports (transition-timing-function: linear(0, 1)) { .sen-rl { --sen-rl-ease: ${SPRING}; } }
.sen-rl-i { position: relative; display: flex; align-items: center; gap: 10px; padding: 10px 14px 10px 8px; border-radius: 12px; background: var(--sen-rl-surface); border: 1px solid color-mix(in srgb, currentColor 13%, transparent); user-select: none; -webkit-user-select: none; transition: transform var(--sen-rl-dur) var(--sen-rl-ease), box-shadow .25s, scale .25s; }
.sen-rl-i[data-lift] { z-index: 2; scale: 1.03; cursor: grabbing; backdrop-filter: blur(14px); box-shadow: 0 18px 36px -12px rgb(0 0 0 / .4), 0 3px 8px rgb(0 0 0 / .12); }
.sen-rl-i[data-drag] { transition: box-shadow .25s, scale .25s, rotate .35s cubic-bezier(.3, 1.4, .5, 1); }
.sen-rl-h { display: grid; place-items: center; flex: none; width: 28px; height: 32px; padding: 0; border: 0; border-radius: 8px; background: none; color: inherit; opacity: .45; cursor: grab; touch-action: none; }
.sen-rl-h:hover, .sen-rl-i[data-lift] .sen-rl-h { opacity: 1; color: var(--sen-rl-accent); }
.sen-rl-h:focus-visible { outline: 2px solid var(--sen-rl-accent); outline-offset: 1px; opacity: 1; }
.sen-rl-n { margin-left: auto; font-variant-numeric: tabular-nums; font-size: .8em; opacity: .45; }
.sen-rl-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .sen-rl-i { transition: none !important; } }
`

export type ReorderListProps<T> = {
  /** The items, in their starting order. */
  items: T[]
  /** Called with the items in their new order after a drop. */
  onReorder?: (items: T[]) => void
  /** How to draw an item. Defaults to the item as text. */
  render?: (item: T, index: number) => ReactNode
  /** A stable, unique key for an item. Defaults to String(item). */
  getKey?: (item: T) => string
  /** The item's name, read aloud as it moves. Defaults to String(item). */
  label?: (item: T) => string
  /** The sentence read aloud on pick, move, drop and cancel. Positions count from 1. */
  say?: (what: "pick" | "move" | "drop" | "cancel", label: string, position: number, total: number) => string
  /** Colour of the handle in use and of the focus ring. */
  accent?: string
  /** Background of a row. A solid colour keeps rows opaque while one passes over another. */
  surface?: string
  /** Multiplies the pace of the springs. */
  speed?: number
  className?: string
  style?: CSSProperties
}

const SAY: NonNullable<ReorderListProps<unknown>["say"]> = (what, l, p, n) =>
  what === "pick" ? `Picked up ${l}, position ${p} of ${n}. Arrow keys move it, space drops it, escape cancels.`
    : what === "move" ? `${l}, position ${p} of ${n}.` : what === "drop" ? `${l} dropped at position ${p} of ${n}.` : `Cancelled. ${l} is back at position ${p} of ${n}.`

type Drag = { key: string; from: number; to: number; y0: number; x0: number; tops: number[]; mids: number[]; step: number; sign: number; vy: number; ly: number; lt: number; dy: number; timer: number }

export function ReorderList<T>({ items, onReorder, render, getKey = String, label = String, say = SAY, accent = "#3b82f6", surface = "color-mix(in srgb, currentColor 5%, transparent)", speed = 1, className, style }: ReorderListProps<T>) {
  const ids = items.map(getKey).join("\u0000")
  const [order, setOrder] = useState(items)
  const [held, setHeld] = useState<{ key: string; from: number; snap: T[] } | null>(null)
  const [msg, setMsg] = useState("")
  const rows = useRef(new Map<string, HTMLLIElement>())
  const flip = useRef<Map<string, DOMRect> | null>(null)
  const drag = useRef<Drag | null>(null)
  const help = useId()
  // The row picked with the keyboard: React may move its node while sorting, so focus is put back.
  const focus = useRef("")
  const live = useRef({ order, held })
  live.current = { order, held }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setOrder(items), [ids])
  useEffect(() => () => clearTimeout(drag.current?.timer), [])

  // FLIP: after the order changes, each row starts where it was on screen and springs to its new place.
  const remember = () => { flip.current = new Map([...rows.current].map(([k, el]) => [k, el.getBoundingClientRect()])) }
  useLayoutEffect(() => {
    const first = flip.current
    if (!first) return
    flip.current = null
    for (const [k, el] of rows.current) {
      const a = first.get(k)
      if (!a) continue
      const dy = a.top - el.getBoundingClientRect().top
      if (!dy && !el.style.transform) continue
      el.style.transition = "none"; el.style.transform = `translateY(${dy}px)`
    }
    void document.body.offsetHeight
    for (const el of rows.current.values()) { el.style.transition = ""; el.style.transform = "" }
    if (focus.current) { rows.current.get(focus.current)?.querySelector("button")?.focus(); focus.current = "" }
  }, [order])
  const letGo = () => {
    const { held: h, order: o } = live.current
    if (!h) return
    setHeld(null)
    const i = o.findIndex((it) => getKey(it) === h.key)
    setMsg(say("drop", label(o[i]), i + 1, o.length))
    if (i !== h.from) onReorder?.(o)
  }

  const commit = (next: T[]) => { remember(); setOrder(next) }
  const move = (list: T[], from: number, to: number) => { const n = [...list]; n.splice(to, 0, ...n.splice(from, 1)); return n }

  const down = (e: PointerEvent<HTMLLIElement>, key: string) => {
    const t = e.target as HTMLElement
    if (e.button !== 0 || held || (t.closest("a,button,input,select,textarea,[contenteditable]") && !t.closest(".sen-rl-h"))) return
    if (e.pointerType !== "mouse" && !t.closest(".sen-rl-h")) return
    const els = order.map((it) => rows.current.get(getKey(it))!)
    const r = els.map((el) => el.getBoundingClientRect()), from = order.findIndex((it) => getKey(it) === key)
    const li = e.currentTarget, box = r[from]
    li.setPointerCapture(e.pointerId)
    li.dataset.lift = ""; li.dataset.drag = ""
    drag.current = { key, from, to: from, y0: e.clientY, x0: e.clientX, tops: r.map((b) => b.top), mids: r.map((b) => b.top + b.height / 2), step: box.height + (r[1] ? Math.abs(r[1].top - r[0].bottom) : 8), sign: e.clientX < box.left + box.width / 2 ? -1 : 1, vy: 0, ly: e.clientY, lt: e.timeStamp, dy: 0, timer: 0 }
  }
  const drift = (e: PointerEvent<HTMLLIElement>) => {
    const d = drag.current
    if (!d) return
    const dy = e.clientY - d.y0, dt = Math.max(1, e.timeStamp - d.lt)
    d.vy = d.vy * 0.7 + ((e.clientY - d.ly) / dt) * 0.3; d.ly = e.clientY; d.lt = e.timeStamp; d.dy = dy
    // Held at one end, the far end trails behind the pull, so the row leans with the speed.
    const lean = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Math.max(-4, Math.min(4, d.vy * 2.2 * d.sign))
    const li = e.currentTarget
    li.style.transform = `translate(${(e.clientX - d.x0) * 0.12}px, ${dy}px)`
    li.style.rotate = `${lean}deg`
    // When the hand stops, the row swings back upright.
    clearTimeout(d.timer); d.timer = window.setTimeout(() => { li.style.rotate = ""; d.vy = 0 }, 90)
    const mid = d.mids[d.from] + dy
    let to = d.from
    d.mids.forEach((m, i) => { if (i < d.from && mid < m) to = Math.min(to, i); if (i > d.from && mid > m) to = Math.max(to, i) })
    d.to = to
    order.forEach((it, i) => {
      if (i === d.from) return
      const el = rows.current.get(getKey(it))!
      el.style.transform = i >= to && i < d.from ? `translateY(${d.step}px)` : i <= to && i > d.from ? `translateY(${-d.step}px)` : ""
    })
  }
  const up = (e: PointerEvent<HTMLLIElement>, cancel = false) => {
    const d = drag.current
    if (!d) return
    drag.current = null
    clearTimeout(d.timer)
    const li = e.currentTarget
    delete li.dataset.lift; delete li.dataset.drag
    li.style.rotate = ""
    const to = cancel ? d.from : d.to
    remember()
    for (const el of rows.current.values()) { el.style.transition = "none"; el.style.transform = "" }
    if (to !== d.from) {
      const next = move(order, d.from, to)
      setOrder(next); onReorder?.(next)
      setMsg(say("drop", label(order[d.from]), to + 1, order.length))
    } else setOrder([...order])
  }

  const key = (e: KeyboardEvent, k: string, i: number) => {
    const n = order.length, item = order[i]
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault()
      if (!held) { setHeld({ key: k, from: i, snap: order }); setMsg(say("pick", label(item), i + 1, n)) }
      else letGo()
    } else if (held && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault()
      const to = Math.max(0, Math.min(n - 1, i + (e.key === "ArrowUp" ? -1 : 1)))
      if (to !== i) { focus.current = k; commit(move(order, i, to)); setMsg(say("move", label(item), to + 1, n)) }
    } else if (held && e.key === "Escape") {
      e.preventDefault()
      focus.current = k; commit(held.snap); setHeld(null); setMsg(say("cancel", label(item), held.from + 1, n))
    }
  }

  return (
    <div className={className} style={{ "--sen-rl-accent": accent, "--sen-rl-surface": surface, "--sen-rl-dur": `${0.55 / speed}s`, ...style } as CSSProperties}>
      <style href="sen-reorder-list" precedence="default">{css}</style>
      <ul className="sen-rl">
        {order.map((it, i) => {
          const k = getKey(it)
          return (
            <li key={k} className="sen-rl-i" data-lift={held?.key === k ? "" : undefined}
              ref={(el) => { if (el) rows.current.set(k, el); else rows.current.delete(k) }}
              onPointerDown={(e) => down(e, k)} onPointerMove={drift} onPointerUp={(e) => up(e)} onPointerCancel={(e) => up(e, true)}
              onLostPointerCapture={(e) => up(e)}>
              <button type="button" className="sen-rl-h" aria-label={`Move ${label(it)}`} aria-describedby={help} aria-pressed={held?.key === k}
                onKeyDown={(e) => key(e, k, i)} onBlur={(e) => { const b = e.currentTarget; requestAnimationFrame(() => { if (document.activeElement !== b && live.current.held?.key === k) letGo() }) }}>
                <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden="true">{[3, 9].flatMap((x) => [3, 9, 15].map((y) => <circle key={x * 9 + y} cx={x} cy={y} r="1.6" />))}</svg>
              </button>
              <div style={{ minWidth: 0 }}>{render ? render(it, i) : String(it)}</div>
              <span className="sen-rl-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            </li>
          )
        })}
      </ul>
      <span id={help} className="sen-rl-sr">Press space to pick up. Arrow keys move, space drops, escape cancels.</span>
      <span className="sen-rl-sr" role="status" aria-live="assertive">{msg}</span>
    </div>
  )
}
