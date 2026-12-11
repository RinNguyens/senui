// Dock: a row of icons that swell as the pointer passes, the nearest most and its neighbours less, with labels on hover and arrow keys to move along.
// From SenUI (https://senui.app/components/dock/). MIT.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"

const css = `
.sen-dock { display: inline-block; padding: var(--sen-dock-pad); border-radius: calc(var(--sen-dock-size) * .36 + var(--sen-dock-pad)); background: var(--sen-dock-bg, color-mix(in srgb, currentColor 7%, transparent)); border: 1px solid color-mix(in srgb, currentColor 12%, transparent); box-shadow: 0 10px 30px -12px rgb(0 0 0 / .35); backdrop-filter: blur(18px) saturate(1.5); -webkit-backdrop-filter: blur(18px) saturate(1.5); }
.sen-dock-list { display: flex; align-items: flex-end; gap: var(--sen-dock-gap); height: var(--sen-dock-size); margin: 0; padding: 0; list-style: none; }
.sen-dock-item { position: relative; flex-shrink: 0; width: var(--sen-dock-size); aspect-ratio: 1; }
.sen-dock-btn { display: block; width: 100%; height: 100%; padding: 0; border: 0; border-radius: 24%; background: none; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.sen-dock-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.sen-dock-icon { display: block; width: 100%; height: 100%; }
.sen-dock-icon > * { display: block; width: 100%; height: 100%; }
.sen-dock-tip { position: absolute; left: 50%; bottom: calc(100% + 10px); translate: -50% 4px; padding: 4px 9px; border-radius: 7px; font: 500 12px/1.3 ui-sans-serif, system-ui, sans-serif; white-space: nowrap; color: #fff; background: var(--sen-dock-tip, rgb(24 24 27 / .9)); opacity: 0; pointer-events: none; transition: opacity .15s, translate .2s; }
.sen-dock-item:hover .sen-dock-tip, .sen-dock-btn:focus-visible + .sen-dock-tip { opacity: 1; translate: -50% 0; }
.sen-dock-dot { position: absolute; left: 50%; bottom: calc(var(--sen-dock-pad) * -.66); width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: currentColor; opacity: .75; }
.sen-dock-btn[data-bounce] .sen-dock-icon { animation: sen-dock-hop calc(.7s / var(--sen-dock-speed)) cubic-bezier(.3, .7, .4, 1); }
@keyframes sen-dock-hop { 0%, 100% { transform: none; } 30% { transform: translateY(-34%); } 58% { transform: none; } 76% { transform: translateY(-9%); } }
@media (prefers-reduced-motion: reduce) { .sen-dock-tip { transition: none; } .sen-dock-btn[data-bounce] .sen-dock-icon { animation: none; } }
`

export type DockItem = {
  /** Name shown on hover and read by screen readers. */
  label: string
  /** The icon, filling a square. */
  icon: ReactNode
  /** Makes the item a link. */
  href?: string
  onClick?: () => void
  /** Show a dot under the item, as for an open app. */
  active?: boolean
}

