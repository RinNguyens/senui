// Horizontal Scroll: a section that pins while you scroll down and slides its row of panels sideways, so a vertical scroll reads as a horizontal one.
// From SenUI (https://senui.app/components/horizontal-scroll/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

// --sen-hs-p runs 0 to 1 while the section is pinned. Browsers with scroll-driven animations move it
// in CSS alone; the others get it from a scroll listener below.
const css = `
@property --sen-hs-p { syntax: "<number>"; inherits: true; initial-value: 0; }
.sen-hs { position: relative; height: calc(var(--sen-hs-h, 100vh) + var(--sen-hs-d, 0px)); }
.sen-hs-pin { position: sticky; top: 0; height: var(--sen-hs-h, 100vh); overflow: clip; display: flex; flex-direction: column; justify-content: center; gap: 16px; }
.sen-hs-track { display: flex; width: max-content; padding-inline: var(--sen-hs-pad); transform: translate3d(calc(var(--sen-hs-p) * var(--sen-hs-d, 0px) * -1), 0, 0); will-change: transform; }
.sen-hs-track > * { flex-shrink: 0; }
.sen-hs-bar { height: 2px; margin-inline: var(--sen-hs-pad); border-radius: 2px; overflow: hidden; background: color-mix(in srgb, currentColor 14%, transparent); }
.sen-hs-bar > i { display: block; height: 100%; background: var(--sen-hs-c); transform-origin: left; transform: scaleX(var(--sen-hs-p)); }
@keyframes sen-hs-run { from { --sen-hs-p: 0; } to { --sen-hs-p: 1; } }
@supports (animation-timeline: view()) {
  .sen-hs { animation: sen-hs-run linear both; animation-timeline: view(); animation-range: contain 0% contain 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .sen-hs { height: auto; animation: none; }
  .sen-hs-pin { position: relative; height: auto; overflow-x: auto; padding-block: 8px; }
  .sen-hs-track { transform: none; }
  .sen-hs-bar { display: none; }
}
`

function scrollerOf(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p
  return null
}

export type HorizontalScrollProps = {
  /** The panels, laid side by side. Give each one a width. */
  children: ReactNode
  /** Shown above the panels and pinned with them, such as a heading. */
  header?: ReactNode
  /** Space between panels, in px. */
  gap?: number
  /** Space before the first panel and after the last, in px. */
  padding?: number
  /** Show a thin bar under the panels that fills as they pass. */
  progress?: boolean
  /** Colour of the filled part of the bar. */
  color?: string
  className?: string
  style?: CSSProperties
}

export function HorizontalScroll({ children, header, gap = 24, padding = 24, progress = true, color = "currentColor", className, style }: HorizontalScrollProps) {
  const ref = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current, row = track.current
    const pin = root?.firstElementChild as HTMLElement | null
    if (!root || !row || !pin) return
    const sc = scrollerOf(root)
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const native = CSS.supports("animation-timeline: view()")
    let d = 0, raf = 0
    const top = () => root.getBoundingClientRect().top - (sc ? sc.getBoundingClientRect().top + sc.clientTop : 0)
    const update = () => {
      raf = 0
      if (!native && !calm) root.style.setProperty("--sen-hs-p", String(d ? Math.min(1, Math.max(0, -top() / d)) : 0))
    }
    // How far the row has to travel, and how tall one screen of the scroller is.
    const measure = () => {
      d = Math.max(0, row.offsetWidth - pin.clientWidth)
      root.style.setProperty("--sen-hs-h", `${sc ? sc.clientHeight : innerHeight}px`)
      root.style.setProperty("--sen-hs-d", `${d}px`)
      update()
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    // Tabbing to something off to the side scrolls the page until it slides into view.
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement, r = el.getBoundingClientRect(), p = pin.getBoundingClientRect()
      if (calm || !d || (r.left >= p.left && r.right <= p.right)) return
      const x = r.left + r.width / 2 - row.getBoundingClientRect().left - p.width / 2
      const by = Math.min(1, Math.max(0, x / d)) * d + top()
      ;(sc ?? window).scrollBy({ top: by, behavior: "smooth" })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(row); ro.observe(pin)
    if (sc) ro.observe(sc)
    const target = sc ?? window
    target.addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", measure)
    row.addEventListener("focusin", onFocus)
    measure()
    return () => {
      cancelAnimationFrame(raf); ro.disconnect()
      target.removeEventListener("scroll", onScroll); removeEventListener("resize", measure); row.removeEventListener("focusin", onFocus)
    }
  }, [])

  return (
    <div ref={ref} className={`sen-hs${className ? " " + className : ""}`} style={{ "--sen-hs-pad": `${padding}px`, "--sen-hs-c": color, ...style } as CSSProperties}>
      <style href="sen-horizontal-scroll" precedence="default">{css}</style>
      <div className="sen-hs-pin">
        {header}
        <div ref={track} className="sen-hs-track" style={{ gap }}>{children}</div>
        {progress && <div className="sen-hs-bar" aria-hidden="true"><i /></div>}
      </div>
    </div>
  )
}
