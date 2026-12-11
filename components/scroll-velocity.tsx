// Scroll Velocity: rows of text drift sideways, run faster the harder you scroll and turn round when you scroll back.
// From SenUI (https://senui.app/components/scroll-velocity/). MIT.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-sv { overflow: hidden; }
.sen-sv-row { display: flex; width: max-content; white-space: nowrap; will-change: transform; }
.sen-sv-copy { display: flex; align-items: center; flex-shrink: 0; }
.sen-sv-sep { opacity: .35; margin: 0 .4em; }
`

// The nearest ancestor that scrolls, or null for the page.
function scrollerOf(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p
  return null
}

export type ScrollVelocityProps = {
  /** The rows. Each one repeats to fill the width; give strings or styled nodes. */
  rows: ReactNode[]
  /** Drift when nobody scrolls, as a multiple of 50 px a second. */
  speed?: number
  /** How much scrolling adds to the drift. 0 ignores the scroll. */
  boost?: number
  /** Most the rows lean, in degrees, when the scroll is fast. 0 keeps them upright. */
  skew?: number
  /** Put between repeats of a row. */
  separator?: ReactNode
  /** Start the first row moving right instead of left. Rows alternate. */
  reverse?: boolean
  /** Hold the rows where they are. */
  paused?: boolean
  className?: string
  style?: CSSProperties
}

export function ScrollVelocity({ rows, speed = 1, boost = 1, skew = 6, separator = "·", reverse = false, paused = false, className, style }: ScrollVelocityProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [copies, setCopies] = useState(3)
  // Width of one copy of each row, and where each row is now: kept across re-renders.
  const widths = useRef<number[]>([])
  const xs = useRef<number[]>([])
  const opts = useRef({ speed, boost, skew, reverse })
  useEffect(() => { opts.current = { speed, boost, skew, reverse } })

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const fit = () => {
      let need = 2
      root.querySelectorAll<HTMLElement>(".sen-sv-row").forEach((row, i) => {
        const w = (row.firstElementChild as HTMLElement | null)?.offsetWidth || 1
        widths.current[i] = w
        need = Math.max(need, Math.ceil(root.offsetWidth / w) + 1)
      })
      setCopies(Math.min(need, 40))
    }
    const ro = new ResizeObserver(fit)
    ro.observe(root)
    root.querySelectorAll(".sen-sv-copy:first-child").forEach((c) => ro.observe(c))
    return () => ro.disconnect()
  }, [rows.length])

  useEffect(() => {
    const root = ref.current
    if (!root || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const sc = scrollerOf(root)
    const pos = () => (sc ? sc.scrollTop : scrollY)
    let raf = 0, last = 0, prev = pos(), vel = 0, dir = 1, seen = false
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      const o = opts.current, y = pos()
      // Scroll speed in px a second, eased so one jerky wheel tick does not jolt the rows.
      if (dt) vel += ((y - prev) / dt - vel) * Math.min(1, dt * 7)
      prev = y
      if (vel * o.boost < -8) dir = -1
      else if (vel * o.boost > 8) dir = 1
      const push = Math.min(12, (Math.abs(vel) / 1000) * 5 * o.boost)
      const move = 50 * o.speed * dt * dir * (1 + push)
      const lean = Math.min(1, Math.abs(vel) / 1600) * o.skew
      root.querySelectorAll<HTMLElement>(".sen-sv-row").forEach((row, i) => {
        const way = (i % 2 ? 1 : -1) * (o.reverse ? -1 : 1)
        const w = widths.current[i] || 1
        let x = (xs.current[i] ?? 0) + move * way
        x = ((x % w) - w) % w
        xs.current[i] = x
        row.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${(-way * dir * lean).toFixed(2)}deg)`
      })
      if (seen) raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      cancelAnimationFrame(raf)
      last = 0
      prev = pos()
      if (seen) raf = requestAnimationFrame(frame)
    })
    io.observe(root)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [paused])

  return (
    <div ref={ref} className={`sen-sv${className ? " " + className : ""}`} style={style}>
      <style href="sen-scroll-velocity" precedence="default">{css}</style>
      {rows.map((row, i) => (
        <div key={i} className="sen-sv-row">
          {Array.from({ length: copies }, (_, k) => (
            <span key={k} className="sen-sv-copy" aria-hidden={k > 0 || undefined}>
              {row}
              <span className="sen-sv-sep" aria-hidden="true">{separator}</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
