// Liquid Tabs: tabs whose highlight is a drop of liquid; its front runs ahead to the new tab, its back catches up, and the middle thins as it stretches, with the label turning colour exactly where the drop covers it.
// From SenUI (https://senui.app/components/liquid-tabs/). MIT.
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"

const css = `
.sen-lt { position: relative; display: inline-flex; padding: 4px; border-radius: 999px; background: color-mix(in srgb, currentColor 7%, transparent); }
.sen-lt-row { position: relative; display: flex; }
.sen-lt-tab { appearance: none; margin: 0; border: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; line-height: 1.2; padding: .6em 1.15em; border-radius: 999px; white-space: nowrap; cursor: pointer; opacity: .7; transition: opacity .2s; }
.sen-lt-tab:hover, .sen-lt-tab[aria-selected="true"] { opacity: 1; }
.sen-lt-tab:focus-visible { outline: 2px solid var(--sen-lt-color); outline-offset: 2px; }
.sen-lt-on { position: absolute; inset: 0; display: flex; pointer-events: none; color: var(--sen-lt-on); }
.sen-lt-on > span { display: block; line-height: 1.2; padding: .6em 1.15em; white-space: nowrap; }
.sen-lt:not([data-ready]) .sen-lt-tab[aria-selected="true"] { background: var(--sen-lt-color); color: var(--sen-lt-on); }
`

export type LiquidTabsProps = {
  /** The tab labels. */
  tabs: ReactNode[]
  /** Index of the chosen tab, when you control it. */
  value?: number
  /** Index chosen at the start, when the tabs keep their own state. */
  defaultValue?: number
  /** Called with the index of the newly chosen tab. */
  onChange?: (index: number) => void
  /** Colour of the drop. */
  color?: string
  /** Colour of a label where the drop covers it. */
  on?: string
  /** How long the drop stretches before it lets go, from 0 (stiff) to 1 (very runny). */
  stretch?: number
  /** Multiplies the pace of the springs. */
  speed?: number
  /** What a screen reader calls the set of tabs. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

const f = (n: number) => Math.round(n * 10) / 10
// A pill from x = l to x = r, its top and bottom pulled in at the middle by d: a capsule with a waist.
function drop(l: number, r: number, y: number, h: number, d: number) {
  const k = h / 2, a = l + k, b = Math.max(a, r - k), c = d / 0.75, m1 = a + (b - a) / 3, m2 = b - (b - a) / 3
  return `M${f(a)} ${f(y)}C${f(m1)} ${f(y + c)} ${f(m2)} ${f(y + c)} ${f(b)} ${f(y)}A${f(k)} ${f(k)} 0 0 1 ${f(b)} ${f(y + h)}C${f(m2)} ${f(y + h - c)} ${f(m1)} ${f(y + h - c)} ${f(a)} ${f(y + h)}A${f(k)} ${f(k)} 0 0 1 ${f(a)} ${f(y)}Z`
}

export function LiquidTabs({ tabs, value, defaultValue = 0, onChange, color = "#2f6bff", on = "#fff", stretch = 0.5, speed = 1, ariaLabel = "Tabs", className, style }: LiquidTabsProps) {
  const [own, setOwn] = useState(defaultValue)
  const at = value ?? own
  const [ready, setReady] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  const over = useRef<HTMLDivElement>(null)
  const s = useRef({ l: 0, r: 0, vl: 0, vr: 0, tl: 0, tr: 0, y: 0, h: 0, raf: 0, last: 0, first: true })
  const opt = useRef({ stretch, speed })
  opt.current = { stretch, speed }

  useLayoutEffect(() => {
    const el = box.current, st = s.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const paint = () => {
      const w = st.r - st.l, rest = st.tr - st.tl
      // The more the drop is longer than where it is going, the thinner its middle.
      const d = Math.min(st.h * 0.3, Math.max(0, w - rest) * 0.11 * (0.6 + opt.current.stretch))
      const p = drop(st.l, st.r, st.y, st.h, d)
      path.current?.setAttribute("d", p)
      if (over.current) over.current.style.clipPath = `path("${p}")`
    }
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - st.last) / 1000) * opt.current.speed
      st.last = now
      // The edge in front is stiff and the one behind is soft, so the front arrives first and the back is pulled after it.
      const right = st.tr > st.r || st.tl > st.l, soft = 70 + 160 * (1 - opt.current.stretch)
      const [kl, kr] = right ? [soft, 420] : [420, soft]
      for (let i = 0; i < 4; i++) {
        const h = dt / 4
        st.vl += (kl * (st.tl - st.l) - 2 * Math.sqrt(kl) * 0.62 * st.vl) * h; st.l += st.vl * h
        st.vr += (kr * (st.tr - st.r) - 2 * Math.sqrt(kr) * 0.62 * st.vr) * h; st.r += st.vr * h
      }
      paint()
      const still = Math.abs(st.tl - st.l) + Math.abs(st.tr - st.r) < 0.2 && Math.abs(st.vl) + Math.abs(st.vr) < 2
      if (still) { st.l = st.tl; st.r = st.tr; paint(); st.raf = 0 } else st.raf = requestAnimationFrame(tick)
    }
    const measure = (snap: boolean) => {
      const tab = el.querySelectorAll<HTMLElement>("[role=tab]")[at]
      if (!tab) return
      const a = el.getBoundingClientRect(), b = tab.getBoundingClientRect()
      st.tl = b.left - a.left; st.tr = b.right - a.left; st.y = b.top - a.top; st.h = b.height
      if (snap || calm || st.first) { st.first = false; st.l = st.tl; st.r = st.tr; st.vl = st.vr = 0; paint(); return }
      if (!st.raf) { st.last = performance.now(); st.raf = requestAnimationFrame(tick) }
    }
    measure(false)
    setReady(true)
    // The observer reports once on its own when it starts; only later reports are real resizes.
    let started = false
    const ro = new ResizeObserver(() => { if (started) measure(true); started = true })
    ro.observe(el)
    return () => { ro.disconnect(); cancelAnimationFrame(st.raf); st.raf = 0 }
  }, [at, tabs.length])

  const choose = (i: number) => { setOwn(i); if (i !== at) onChange?.(i) }
  const key = (e: KeyboardEvent) => {
    const n = tabs.length
    const to = ({ ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: n - 1 } as Record<string, number | undefined>)[e.key]
    if (to === undefined || !n) return
    e.preventDefault()
    const i = (to + n) % n
    choose(i)
    box.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[i]?.focus()
  }

  return (
    <div className={`sen-lt${className ? " " + className : ""}`} data-ready={ready || undefined} style={{ "--sen-lt-color": color, "--sen-lt-on": on, ...style } as CSSProperties}>
      <style href="sen-liquid-tabs" precedence="default">{css}</style>
      <div ref={box} className="sen-lt-row">
        <svg aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
          <path ref={path} fill={color} style={{ filter: `drop-shadow(0 4px 10px color-mix(in srgb, ${color} 45%, transparent))` }} />
        </svg>
        <div role="tablist" aria-label={ariaLabel} onKeyDown={key} style={{ position: "relative", display: "flex" }}>
          {tabs.map((t, i) => (
            <button key={i} type="button" role="tab" className="sen-lt-tab" aria-selected={i === at} tabIndex={i === at ? 0 : -1} onClick={() => choose(i)}>{t}</button>
          ))}
        </div>
        {/* The same labels again in the drop's colour, cut to the drop's outline. */}
        <div ref={over} className="sen-lt-on" aria-hidden="true" style={{ clipPath: "inset(50%)" }}>
          {tabs.map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>
    </div>
  )
}
