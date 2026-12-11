// Rotating Words: one word in a sentence changes on a timer, and the gap it sits in grows or shrinks to fit the next word.
// From SenUI (https://senui.app/components/rotating-words/). MIT.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react"

// Letters as a reader sees them, so "ữ" and "👋🏽" come in as one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return Array.from(s)
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}

const css = `
.sen-rw-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.sen-rw-box { display: inline-block; position: relative; white-space: nowrap; transition: width var(--sen-rw-t) cubic-bezier(.3, .9, .25, 1); }
.sen-rw-w { display: inline-block; }
.sen-rw-out { position: absolute; left: 0; top: 0; }
.sen-rw-l { display: inline-block; white-space: pre; }
.sen-rw-in .sen-rw-l { animation: sen-rw-in var(--sen-rw-t) cubic-bezier(.2, .7, .2, 1) calc(var(--sen-rw-i) * var(--sen-rw-s)) both; }
.sen-rw-out .sen-rw-l { animation: sen-rw-out calc(var(--sen-rw-t) * .6) cubic-bezier(.5, 0, .75, .3) calc(var(--sen-rw-i) * var(--sen-rw-s) * .5) both; }
@keyframes sen-rw-in { from { opacity: 0; transform: translateY(.5em); filter: blur(4px); } }
@keyframes sen-rw-out { to { opacity: 0; transform: translateY(-.5em); filter: blur(4px); } }
@media (prefers-reduced-motion: reduce) { .sen-rw-box { transition: none; } .sen-rw-out { display: none; } .sen-rw-l { animation: none !important; } }
`

export type RotatingWordsProps = {
  /** The words that take turns. */
  words: string[]
  /** Milliseconds each word stays. */
  interval?: number
  /** What comes before the changing word. */
  before?: ReactNode
  /** What comes after it. */
  after?: ReactNode
  /** Milliseconds between letters as a word comes in. 0 moves the word as one piece. */
  stagger?: number
  /** Colour of the changing word. Defaults to the text colour. */
  color?: string
  /** Multiplies every duration: 2 is twice as fast. */
  speed?: number
  /** Stops on the word showing now. */
  paused?: boolean
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function RotatingWords({ words, interval = 2400, before, after, stagger = 30, color, speed = 1, paused, as: Tag = "span", className, style }: RotatingWordsProps) {
  const ref = useRef<HTMLElement>(null)
  const cur = useRef<HTMLSpanElement>(null)
  const [at, setAt] = useState({ i: 0, prev: -1 })
  const [run, setRun] = useState(false)
  const [width, setWidth] = useState<number>()
  const n = words.length, i = at.i % Math.max(1, n)
  const letters = useMemo(() => words.map(graphemes), [words])

  // Only turn while on screen, in a visible tab, and when motion is welcome.
  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let seen = false
    const sync = () => setRun(seen && !document.hidden)
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync() })
    io.observe(el)
    document.addEventListener("visibilitychange", sync)
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync) }
  }, [])

  useEffect(() => {
    if (!run || paused || n < 2) return
    const id = setTimeout(() => setAt({ i: (i + 1) % n, prev: i }), interval / speed)
    return () => clearTimeout(id)
  }, [run, paused, i, n, interval, speed])

  // The gap follows the word that is in it now; fonts arriving late are caught by the observer.
  useLayoutEffect(() => {
    const el = cur.current
    if (!el) return
    const measure = () => setWidth(el.offsetWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [i, words])

  const word = (k: number, kind: string) => (
    <span key={k} ref={kind === "out" ? undefined : cur} className={`sen-rw-w sen-rw-${kind}`}>
      {(letters[k] ?? []).map((g, j) => <span key={j} className="sen-rw-l" style={{ "--sen-rw-i": j } as CSSProperties}>{g}</span>)}
    </span>
  )
  return (
    <Tag ref={ref} className={className}
      style={{ "--sen-rw-t": `${Math.round(650 / speed)}ms`, "--sen-rw-s": `${stagger / speed}ms`, ...style } as CSSProperties}>
      <style href="sen-rotating-words" precedence="default">{css}</style>
      {before}
      <span className="sen-rw-sr">{words[i]}</span>
      <span className="sen-rw-box" aria-hidden="true" style={{ width, color: `var(--sen-rotating-words-color, ${color ?? "currentColor"})` }}>
        {at.prev >= 0 && at.prev !== i && word(at.prev, "out")}
        {word(i, at.prev < 0 ? "now" : "in")}
      </span>
      {after}
    </Tag>
  )
}
