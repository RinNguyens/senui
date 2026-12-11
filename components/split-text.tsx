// Split Text: letters, words or lines arrive one after another when the text scrolls into view.
// From SenUI (https://senui.app/components/split-text/). MIT.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ElementType } from "react"

// Cut by what a reader sees: "ệ", "👍🏽" and "क्षि" stay one letter; Japanese and Thai still split into words.
const cutters: Partial<Record<"grapheme" | "word", Intl.Segmenter>> = {}
function cut(s: string, by: "grapheme" | "word") {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return by === "word" ? s.split(/(\s+)/).filter(Boolean).map((segment) => ({ segment, isWordLike: !/^\s/.test(segment) })) : Array.from(s, (segment) => ({ segment, isWordLike: true }))
  return Array.from((cutters[by] ??= new Intl.Segmenter(undefined, { granularity: by })).segment(s))
}

/** Words with their punctuation attached ("chưa?" and "“Xin" stay whole), and the spaces between them. */
function words(s: string) {
  const out: { t: string; sp: boolean; w: boolean }[] = []
  for (const { segment, isWordLike } of cut(s, "word")) {
    const sp = /^\s+$/.test(segment), last = out[out.length - 1]
    if (last && !last.sp && !sp && (!isWordLike || !last.w)) { last.t += segment; last.w ||= !!isWordLike }
    else out.push({ t: segment, sp, w: !!isWordLike })
  }
  return out
}

const css = `
.sen-split-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.sen-split-w, .sen-split-p { display: inline-block; white-space: pre; }
.sen-split-p { opacity: 0; }
.sen-split[data-sen-on] .sen-split-p { opacity: 1; animation: sen-split-rise var(--sen-split-d) cubic-bezier(.2, .7, .2, 1) both; }
.sen-split[data-sen-fx=blur][data-sen-on] .sen-split-p { animation-name: sen-split-blur; }
.sen-split[data-sen-fx=fade][data-sen-on] .sen-split-p { animation-name: sen-split-fade; }
@keyframes sen-split-rise { from { opacity: 0; transform: translateY(.6em); } }
@keyframes sen-split-blur { from { opacity: 0; filter: blur(.3em); transform: scale(1.06); } }
@keyframes sen-split-fade { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sen-split .sen-split-p { opacity: 1; animation: none !important; } }
`

export type SplitTextProps = {
  /** The text to show. */
  text: string
  /** What arrives one at a time: each letter, each word, or each line as it wraps. */
  by?: "letter" | "word" | "line"
  /** Milliseconds between one piece and the next. Defaults to 28 for letters, 70 for words, 140 for lines. */
  stagger?: number
  /** Milliseconds each piece takes to arrive. */
  duration?: number
  /** How a piece arrives: rising from below, out of a blur, or fading in. */
  effect?: "rise" | "blur" | "fade"
  /** Milliseconds before the first piece moves. */
  delay?: number
  /** Multiplies every duration: 2 is twice as fast. */
  speed?: number
  /** Wait until the text is on screen before it plays. */
  inView?: boolean
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function SplitText({ text, by = "letter", stagger, duration = 700, effect = "rise", delay = 0, speed = 1, inView = true, as: Tag = "p", className, style }: SplitTextProps) {
  const ref = useRef<HTMLElement>(null)
  const [on, setOn] = useState(false)
  const [rows, setRows] = useState<number[]>([])
  const toks = useMemo(() => words(text), [text])

  useEffect(() => {
    const el = ref.current
    if (!el || !inView) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { rootMargin: "0px 0px -12% 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [inView])

  // Lines exist only once the text is laid out: read which line each word landed on.
  useLayoutEffect(() => {
    const el = ref.current
    if (by !== "line" || !el) return
    const measure = () => {
      let top = -1e9, row = -1
      const next = Array.from(el.querySelectorAll<HTMLElement>(".sen-split-w"), (w) => {
        if (w.offsetTop > top + w.offsetHeight / 2) { top = w.offsetTop; row++ }
        return row
      })
      setRows((old) => (old.join() === next.join() ? old : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [by, text])

  const gap = (stagger ?? (by === "letter" ? 28 : by === "word" ? 70 : 140)) / speed
  let n = 0, w = 0
  const piece = (t: string, i: number, k: number) => (
    <span key={k} className="sen-split-p" style={{ animationDelay: `${Math.round(delay / speed + i * gap)}ms` }}>{t}</span>
  )

  return (
    <Tag ref={ref} className={className ? `sen-split ${className}` : "sen-split"} data-sen-fx={effect} data-sen-on={on || undefined}
      style={{ "--sen-split-d": `${Math.round(duration / speed)}ms`, ...style } as CSSProperties}>
      <style href="sen-split-text" precedence="default">{css}</style>
      <span className="sen-split-sr">{text}</span>
      <span aria-hidden="true">
        {toks.map((t, k) => t.sp ? t.t : (
          <span key={k} className="sen-split-w">
            {by === "letter" ? cut(t.t, "grapheme").map((g, j) => piece(g.segment, n++, j)) : piece(t.t, by === "line" ? rows[w++] ?? 0 : n++, 0)}
          </span>
        ))}
      </span>
    </Tag>
  )
}
