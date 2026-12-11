// Parallax Layers: stacked layers that slide at different speeds as their section scrolls past, so a flat picture gains depth.
// From SenUI (https://senui.app/components/parallax-layers/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

// --sen-plx-p runs 0 to 1 from the moment the section peeks in at the bottom to the moment it leaves
// at the top. A layer moves by (p - 0.5) x 2 x depth x distance, so at the middle every layer is home.
const css = `
@property --sen-plx-p { syntax: "<number>"; inherits: true; initial-value: .5; }
.sen-plx { position: relative; overflow: hidden; isolation: isolate; }
.sen-plx-layer { position: absolute; inset: 0; pointer-events: none; will-change: transform; transform: translate3d(0, calc((var(--sen-plx-p) - .5) * 2 * var(--sen-plx-o)), 0) scale(var(--sen-plx-z, 1)); }
.sen-plx-front { position: relative; height: 100%; }
@keyframes sen-plx-run { from { --sen-plx-p: 0; } to { --sen-plx-p: 1; } }
@supports (animation-timeline: view()) {
  .sen-plx { animation: sen-plx-run linear both; animation-timeline: view(); animation-range: cover; }
}
@media (prefers-reduced-motion: reduce) {
  .sen-plx { animation: none; }
  .sen-plx-layer { transform: none; }
}
`

function scrollerOf(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p
  return null
}

export type ParallaxLayer = {
  /** 0 moves with the page; 1 drifts the full distance against it, like something far away; below 0 comes forward faster. */
  depth: number
  /** What the layer shows. It fills the section; let it run past the edges by its travel so they never show. */
  content: ReactNode
  className?: string
  style?: CSSProperties
}

export type ParallaxLayersProps = {
  /** Back to front. */
  layers: ParallaxLayer[]
  /** How far a layer of depth 1 travels either side of home, in px. */
  distance?: number
  /** Zoom every layer a little so its travel never uncovers an edge. 1 is none. */
  zoom?: number
  /** Content in front of every layer, which scrolls with the page. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function ParallaxLayers({ layers, distance = 80, zoom = 1, children, className, style }: ParallaxLayersProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root || CSS.supports("animation-timeline: view()") || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const sc = scrollerOf(root)
    let raf = 0
    const update = () => {
      raf = 0
      const r = root.getBoundingClientRect(), s = sc?.getBoundingClientRect()
      const view = sc ? sc.clientHeight : innerHeight, top = r.top - (s ? s.top + sc!.clientTop : 0)
      root.style.setProperty("--sen-plx-p", String(Math.min(1, Math.max(0, (view - top) / (view + r.height)))))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    const target = sc ?? window
    target.addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", onScroll)
    update()
    return () => { cancelAnimationFrame(raf); target.removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll) }
  }, [])

  return (
    <div ref={ref} className={`sen-plx${className ? " " + className : ""}`} style={style}>
      <style href="sen-parallax-layers" precedence="default">{css}</style>
      {layers.map((l, i) => (
        <div key={i} aria-hidden="true" className={`sen-plx-layer${l.className ? " " + l.className : ""}`}
          style={{ "--sen-plx-o": `${(l.depth * distance).toFixed(1)}px`, "--sen-plx-z": zoom, ...l.style } as CSSProperties}>
          {l.content}
        </div>
      ))}
      {children !== undefined && <div className="sen-plx-front">{children}</div>}
    </div>
  )
}
