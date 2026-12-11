// RevolvingLantern: a revolving lantern (đèn kéo quân). The figures you give it circle a paper drum lit from inside: dark when they pass in front, faint and mirrored when they go round the back. Warm it with the pointer and it turns faster.
// From SenUI (https://senui.app/components/revolving-lantern/), first published in vnlogos Studio. MIT.
import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type RevolvingLanternProps = {
  /** The figures. Each child is one; silhouettes in currentColor work best. */
  children: ReactNode
  /** Width of the paper drum, in px. */
  width?: number
  height?: number
  /** Seconds for one full turn. */
  turn?: number
  /** Turn the other way. */
  reverse?: boolean
  paper?: string
  /** The candle. */
  glow?: string
  /** Colour of the figures and the frame. */
  ink?: string
  className?: string
  style?: CSSProperties
}

export function RevolvingLantern({ children, width = 240, height = 220, turn = 14, reverse, paper = "#f6d99a", glow = "#ffb347", ink = "#3a1a0c", className, style }: RevolvingLanternProps) {
  const items = Children.toArray(children)
  const drum = useRef<HTMLDivElement>(null)
  const flame = useRef<HTMLDivElement>(null)
  const heat = useRef(1)
  const hot = useRef(false)

  useEffect(() => {
    const el = drum.current
    if (!el) return
    const figs = [...el.querySelectorAll<HTMLElement>("[data-fig]")]
    const r = width * 0.4
    let angle = 0, raf = 0, last = performance.now(), seen = true
    const place = (now: number) => {
      figs.forEach((f, i) => {
        const a = angle + (i / figs.length) * Math.PI * 2
        const front = Math.cos(a)
        // Seen from the side a figure narrows, and behind the candle it is mirrored and pale.
        f.style.transform = `translate(-50%, -50%) translateX(${Math.sin(a) * r}px) scaleX(${front})`
        f.style.opacity = String(front > 0 ? 0.35 + 0.65 * front : 0.1 + 0.16 * -front)
        f.style.zIndex = front > 0 ? "2" : "0"
      })
      if (flame.current) flame.current.style.opacity = String(0.82 + 0.1 * Math.sin(now / 130) + 0.08 * Math.sin(now / 47))
    }
    place(last)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick) } })
    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000
      last = now
      // Hot air turns the wheel: it speeds up near the pointer and coasts back down.
      heat.current += ((hot.current ? 3.2 : 1) - heat.current) * Math.min(1, dt * 1.4)
      angle += (reverse ? -1 : 1) * ((Math.PI * 2) / turn) * heat.current * dt
      place(now)
      if (seen) raf = requestAnimationFrame(tick)
    }
    io.observe(el)
    raf = requestAnimationFrame(tick)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [width, turn, reverse, items.length])

  const bar: CSSProperties = { height: 12, margin: "0 -7%", borderRadius: 3, background: ink, boxShadow: "0 2px 6px rgb(0 0 0 / .35)", position: "relative", zIndex: 3 }
  return (
    <div className={className} style={{ display: "inline-block", width, color: ink, ...style }}
      onPointerEnter={() => { hot.current = true }} onPointerLeave={() => { hot.current = false }}>
      <div style={bar} />
      <div ref={drum} style={{ position: "relative", height, overflow: "hidden", background: paper, isolation: "isolate" }}>
        <div ref={flame} aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: 1, background: `radial-gradient(60% 55% at 50% 62%, ${glow}, transparent 72%)`, mixBlendMode: "screen" }} />
        {items.map((child, i) => <div key={i} data-fig="" style={{ position: "absolute", left: "50%", top: "56%", willChange: "transform" }}>{child}</div>)}
        {/* The drum is round: it darkens towards the edges, and thin ribs hold the paper. */}
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none", background: `linear-gradient(90deg, rgb(40 14 4 / .55), transparent 22%, transparent 78%, rgb(40 14 4 / .55)), repeating-linear-gradient(90deg, transparent 0 calc(25% - 1px), rgb(58 26 12 / .28) calc(25% - 1px) 25%)` }} />
      </div>
      <div style={bar} />
    </div>
  )
}
