// Animated Tabs: a tab bar whose marker stretches from the old tab to the new one and settles, as an underline or a pill, with arrow keys and panels wired up.
// From SenUI (https://senui.app/components/animated-tabs/). MIT.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"

// The marker is placed by its left and right edges. Going right, the right edge leaves first and the
// left one follows a beat later; going left, the other way round. That lag is the stretch.
const css = `
.sen-tabs-list { position: relative; display: flex; gap: 2px; isolation: isolate; }
.sen-tabs[data-variant="underline"] .sen-tabs-list { border-bottom: 1px solid color-mix(in srgb, currentColor 13%, transparent); }
.sen-tabs[data-variant="pill"] .sen-tabs-list { display: inline-flex; padding: 4px; border-radius: 999px; background: color-mix(in srgb, currentColor 6%, transparent); }
.sen-tabs-tab { position: relative; padding: 8px 14px; border: 0; border-radius: 999px; background: none; color: inherit; font: inherit; font-weight: 500; white-space: nowrap; cursor: pointer; opacity: .6; transition: opacity .2s, color .2s; }
.sen-tabs[data-variant="underline"] .sen-tabs-tab { border-radius: 8px; margin-bottom: 6px; }
.sen-tabs-tab:hover { opacity: .9; }
.sen-tabs-tab[aria-selected="true"] { opacity: 1; color: var(--sen-tabs-on, inherit); }
.sen-tabs-tab:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.sen-tabs-mark, .sen-tabs-ghost { position: absolute; z-index: -1; pointer-events: none; }
.sen-tabs-mark { --sen-tabs-t: calc(.34s / var(--sen-tabs-speed)); --sen-tabs-e: cubic-bezier(.65, 0, .25, 1); background: var(--sen-tabs-c); }
.sen-tabs-mark[data-ready] { transition: left var(--sen-tabs-t) var(--sen-tabs-e), right var(--sen-tabs-t) var(--sen-tabs-e); }
.sen-tabs-mark[data-ready][data-dir="1"] { transition-delay: calc(var(--sen-tabs-t) * .28), 0s; }
.sen-tabs-mark[data-ready][data-dir="-1"] { transition-delay: 0s, calc(var(--sen-tabs-t) * .28); }
.sen-tabs[data-variant="underline"] .sen-tabs-mark { bottom: -1px; height: 2px; border-radius: 2px; }
.sen-tabs[data-variant="pill"] .sen-tabs-mark { top: 4px; bottom: 4px; border-radius: 999px; box-shadow: 0 1px 3px rgb(0 0 0 / .12); }
.sen-tabs-ghost { opacity: 0; border-radius: 8px; background: color-mix(in srgb, currentColor 7%, transparent); transition: opacity .2s; }
.sen-tabs[data-variant="underline"] .sen-tabs-ghost { top: 0; bottom: 7px; }
.sen-tabs[data-variant="pill"] .sen-tabs-ghost { top: 4px; bottom: 4px; border-radius: 999px; }
.sen-tabs-ghost[data-on] { opacity: 1; transition: opacity .2s, left .2s, width .2s; }
.sen-tabs-panel { padding-top: 16px; }
.sen-tabs-panel:not([hidden]) { animation: sen-tabs-in calc(.4s / var(--sen-tabs-speed)) cubic-bezier(.2, .8, .2, 1); }
.sen-tabs-panel:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; border-radius: 6px; }
@keyframes sen-tabs-in { from { opacity: 0; translate: 0 6px; } }
@media (prefers-reduced-motion: reduce) {
  .sen-tabs-mark[data-ready], .sen-tabs-ghost[data-on] { transition: none; }
  .sen-tabs-panel:not([hidden]) { animation: none; }
}
`

