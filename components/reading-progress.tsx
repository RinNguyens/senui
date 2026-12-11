// Reading Progress: a thin bar along an edge, or a ring in the corner, that fills as the reader moves through an article or the page.
// From SenUI (https://senui.app/components/reading-progress/). MIT.
import { useEffect, useRef, type CSSProperties, type RefObject } from "react"

// --sen-rp-p runs 0 to 1. For the whole page or scroller, CSS moves it on its own where scroll-driven
// animations exist; for one article, or in older browsers, a scroll listener sets it.
const css = `
@property --sen-rp-p { syntax: "<number>"; inherits: true; initial-value: 0; }
@property --sen-rp-n { syntax: "<integer>"; inherits: true; initial-value: 0; }
.sen-rp { counter-reset: sen-rp var(--sen-rp-n); pointer-events: none; }
.sen-rp[data-fixed] { position: fixed; z-index: 60; }
.sen-rp-bar { background: var(--sen-rp-track); overflow: hidden; }
.sen-rp-bar[data-side="top"], .sen-rp-bar[data-side="bottom"] { left: 0; right: 0; height: var(--sen-rp-t); }
.sen-rp-bar[data-side="left"], .sen-rp-bar[data-side="right"] { top: 0; bottom: 0; width: var(--sen-rp-t); }
.sen-rp-bar[data-fixed][data-side="top"] { top: 0; } .sen-rp-bar[data-fixed][data-side="bottom"] { bottom: 0; }
.sen-rp-bar[data-fixed][data-side="left"] { left: 0; } .sen-rp-bar[data-fixed][data-side="right"] { right: 0; }
.sen-rp-bar:not([data-fixed])[data-side="left"], .sen-rp-bar:not([data-fixed])[data-side="right"] { height: 100%; }
.sen-rp-fill { display: block; width: 100%; height: 100%; background: var(--sen-rp-c); transform-origin: 0 0; transform: scaleX(var(--sen-rp-p)); border-radius: 0 var(--sen-rp-t) var(--sen-rp-t) 0; }
[data-side="left"] > .sen-rp-fill, [data-side="right"] > .sen-rp-fill { transform: scaleY(var(--sen-rp-p)); border-radius: 0 0 var(--sen-rp-t) var(--sen-rp-t); }
.sen-rp-ring { pointer-events: auto; display: inline-grid; place-items: center; width: var(--sen-rp-s); height: var(--sen-rp-s); padding: 0; border: 0; border-radius: 50%; color: inherit; cursor: pointer; font: 600 calc(var(--sen-rp-s) * .26)/1 ui-sans-serif, system-ui, sans-serif; font-variant-numeric: tabular-nums; background: var(--sen-rp-bg, color-mix(in srgb, currentColor 9%, transparent)); backdrop-filter: blur(10px); box-shadow: 0 6px 20px -8px rgb(0 0 0 / .35); transition: transform .2s; }
.sen-rp-ring[data-fixed] { right: 20px; bottom: 20px; }
.sen-rp-ring:hover { transform: translateY(-2px); }
.sen-rp-ring:focus-visible { outline: 2px solid var(--sen-rp-c); outline-offset: 3px; }
.sen-rp-ring > * { grid-area: 1 / 1; }
.sen-rp-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.sen-rp-ring circle { fill: none; stroke-width: var(--sen-rp-t); }
.sen-rp-arc { stroke: var(--sen-rp-c); stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: calc(1 - var(--sen-rp-p)); }
.sen-rp-num::after { content: counter(sen-rp); }
.sen-rp-up { opacity: 0; transition: opacity .2s; }
.sen-rp-ring:hover .sen-rp-num, .sen-rp-ring:focus-visible .sen-rp-num { opacity: 0; }
.sen-rp-ring:hover .sen-rp-up, .sen-rp-ring:focus-visible .sen-rp-up { opacity: 1; }
@keyframes sen-rp-run { from { --sen-rp-p: 0; --sen-rp-n: 0; } to { --sen-rp-p: 1; --sen-rp-n: 100; } }
@supports (animation-timeline: scroll()) {
  .sen-rp:not([data-js]) { animation: sen-rp-run linear both; animation-timeline: scroll(nearest block); }
  .sen-rp[data-fixed]:not([data-js]) { animation-timeline: scroll(root block); }
}
@media (prefers-reduced-motion: reduce) { .sen-rp-ring, .sen-rp-up { transition: none; } .sen-rp-ring:hover { transform: none; } }
`

