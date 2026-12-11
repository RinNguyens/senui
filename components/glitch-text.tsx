// Glitch Text: text that now and then breaks into a short RGB-split glitch. Slices jump sideways in red and cyan, a few letters flicker to symbols, and it settles clean again.
// From SenUI (https://senui.app/components/glitch-text/). MIT.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ElementType } from "react"

let cutter: Intl.Segmenter | undefined
const graphemes = (s: string) => {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return s.split(/(?=[\s\S])/u)
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}
function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const GLYPHS = "#%&*+=<>/\\|?!$@01"

const css = `
.sen-gl-w{position:relative;display:inline-block}
.sen-gl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.sen-gl-l{position:absolute;inset:0;pointer-events:none;opacity:0;white-space:inherit}
.sen-gl-x{position:relative;display:inline-block}
.sen-gl-x>i{position:absolute;inset:0;font-style:normal;text-align:center;color:var(--sen-gl-c2)}
.sen-gl-x>span{opacity:0}
.sen-gl-w[data-b] .sen-gl-l{opacity:.88;animation:sen-gl-a var(--sen-gl-d) steps(1,end) both}
.sen-gl-w[data-b] .sen-gl-l+.sen-gl-l{animation-name:sen-gl-b}
.sen-gl-w[data-b="2"] .sen-gl-l{animation-direction:reverse}
.sen-gl-w[data-b] .sen-gl-m{display:inline-block;animation:sen-gl-m var(--sen-gl-d) steps(1,end) both}
@keyframes sen-gl-a{0%{clip-path:inset(8% 0 70% 0);transform:translateX(calc(var(--sen-gl-a)*-5px))}15%{clip-path:inset(55% 0 20% 0);transform:translateX(calc(var(--sen-gl-a)*4px))}30%{clip-path:inset(30% 0 52% 0);transform:translateX(calc(var(--sen-gl-a)*-2px))}45%{clip-path:inset(78% 0 4% 0);transform:translateX(calc(var(--sen-gl-a)*6px))}60%{clip-path:inset(18% 0 60% 0);transform:translateX(calc(var(--sen-gl-a)*-3px))}75%{clip-path:inset(0 0 0 0);transform:translateX(calc(var(--sen-gl-a)*-1.5px))}90%,100%{clip-path:inset(50% 0 50% 0);transform:none}}
@keyframes sen-gl-b{0%{clip-path:inset(62% 0 12% 0);transform:translateX(calc(var(--sen-gl-a)*5px))}15%{clip-path:inset(5% 0 75% 0);transform:translateX(calc(var(--sen-gl-a)*-4px))}30%{clip-path:inset(40% 0 38% 0);transform:translateX(calc(var(--sen-gl-a)*3px))}45%{clip-path:inset(20% 0 66% 0);transform:translateX(calc(var(--sen-gl-a)*-6px))}60%{clip-path:inset(70% 0 8% 0);transform:translateX(calc(var(--sen-gl-a)*2px))}75%{clip-path:inset(0 0 0 0);transform:translateX(calc(var(--sen-gl-a)*1.5px))}90%,100%{clip-path:inset(50% 0 50% 0);transform:none}}
@keyframes sen-gl-m{0%{transform:translateX(calc(var(--sen-gl-a)*1.5px)) skewX(calc(var(--sen-gl-a)*-7deg))}12%{transform:none}45%{transform:translateX(calc(var(--sen-gl-a)*-2px))}55%,100%{transform:none}}
@media (prefers-reduced-motion:reduce){.sen-gl-w[data-b] .sen-gl-l,.sen-gl-w[data-b] .sen-gl-m{animation:none;opacity:0}}
`