export type AnimatedTabsProps = {
  /** The tab labels. */
  tabs: ReactNode[]
  /** One panel per tab, shown under the bar. Leave out to use the bar on its own. */
  panels?: ReactNode[]
  /** Controlled index of the chosen tab. Leave it out and the tabs keep their own. */
  value?: number
  /** Index chosen at the start when uncontrolled. */
  defaultValue?: number
  /** Called with the index of the tab that was chosen. */
  onChange?: (index: number) => void
  /** A line under the chosen tab, or a pill behind it. */
  variant?: "underline" | "pill"
  /** Colour of the marker. Defaults to the text colour for the line, a soft tint for the pill. */
  color?: string
  /** Text colour of the chosen tab. */
  activeColor?: string
  /** Speed of the marker. 2 is twice as fast. */
  speed?: number
  /** What a screen reader calls the set of tabs. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function AnimatedTabs({ tabs, panels, value, defaultValue = 0, onChange, variant = "underline", color, activeColor, speed = 1, ariaLabel = "Tabs", className, style }: AnimatedTabsProps) {
  const [own, setOwn] = useState(defaultValue)
  const at = Math.min(Math.max(0, value ?? own), Math.max(0, tabs.length - 1))
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLSpanElement>(null)
  const ghost = useRef<HTMLSpanElement>(null)
  const was = useRef(-1)

  const place = () => {
    const ul = list.current, m = mark.current
    const b = ul?.querySelectorAll<HTMLElement>("[role=tab]")[at]
    if (!ul || !m || !b) return
    const left = b.offsetLeft, right = ul.clientWidth - left - b.offsetWidth
    m.dataset.dir = String(Math.sign(left - (parseFloat(m.style.left) || 0)))
    m.style.left = `${left}px`
    m.style.right = `${right}px`
  }

  const placer = useRef(place)
  useLayoutEffect(() => {
    placer.current = place
    place()
    // The first placement jumps; every one after it travels.
    if (was.current >= 0) mark.current?.setAttribute("data-ready", "")
    was.current = at
  })

  // When the bar changes size (a font loads, the window narrows) the marker jumps to its tab.
  useEffect(() => {
    const ul = list.current
    if (!ul) return
    let first = true
    const ro = new ResizeObserver(() => {
      if (first) return void (first = false)
      mark.current?.removeAttribute("data-ready")
      placer.current()
    })
    ro.observe(ul)
    return () => ro.disconnect()
  }, [])

  const choose = (i: number) => { setOwn(i); if (i !== at) onChange?.(i) }
  const keys = (e: KeyboardEvent) => {
    const n = tabs.length
    const to = ({ ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: n - 1 } as Record<string, number | undefined>)[e.key]
    if (to === undefined || !n) return
    e.preventDefault()
    const i = (to + n) % n
    choose(i)
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[i]?.focus()
  }
  const hover = (b: HTMLElement | null) => {
    const g = ghost.current
    if (!g) return
    if (!b) return g.removeAttribute("data-on")
    const fresh = !g.hasAttribute("data-on")
    g.style.left = `${b.offsetLeft}px`
    g.style.width = `${b.offsetWidth}px`
    if (fresh) { void g.offsetWidth; g.setAttribute("data-on", "") }
  }

  const tint = color ?? (variant === "pill" ? "color-mix(in srgb, currentColor 13%, transparent)" : "currentColor")
  return (
    <div className={`sen-tabs${className ? " " + className : ""}`} data-variant={variant}
      style={{ "--sen-tabs-c": tint, "--sen-tabs-on": activeColor, "--sen-tabs-speed": speed, ...style } as CSSProperties}>
      <style href="sen-animated-tabs" precedence="default">{css}</style>
      <div ref={list} role="tablist" aria-label={ariaLabel} className="sen-tabs-list" onKeyDown={keys} onPointerLeave={() => hover(null)}>
        <span ref={ghost} className="sen-tabs-ghost" aria-hidden="true" />
        <span ref={mark} className="sen-tabs-mark" aria-hidden="true" />
        {tabs.map((t, i) => (
          <button key={i} type="button" role="tab" id={`${id}t${i}`} aria-selected={i === at} aria-controls={panels ? `${id}p${i}` : undefined}
            tabIndex={i === at ? 0 : -1} className="sen-tabs-tab" onClick={() => choose(i)} onPointerEnter={(e) => hover(e.currentTarget)}>
            {t}
          </button>
        ))}
      </div>
      {panels?.map((p, i) => (
        <div key={i} role="tabpanel" id={`${id}p${i}`} aria-labelledby={`${id}t${i}`} hidden={i !== at} tabIndex={0} className="sen-tabs-panel">
          {p}
        </div>
      ))}
    </div>
  )
}
