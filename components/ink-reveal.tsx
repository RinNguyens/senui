// InkReveal: an ink reveal. A blot of ink lands on a point and spreads with soft, uneven edges, a second blot follows, and the children show through as the ink soaks into the paper.
// From SenUI (https://senui.app/components/ink-reveal/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type AnimationEvent, type CSSProperties, type ReactNode } from "react"

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** One ink blot as a PNG data URI: a wobbly body, a few arms where the ink ran along the paper fibres, and stray droplets. Browser only (it draws on a canvas). */
export function inkBlot(seed: number, px = 320): string {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = px
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""
  const rand = rng(seed), h = px / 2
  const waves = Array.from({ length: 6 }, (_, k) => ({ k: k + 2, a: (0.15 / (k + 2)) * (0.5 + rand()), p: rand() * 6.283 }))
  const arms = Array.from({ length: 5 }, () => ({ at: rand() * 6.283, a: 0.12 + rand() * 0.3, w: 0.08 + rand() * 0.1 }))
  // The shadow is the same black, blurred: it gives the edge the softness of ink in wet paper.
  ctx.fillStyle = ctx.shadowColor = "#000"; ctx.shadowBlur = px * 0.03
  ctx.beginPath()
  for (let i = 0; i <= 180; i++) {
    const t = (i / 180) * 6.283
    let r = 1
    for (const w of waves) r += w.a * Math.sin(w.k * t + w.p)
    for (const m of arms) { const d = Math.atan2(Math.sin(t - m.at), Math.cos(t - m.at)); r += m.a * Math.exp(-(d * d) / (2 * m.w * m.w)) }
    ctx.lineTo(h + Math.cos(t) * r * h * 0.36, h + Math.sin(t) * r * h * 0.36)
  }
  ctx.fill()
  for (let i = 0; i < 8; i++) { const a = rand() * 6.283, d = h * (0.6 + rand() * 0.3); ctx.beginPath(); ctx.arc(h + Math.cos(a) * d, h + Math.sin(a) * d, h * (0.008 + rand() * 0.03), 0, 6.283); ctx.fill() }
  return canvas.toDataURL()
}

// The blot is a picture used as a mask. It grows from nothing, and its corner moves back by half
// its size at the same rate, so its centre stays on the point where the ink landed.
const both = (prop: string, value: string) => `-webkit-mask-${prop}: ${value}; mask-${prop}: ${value};`
const size = (k: number) => `calc(var(--sen-s) * ${k}) calc(var(--sen-s) * ${k})`
const place = (n: string, k: number) => `calc(var(--sen-x${n}) - var(--sen-s) * ${k / 2}) calc(var(--sen-y${n}) - var(--sen-s) * ${k / 2})`
const frame = (a: number, b: number) => both("size", `${size(a)}, ${size(b)}`) + both("position", `${place("", a)}, ${place("2", b)}`)
const css = `
.sen-muc-loang[data-phase="idle"] { opacity: 0; }
.sen-muc-loang[data-phase="run"] { ${both("image", "var(--sen-blot), var(--sen-blot2)")} ${both("repeat", "no-repeat")} animation: sen-muc-loang-spread var(--sen-d) cubic-bezier(.35, .4, .5, 1) both; }
.sen-muc-loang-ink { position: absolute; inset: 0; z-index: 1; pointer-events: none; animation: sen-muc-loang-soak var(--sen-d) ease-out both; }
@keyframes sen-muc-loang-spread { 0% { ${frame(0, 0)} } 26% { ${frame(0.17, 0)} } 100% { ${frame(1, 0.85)} } }
@keyframes sen-muc-loang-soak { 0% { opacity: .95; } 35% { opacity: .75; } 100% { opacity: 0; } }
`

export type InkRevealProps = {
  /** What the ink reveals. */
  children: ReactNode
  /** Where the first blot lands, as fractions of the width and height. */
  origin?: [x: number, y: number]
  /** Milliseconds for the ink to cover everything. */
  duration?: number
  /** Milliseconds to wait before the ink lands. */
  delay?: number
  /** Colour of the ink. "transparent" reveals without showing ink. */
  ink?: string
  /** A different seed gives blots of a different shape. */
  seed?: number
  /** Start when it scrolls into view (default) or straight away. */
  inView?: boolean
  /** Called when everything is revealed. */
  onDone?: () => void
  /** Class on the root element. */
  className?: string
  /** Style on the root element. */
  style?: CSSProperties
}

export function InkReveal({ children, origin = [0.5, 0.5], duration = 1600, delay = 0, ink = "#16110d", seed = 1, inView = true, onDone, className, style }: InkRevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<"idle" | "run" | "done">("idle")
  const [vars, setVars] = useState<Record<string, string>>({})
  const [ox, oy] = origin
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setPhase("done"); done.current?.(); return }
    let timer = 0
    const land = () => {
      const r = el.getBoundingClientRect(), x = r.width * ox, y = r.height * oy
      const reach = Math.max(...[[0, 0], [r.width, 0], [0, r.height], [r.width, r.height]].map(([cx, cy]) => Math.hypot(cx - x, cy - y)))
      const rand = rng(seed + 9), a = rand() * 6.283, off = Math.min(r.width, r.height) * (0.16 + rand() * 0.1)
      // Nine times the reach: by the end the solid heart of the blot covers every corner.
      setVars({ "--sen-x": `${x}px`, "--sen-y": `${y}px`, "--sen-x2": `${x + Math.cos(a) * off}px`, "--sen-y2": `${y + Math.sin(a) * off}px`, "--sen-s": `${Math.ceil(reach * 9)}px`, "--sen-blot": `url(${inkBlot(seed)})`, "--sen-blot2": `url(${inkBlot(seed + 1)})` })
      setPhase("run")
    }
    const start = () => { timer = window.setTimeout(land, delay) }
    if (!inView) { start(); return () => clearTimeout(timer) }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); start() } }, { threshold: 0.3 })
    io.observe(el)
    return () => { io.disconnect(); clearTimeout(timer) }
  }, [ox, oy, delay, seed, inView])
  // Once the ink has covered everything the mask comes off, so the content is sharp and costs nothing.
  const end = (e: AnimationEvent<HTMLDivElement>) => { if (e.animationName === "sen-muc-loang-spread" && e.target === e.currentTarget) { setPhase("done"); onDone?.() } }
  return (
    <div ref={ref} className={`sen-muc-loang${className ? ` ${className}` : ""}`} data-phase={phase} onAnimationEnd={end}
      style={{ position: "relative", "--sen-d": `${duration}ms`, ...vars, ...style } as CSSProperties}>
      <style href="sen-muc-loang" precedence="default">{css}</style>
      {children}
      {/* The ink sits on top inside the same mask, so it is only seen where the blot has reached, and dries away. */}
      {phase === "run" && ink !== "transparent" && <div aria-hidden="true" className="sen-muc-loang-ink" style={{ background: ink }} />}
    </div>
  )
}
