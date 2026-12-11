// Stream Text: text that arrives piece by piece like an AI answer, each new piece fading in behind a blinking caret.
// From SenUI (https://senui.app/components/stream-text/). MIT.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react"

type Seg = { segment: string; index: number; isWordLike?: boolean }
const cutters: Partial<Record<"grapheme" | "word", Intl.Segmenter>> = {}
function cut(s: string, by: "grapheme" | "word"): Seg[] {
  if (typeof Intl === "undefined" || !Intl.Segmenter) {
    let index = 0
    return (by === "word" ? s.split(/(\s+)/).filter(Boolean) : Array.from(s)).map((segment) => ({ segment, index: (index += segment.length) - segment.length, isWordLike: /\S/.test(segment) }))
  }
  return Array.from((cutters[by] ??= new Intl.Segmenter(undefined, { granularity: by })).segment(s))
}

/** Where a simulated stream may pause: before each word, or after each whole letter. */
function stops(s: string, by: "word" | "letter") {
  const out = cut(s, by === "word" ? "word" : "grapheme").filter((g) => g.index && (by === "letter" || g.isWordLike)).map((g) => g.index)
  out.push(s.length)
  return out
}

function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const css = `
.sen-st { white-space: pre-wrap; }
.sen-st-new { animation: sen-st-in var(--sen-st-t) ease-out backwards; }
.sen-st-caret { display: inline-block; width: max(2px, .09em); height: 1.1em; margin-left: .12em; vertical-align: -.2em; border-radius: 1px; background: currentColor; animation: sen-st-blink 1.05s step-end infinite; }
@keyframes sen-st-in { from { opacity: 0; filter: blur(3px); } }
@keyframes sen-st-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sen-st-new, .sen-st-caret { animation: none; } }
`

export type StreamTextProps = {
  /** The answer. When simulating, the whole of it; from a real stream, everything received so far. */
  text: string
  /** Reveal `text` on its own, at `rate`. Turn off when `text` grows from a real stream: then only the part that is new fades in. */
  simulate?: boolean
  /** Pieces per second when simulating. */
  rate?: number
  /** Simulate word by word, or letter by letter (whole letters: "ệ" never shows up half made). */
  by?: "word" | "letter"
  /** Show a blinking caret while text is still arriving. */
  caret?: boolean
  /** Milliseconds each new piece takes to fade in. */
  fade?: number
  /** Multiplies the pace: 2 is twice as fast. */
  speed?: number
  /** Same seed, same rhythm of pauses. */
  seed?: number
  /** When simulating, wait until it is on screen before it starts. */
  inView?: boolean
  /** Called when a simulated answer has fully arrived. */
  onDone?: () => void
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function StreamText({ text, simulate = true, rate = 22, by = "word", caret = true, fade = 500, speed = 1, seed = 1, inView = true, onDone, as: Tag = "p", className, style }: StreamTextProps) {
  const ref = useRef<HTMLElement>(null)
  const [go, setGo] = useState(false)
  const [still, setStill] = useState(false)
  const [n, setN] = useState(0)
  const [live, setLive] = useState(false)
  const shown = simulate && !still ? text.slice(0, n) : text

  useEffect(() => {
    setStill(matchMedia("(prefers-reduced-motion: reduce)").matches)
    const el = ref.current
    if (!el || !simulate || !inView) { setGo(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setGo(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [simulate, inView])

  // Chunks: every time the text grows, what is new becomes its own piece and fades in. A piece
  // never starts inside a letter: if a stream splits "क्षि" or "ệ" in two, the halves join up.
  const [st, setSt] = useState(() => ({ s: shown, marks: [] as number[] }))
  if (st.s !== shown) {
    const starts = new Set(cut(shown, "grapheme").map((g) => g.index))
    const snap = (m: number) => { while (m > 0 && m < shown.length && !starts.has(m)) m--; return m }
    const marks = still ? [] : (shown.startsWith(st.s) ? [...st.marks, st.s.length] : [0]).map(snap).filter((m, i, a) => m < shown.length && a.indexOf(m) === i)
    setSt({ s: shown, marks })
  }

  // The simulated stream: an uneven rhythm, sometimes two pieces at once, as real tokens arrive.
  const ends = useMemo(() => stops(text, by), [text, by])
  const was = useRef(text)
  useEffect(() => {
    if (!text.startsWith(was.current.slice(0, n))) setN(0)
    was.current = text
  }, [text]) // eslint-disable-line react-hooks/exhaustive-deps
  const done = useRef(onDone)
  done.current = onDone
  const told = useRef("")
  useEffect(() => {
    if (!simulate || !go) return
    if (still || n >= text.length) { if (told.current !== text) { told.current = text; done.current?.() } return }
    const rnd = mulberry32(seed * 7919 + n)
    let k = ends.findIndex((e) => e > n)
    if (rnd() < 0.3) k = Math.min(ends.length - 1, k + 1)
    const id = setTimeout(() => setN(ends[k]), (1000 / (rate * speed)) * (0.35 + rnd() * 1.3))
    return () => clearTimeout(id)
  }, [simulate, go, still, n, text, ends, rate, speed, seed])

  // A real stream has no end marker: the caret stays while text keeps coming, and goes after a quiet second.
  const heard = useRef(text)
  useEffect(() => {
    if (simulate || heard.current === text) return
    heard.current = text
    setLive(true)
    const id = setTimeout(() => setLive(false), 1200)
    return () => clearTimeout(id)
  }, [text, simulate])

  const busy = simulate ? !still && n < text.length : live
  const parts: ReactNode[] = []
  const first = st.marks[0] ?? shown.length
  if (first > 0) parts.push(shown.slice(0, first))
  st.marks.forEach((m, i) => parts.push(<span key={m} className="sen-st-new">{shown.slice(m, st.marks[i + 1] ?? shown.length)}</span>))

  return (
    <Tag ref={ref} className={className ? `sen-st ${className}` : "sen-st"} aria-busy={busy || undefined}
      style={{ "--sen-st-t": `${Math.round(fade / speed)}ms`, ...style } as CSSProperties}>
      <style href="sen-stream-text" precedence="default">{css}</style>
      {parts}
      {caret && busy && <span className="sen-st-caret" aria-hidden="true" />}
    </Tag>
  )
}
