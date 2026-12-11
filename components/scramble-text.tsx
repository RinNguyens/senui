// Scramble Text: letters shuffle through random glyphs, then settle left to right into the real text.
// From SenUI (https://senui.app/components/scramble-text/). MIT.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each settle as one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return Array.from(s)
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}

function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// The real letter keeps its place (hidden), so the line never changes width; the stand-in is drawn over it.
const css = `
.sen-scr-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.sen-scr-c { position: relative; visibility: hidden; }
.sen-scr-c::after { content: attr(data-c); visibility: visible; position: absolute; left: 50%; top: 0; translate: -50% 0; color: var(--sen-scramble-color, color-mix(in srgb, currentColor 50%, transparent)); }
`

export type ScrambleTextProps = {
  /** The text it settles into. */
  text: string
  /** When it scrambles: once when it comes into view, each time the pointer or focus enters it, or both. */
  trigger?: "view" | "hover" | "both"
  /** The glyphs it shuffles through. Any script works, emoji too. */
  chars?: string
  /** Milliseconds from the first shuffle until the last letter settles. */
  duration?: number
  /** Multiplies every duration: 2 is twice as fast. */
  speed?: number
  /** Colour of the glyphs still shuffling. Defaults to the text colour, half faded. */
  color?: string
  /** Same seed, same shuffle. */
  seed?: number
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function ScrambleText({ text, trigger = "both", chars = "ABCDEGHKLMNOPRSTUVXYĂÂĐÊÔƠƯ0123456789#%&*+=?", duration = 900, speed = 1, color, seed = 1, as: Tag = "span", className, style }: ScrambleTextProps) {
  const ref = useRef<HTMLElement>(null)
  const raf = useRef(0)
  const [fake, setFake] = useState<string[] | null>(null)
  const gs = useMemo(() => graphemes(text), [text])
  const pool = useMemo(() => graphemes(chars).filter((c) => !/\s/.test(c)), [chars])

  const play = useRef(() => {})
  play.current = () => {
    if (raf.current || !pool.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const rnd = mulberry32(seed), dur = duration / speed, t0 = performance.now()
    let step = -1
    const tick = (now: number) => {
      const t = now - t0
      // A new glyph every 50 ms reads as a shuffle; every frame would be a blur.
      if (Math.floor(t / 50) !== step) {
        step = Math.floor(t / 50)
        setFake(gs.map((g, i) => (/^\s+$/.test(g) || t >= dur * (0.3 + (0.7 * (i + 1)) / gs.length) ? "" : pool[Math.floor(rnd() * pool.length)])))
      }
      if (t < dur) raf.current = requestAnimationFrame(tick)
      else { raf.current = 0; setFake(null) }
    }
    raf.current = requestAnimationFrame(tick)
  }

  useEffect(() => {
    const el = ref.current
    if (!el || trigger === "hover") return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play.current() } }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [trigger, text])
  useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0 }, [])

  // Settled letters are plain text, so the finished line shapes and kerns as one run.
  const parts: ReactNode[] = []
  let plain = ""
  gs.forEach((g, i) => {
    const f = fake?.[i]
    if (!f) { plain += g; return }
    if (plain) parts.push(plain)
    plain = ""
    parts.push(<span key={i} className="sen-scr-c" data-c={f}>{g}</span>)
  })
  if (plain) parts.push(plain)

  const hover = trigger === "view" ? undefined : () => play.current()
  return (
    <Tag ref={ref} className={className} onPointerEnter={hover} onFocus={hover}
      style={color ? ({ "--sen-scramble-color": color, ...style } as CSSProperties) : style}>
      <style href="sen-scramble-text" precedence="default">{css}</style>
      <span className="sen-scr-sr">{text}</span>
      <span aria-hidden="true">{parts}</span>
    </Tag>
  )
}
