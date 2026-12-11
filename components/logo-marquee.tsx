// Logo Marquee: an endless row of logos that glides past, fades out at both edges and stops while you point at it or tab into it.
// From SenUI (https://senui.app/components/logo-marquee/). MIT.
import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from "react"

// Two copies of the list sit side by side and both slide one copy's width, then start over: the seam
// never shows. Each copy is at least as wide as the row, so a short list still fills it.
const css = `
.sen-mq { display: grid; gap: var(--sen-mq-gap); overflow: hidden; -webkit-mask-image: var(--sen-mq-mask); mask-image: var(--sen-mq-mask); }
.sen-mq-row { display: flex; gap: var(--sen-mq-gap); min-width: 0; }
.sen-mq-list { display: flex; flex-shrink: 0; align-items: center; justify-content: space-around; gap: var(--sen-mq-gap); min-width: 100%; margin: 0; padding: 0; list-style: none; animation: sen-mq-go var(--sen-mq-dur, 30s) linear infinite; }
.sen-mq-row[data-back] .sen-mq-list { animation-direction: reverse; }
.sen-mq-item { display: flex; align-items: center; flex-shrink: 0; opacity: var(--sen-mq-dim); transition: opacity .25s, filter .25s; }
.sen-mq[data-mono] .sen-mq-item { filter: grayscale(1); }
.sen-mq-item:hover, .sen-mq-item:focus-within { opacity: 1; filter: none; }
.sen-mq[data-hold]:hover .sen-mq-list, .sen-mq[data-hold]:focus-within .sen-mq-list, .sen-mq[data-stop] .sen-mq-list { animation-play-state: paused; }
@keyframes sen-mq-go { to { transform: translateX(calc(-100% - var(--sen-mq-gap))); } }
@media (prefers-reduced-motion: reduce) {
  .sen-mq { mask-image: none; -webkit-mask-image: none; }
  .sen-mq-list { animation: none; flex-wrap: wrap; justify-content: center; row-gap: calc(var(--sen-mq-gap) / 2); }
  .sen-mq-list[aria-hidden], .sen-mq-row[data-back] { display: none; }
}
`

export type LogoMarqueeProps = {
  /** The logos, one child each: images, SVGs or links. */
  children: ReactNode
  /** How fast the row moves. 1 is about 50 px a second, whatever the number of logos. */
  speed?: number
  /** Which way the first row moves. */
  direction?: "left" | "right"
  /** Stop while the pointer is over the row or focus is inside it. */
  pauseOnHover?: boolean
  /** Width of the fade at each edge, in px. 0 for a hard edge. */
  fade?: number
  /** Space between logos, in px. */
  gap?: number
  /** Add a second row underneath that runs the other way. */
  double?: boolean
  /** Show the logos in grey until one is pointed at. */
  grayscale?: boolean
  /** How strong a logo is at rest, from 0 to 1. Pointing at it brings it to 1. */
  dim?: number
  /** Hold the row still. */
  paused?: boolean
  /** What a screen reader calls the list. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function LogoMarquee({ children, speed = 1, direction = "left", pauseOnHover = true, fade = 64, gap = 48, double = false, grayscale = false, dim = 0.7, paused = false, label = "Logos", className, style }: LogoMarqueeProps) {
  const ref = useRef<HTMLDivElement>(null)
  const items = Children.toArray(children)

  useEffect(() => {
    const el = ref.current, list = el?.querySelector<HTMLElement>(".sen-mq-list")
    if (!el || !list) return
    // A constant pace in px a second, so a long list does not race and a short one does not crawl.
    const fit = () => el.style.setProperty("--sen-mq-dur", `${Math.max(4, (list.offsetWidth + gap) / (50 * Math.max(0.05, speed))).toFixed(2)}s`)
    const ro = new ResizeObserver(fit)
    ro.observe(list)
    // Nothing moves while the row is off screen.
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-stop", paused || !e.isIntersecting))
    io.observe(el)
    fit()
    return () => { ro.disconnect(); io.disconnect() }
  }, [speed, gap, paused])

  const row = (back: boolean, hidden: boolean) => (
    <div className="sen-mq-row" data-back={back || undefined} aria-hidden={hidden || undefined} inert={hidden || undefined}>
      {[0, 1].map((k) => (
        <ul key={k} className="sen-mq-list" aria-label={k || hidden ? undefined : label} aria-hidden={k ? true : undefined} inert={k ? true : undefined}>
          {items.map((c, i) => <li key={i} className="sen-mq-item">{c}</li>)}
        </ul>
      ))}
    </div>
  )

  const mask = fade > 0 ? `linear-gradient(to right, transparent, #000 ${fade}px, #000 calc(100% - ${fade}px), transparent)` : "none"
  return (
    <div ref={ref} className={`sen-mq${className ? " " + className : ""}`} data-hold={pauseOnHover || undefined} data-mono={grayscale || undefined} data-stop={paused || undefined}
      style={{ "--sen-mq-gap": `${gap}px`, "--sen-mq-mask": mask, "--sen-mq-dim": dim, ...style } as CSSProperties}>
      <style href="sen-logo-marquee" precedence="default">{css}</style>
      {row(direction === "right", false)}
      {double && row(direction !== "right", true)}
    </div>
  )
}
