// Scroll Reveal: content rises, wipes in, comes into focus or grows into place as it scrolls into view, one child after another.
// From SenUI (https://senui.app/components/scroll-reveal/). MIT.
import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react"

// Hidden states only exist for people who have not asked for less motion: with reduced motion the
// content is simply there, and nothing waits for a script.
const css = `
@media (prefers-reduced-motion: no-preference) {
  .sen-sr > * { transition: opacity var(--sen-sr-d) ease, transform var(--sen-sr-d) cubic-bezier(.2,.75,.25,1), filter var(--sen-sr-d) ease, clip-path var(--sen-sr-d) cubic-bezier(.65,0,.3,1);
    transition-delay: calc(var(--sen-sr-wait) + var(--sen-sr-i, 0) * var(--sen-sr-stagger)); }
  .sen-sr:not([data-in])[data-effect="rise"] > * { opacity: 0; transform: translateY(var(--sen-sr-dist)); }
  .sen-sr:not([data-in])[data-effect="blur"] > * { opacity: 0; filter: blur(10px); transform: translateY(calc(var(--sen-sr-dist) / 3)) scale(1.03); }
  .sen-sr:not([data-in])[data-effect="scale"] > * { opacity: 0; transform: scale(.9); }
  .sen-sr[data-effect="wipe"] > * { clip-path: inset(-30% -30% -30% -30%); }
  .sen-sr:not([data-in])[data-effect="wipe"] > * { clip-path: inset(-30% 100% -30% -30%); transform: translateX(calc(var(--sen-sr-dist) / -2)); }
}
`

export type ScrollRevealProps = {
  /** The content. Each direct child comes in on its own, after the one before it. */
  children?: ReactNode
  /** How the content comes in. */
  effect?: "rise" | "wipe" | "blur" | "scale"
  /** Milliseconds between one child and the next. */
  stagger?: number
  /** How far a child travels on its way in, in px. */
  distance?: number
  /** Milliseconds to wait before the first child moves. */
  delay?: number
  /** Reveal only the first time. Off, the content hides again when it leaves the screen. */
  once?: boolean
  /** Wait until it is on screen. Off, it plays as soon as it mounts. */
  inView?: boolean
  /** 2 is twice as fast. */
  speed?: number
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function ScrollReveal({ children, effect = "rise", stagger = 90, distance = 24, delay = 0, once = true, inView = true, speed = 1, as: Tag = "div", className, style }: ScrollRevealProps) {
  const ref = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(false)
  // Number the direct children so each can wait its turn.
  useEffect(() => {
    const kids = ref.current?.children
    if (kids) for (let i = 0; i < kids.length; i++) (kids[i] as HTMLElement).style.setProperty("--sen-sr-i", String(i))
  })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!inView) {
      // Two frames, so the hidden state is painted once and the entrance has somewhere to start from.
      let r2 = 0
      const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)) })
      return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2) }
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setShown(true); if (once) io.disconnect() }
      else if (!once) setShown(false)
    }, { rootMargin: "0px 0px -10% 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [inView, once])
  const k = Math.max(0.05, speed)
  return (
    <Tag ref={ref} className={`sen-sr${className ? " " + className : ""}`} data-effect={effect} data-in={shown ? "" : undefined}
      style={{ "--sen-sr-d": `${Math.round(700 / k)}ms`, "--sen-sr-stagger": `${Math.round(stagger / k)}ms`, "--sen-sr-wait": `${Math.round(delay / k)}ms`, "--sen-sr-dist": `${distance}px`, ...style } as CSSProperties}>
      <style href="sen-scroll-reveal" precedence="default">{css}</style>
      {children}
    </Tag>
  )
}