function scrollerOf(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p
  return null
}

export type ReadingProgressProps = {
  /** The article to follow. Leave it out to follow the whole page (or the scroller the bar sits in). */
  target?: RefObject<HTMLElement | null>
  /** A bar along one edge, or a ring that also takes the reader back to the top. */
  variant?: "bar" | "ring"
  /** Which edge the bar runs along. */
  side?: "top" | "bottom" | "left" | "right"
  /** Pin it to the window. Turn off to place it yourself, for example sticky inside a scrolling box. */
  fixed?: boolean
  /** Colour of the filled part. A gradient works for the bar. */
  color?: string
  /** Colour of the unfilled part. */
  track?: string
  /** Thickness of the bar or the ring's line, in px. */
  thickness?: number
  /** Width of the ring, in px. */
  size?: number
  /** What the ring's button says to a screen reader. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function ReadingProgress({ target, variant = "bar", side = "top", fixed = true, color = "currentColor", track = "transparent", thickness = 3, size = 44, label = "Back to top", className, style }: ReadingProgressProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    const t = target?.current ?? null
    if (!el || (!t && CSS.supports("animation-timeline: scroll()"))) return
    const sc = fixed && !t ? null : scrollerOf(t ?? el)
    let raf = 0
    const update = () => {
      raf = 0
      let p: number
      if (t) {
        const r = t.getBoundingClientRect(), view = sc ? sc.clientHeight : innerHeight
        const top = r.top - (sc ? sc.getBoundingClientRect().top + sc.clientTop : 0), span = r.height - view
        p = span > 0 ? -top / span : top <= 0 ? 1 : 0
      } else {
        const s = sc ?? document.scrollingElement ?? document.documentElement, span = s.scrollHeight - s.clientHeight
        p = span > 0 ? s.scrollTop / span : 0
      }
      p = Math.min(1, Math.max(0, p))
      el.style.setProperty("--sen-rp-p", p.toFixed(4))
      el.style.setProperty("--sen-rp-n", String(Math.round(p * 100)))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    const on = sc ?? window
    on.addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", onScroll)
    update()
    return () => { cancelAnimationFrame(raf); on.removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll) }
  }, [target, fixed])

  const up = () => {
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    const t = target?.current
    if (t) t.scrollIntoView({ behavior, block: "start" })
    else (fixed || !ref.current ? window : scrollerOf(ref.current) ?? window).scrollTo({ top: 0, behavior })
  }

  const vars = { "--sen-rp-c": color, "--sen-rp-track": track, "--sen-rp-t": `${thickness}px`, "--sen-rp-s": `${size}px`, ...style } as CSSProperties
  const flags = { "data-fixed": fixed || undefined, "data-js": target ? "" : undefined }
  if (variant === "ring") {
    const r = 20 - (thickness * 20) / size - 0.5
    return (
      <button ref={ref as RefObject<HTMLButtonElement>} type="button" aria-label={label} onClick={up} className={`sen-rp sen-rp-ring${className ? " " + className : ""}`} style={{ ...vars, "--sen-rp-t": `${(thickness * 40) / size}px` } as CSSProperties} {...flags}>
        <style href="sen-reading-progress" precedence="default">{css}</style>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r={r} pathLength={1} style={{ stroke: "color-mix(in srgb, currentColor 14%, transparent)" }} />
          <circle className="sen-rp-arc" cx="20" cy="20" r={r} pathLength={1} />
        </svg>
        <span className="sen-rp-num" aria-hidden="true" />
        <svg className="sen-rp-up" viewBox="0 0 24 24" aria-hidden="true" style={{ width: "42%", height: "42%", transform: "none" }}>
          <path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    )
  }
  return (
    <div ref={ref as RefObject<HTMLDivElement>} aria-hidden="true" data-side={side} className={`sen-rp sen-rp-bar${className ? " " + className : ""}`} style={vars} {...flags}>
      <style href="sen-reading-progress" precedence="default">{css}</style>
      <i className="sen-rp-fill" />
    </div>
  )
}