export type DockProps = {
  items: DockItem[]
  /** Icon size at rest, in px. */
  size?: number
  /** How big the icon under the pointer grows, as a multiple of size. */
  magnify?: number
  /** How far the swelling reaches either side of the pointer, in px. */
  reach?: number
  /** Space between icons, in px. */
  gap?: number
  /** How quickly the icons follow the pointer. */
  speed?: number
  /** What a screen reader calls the dock. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function Dock({ items, size = 48, magnify = 1.8, reach = 140, gap = 8, speed = 1, label = "Dock", className, style }: DockProps) {
  const list = useRef<HTMLUListElement>(null)
  const [hop, setHop] = useState({ i: -1, n: 0 })
  const opts = useRef({ size, magnify, reach, speed })
  useEffect(() => { opts.current = { size, magnify, reach, speed } })

  useEffect(() => {
    const ul = list.current
    if (!ul || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let px: number | null = null, focus = -1, raf = 0, last = 0
    const now: number[] = []
    const frame = (t: number) => {
      raf = 0
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60
      last = t
      const o = opts.current, lis = Array.from(ul.children) as HTMLElement[]
      // Read every centre first, then write every width, so the page lays out once a frame.
      const mids = lis.map((li) => { const r = li.getBoundingClientRect(); return r.left + r.width / 2 })
      const x = px ?? (focus >= 0 ? mids[focus] : null)
      let busy = false
      lis.forEach((li, i) => {
        const d = x === null ? Infinity : Math.abs(x - mids[i])
        const near = d < o.reach ? (1 + Math.cos((Math.PI * d) / o.reach)) / 2 : 0
        const want = o.size * (1 + (o.magnify - 1) * near)
        const w = now[i] ?? o.size
        now[i] = Math.abs(want - w) < 0.15 ? want : w + (want - w) * (1 - Math.exp(-dt * 14 * o.speed))
        if (now[i] !== want) busy = true
        li.style.width = `${now[i].toFixed(2)}px`
      })
      if (busy) raf = requestAnimationFrame(frame)
      else last = 0
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame) }
    const move = (e: PointerEvent) => { if (e.pointerType !== "touch") { px = e.clientX; kick() } }
    const leave = () => { px = null; kick() }
    const fin = (e: FocusEvent) => {
      const li = (e.target as HTMLElement).closest("li")
      focus = (e.target as HTMLElement).matches(":focus-visible") && li ? Array.prototype.indexOf.call(ul.children, li) : -1
      kick()
    }
    const fout = () => { focus = -1; kick() }
    ul.addEventListener("pointermove", move); ul.addEventListener("pointerleave", leave)
    ul.addEventListener("focusin", fin); ul.addEventListener("focusout", fout)
    return () => {
      cancelAnimationFrame(raf)
      ul.removeEventListener("pointermove", move); ul.removeEventListener("pointerleave", leave)
      ul.removeEventListener("focusin", fin); ul.removeEventListener("focusout", fout)
      for (const li of Array.from(ul.children) as HTMLElement[]) li.style.width = ""
    }
  }, [])

  const keys = (e: KeyboardEvent) => {
    const btns = Array.from(list.current?.querySelectorAll<HTMLElement>(".sen-dock-btn") ?? [])
    const at = btns.indexOf(document.activeElement as HTMLElement), n = btns.length
    const to = ({ ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: n - 1 } as Record<string, number | undefined>)[e.key]
    if (to === undefined || !n) return
    e.preventDefault()
    btns[(to + n) % n].focus()
  }

  return (
    <nav aria-label={label} className={`sen-dock${className ? " " + className : ""}`}
      style={{ "--sen-dock-size": `${size}px`, "--sen-dock-gap": `${gap}px`, "--sen-dock-pad": `${Math.round(size * 0.18)}px`, "--sen-dock-speed": speed, ...style } as CSSProperties}>
      <style href="sen-dock" precedence="default">{css}</style>
      <ul ref={list} className="sen-dock-list" onKeyDown={keys}>
        {items.map((it, i) => {
          const press = () => { setHop((h) => ({ i, n: h.n + 1 })); it.onClick?.() }
          const inner = <span key={hop.i === i ? hop.n : 0} className="sen-dock-icon" aria-hidden="true">{it.icon}</span>
          const bounce = hop.i === i && hop.n > 0 ? "" : undefined
          return (
            <li key={i} className="sen-dock-item">
              {it.href
                ? <a className="sen-dock-btn" href={it.href} aria-label={it.label} onClick={press} data-bounce={bounce}>{inner}</a>
                : <button type="button" className="sen-dock-btn" aria-label={it.label} onClick={press} data-bounce={bounce}>{inner}</button>}
              <span className="sen-dock-tip" aria-hidden="true">{it.label}</span>
              {it.active && <span className="sen-dock-dot" aria-hidden="true" />}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
