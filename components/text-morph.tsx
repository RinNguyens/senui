// Text Morph: when the text changes, the letters both words share slide to their new places while the others blur in and out.
// From SenUI (https://senui.app/components/text-morph/). MIT. Needs motion.
import { useEffect, useId, useRef, useState, type CSSProperties, type ElementType } from "react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"

export type TextMorphProps = {
  /** The text to show. Change it and the letters move. */
  text?: string
  /** Or a list of words to cycle through on their own. Used when `text` is left out. */
  words?: string[]
  /** Seconds each word stays, when cycling. */
  interval?: number
  /** Multiplies the speed of the morph. */
  speed?: number
  /** Stops the cycling. */
  paused?: boolean
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null
const graphemes = (s: string) => (seg ? [...seg.segment(s)].map((g) => g.segment) : s.match(/./gsu) ?? [])

/** Each letter gets a key from the letter and how many times it has come before, so the second "a" of one word meets the second "a" of the next. */
function keyed(text: string) {
  const seen = new Map<string, number>()
  return graphemes(text).map((g) => { const n = seen.get(g) ?? 0; seen.set(g, n + 1); return { g, k: `${g}-${n}` } })
}

export function TextMorph({ text, words = ["Design", "Develop", "Deploy"], interval = 2.2, speed = 1, paused = false, as: Tag = "span", className, style }: TextMorphProps) {
  const [i, setI] = useState(0)
  const host = useRef<HTMLElement>(null)
  const id = useId()
  const cycling = text == null && words.length > 1
  const shown = text ?? words[i % Math.max(1, words.length)] ?? ""

  useEffect(() => {
    if (!cycling || paused) return
    let timer = 0, seen = true
    const tick = () => { timer = 0; if (seen && !document.hidden) setI((n) => n + 1); wait() }
    const wait = () => { if (!timer) timer = window.setTimeout(tick, (interval * 1000) / speed) }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting })
    if (host.current) io.observe(host.current)
    wait()
    return () => { clearTimeout(timer); io.disconnect() }
  }, [cycling, paused, interval, speed])

  const d = 0.5 / speed
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", duration: d, bounce: 0.15 }}>
      <Tag ref={host} className={className} style={{ display: "inline-block", whiteSpace: "pre", ...style }}>
        <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{shown}</span>
        <span aria-hidden="true" style={{ display: "inline-flex" }}>
          <AnimatePresence mode="popLayout" initial={false}>
            {keyed(shown).map(({ g, k }) => (
              <motion.span key={k} layoutId={`${id}${k}`} style={{ display: "inline-block" }}
                initial={{ opacity: 0, filter: "blur(6px)", y: "0.25em" }} animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} exit={{ opacity: 0, filter: "blur(6px)", y: "-0.25em" }}>
                {g}
              </motion.span>
            ))}
          </AnimatePresence>
        </span>
      </Tag>
    </MotionConfig>
  )
}