export type GlitchTextProps = {
  /** The text. It stays whole for screen readers. */
  text: string
  /** The element to render, e.g. "h1". */
  as?: ElementType
  /** When it glitches: on a timer, when the pointer comes over it, or both. */
  trigger?: "interval" | "hover" | "both"
  /** Average milliseconds between glitches on the timer. Each gap is varied a little. */
  interval?: number
  /** How far the slices jump. 1 is a few pixels. */
  intensity?: number
  /** The two split colours, left and right. */
  colors?: [string, string]
  /** Let a few letters flicker to symbols during a glitch. */
  scramble?: boolean
  /** Multiplies the speed of a glitch and of the timer. */
  speed?: number
  /** No glitches while true. */
  paused?: boolean
  /** A different seed picks different letters and gaps. */
  seed?: number
  className?: string
  style?: CSSProperties
}

export function GlitchText({ text, as: Tag = "span", trigger = "interval", interval = 3200, intensity = 1, colors = ["#ff3864", "#22d3ee"], scramble = true, speed = 1, paused = false, seed = 1, className, style }: GlitchTextProps) {
  const letters = useMemo(() => graphemes(text), [text])
  const [b, setB] = useState(0)
  const [mix, setMix] = useState<Record<number, string> | null>(null)
  const box = useRef<HTMLSpanElement>(null)
  const fire = useRef<() => void>(() => {})
  const k = 1 / (speed || 1)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const r = rng(seed)
    const timers: ReturnType<typeof setTimeout>[] = []
    let loop: ReturnType<typeof setTimeout> | undefined, seen = true, busy = false, n = 0
    // A few whole letters, never spaces, swapped for symbols of their own.
    const pick = () => {
      const m: Record<number, string> = {}, want = Math.max(1, Math.round(letters.length * 0.1))
      for (let i = 0; i < want * 4 && Object.keys(m).length < want; i++) {
        const j = Math.floor(r() * letters.length)
        if (/\S/.test(letters[j])) m[j] = GLYPHS[Math.floor(r() * GLYPHS.length)]
      }
      return m
    }
    const burst = () => {
      if (calm || paused || busy) return
      busy = true
      setB(++n % 2 ? 1 : 2)
      if (scramble) { setMix(pick()); timers.push(setTimeout(() => setMix(pick()), 120 * k), setTimeout(() => setMix(null), 260 * k)) }
      timers.push(setTimeout(() => { setB(0); busy = false }, 440 * k))
    }
    const plan = (first = false) => {
      clearTimeout(loop)
      if (trigger === "hover" || !seen || document.hidden || paused || calm) return
      loop = setTimeout(() => { burst(); plan() }, first ? Math.min(900, interval) * k : interval * (0.55 + r() * 0.9) * k)
    }
    fire.current = burst
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; plan(true) })
    const vis = () => plan()
    io.observe(el)
    document.addEventListener("visibilitychange", vis)
    return () => { clearTimeout(loop); timers.forEach(clearTimeout); io.disconnect(); document.removeEventListener("visibilitychange", vis); fire.current = () => {}; setB(0); setMix(null) }
  }, [letters, trigger, interval, k, paused, scramble, seed])

  return (
    <Tag className={className} style={style}>
      <style href="sen-glitch-text" precedence="default">{css}</style>
      <span ref={box} className="sen-gl-w" data-b={b || undefined} onPointerEnter={() => trigger !== "interval" && fire.current()}
        style={{ "--sen-gl-a": intensity, "--sen-gl-d": `${440 * k}ms`, "--sen-gl-c2": colors[1] } as CSSProperties}>
        <span className="sen-gl-sr">{text}</span>
        <span className="sen-gl-m" aria-hidden="true">
          {mix ? letters.map((g, i) => (mix[i] ? <span key={i} className="sen-gl-x"><span>{g}</span><i>{mix[i]}</i></span> : g)) : text}
        </span>
        <span className="sen-gl-l" aria-hidden="true" style={{ color: colors[0] }}>{text}</span>
        <span className="sen-gl-l" aria-hidden="true" style={{ color: colors[1] }}>{text}</span>
      </span>
    </Tag>
  )
}
