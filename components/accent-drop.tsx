// AccentDrop: text first shown without diacritics, the way an old SMS was typed, then every mark drops onto its letter one by one until it reads properly.
// From SenUI (https://senui.app/components/accent-drop/), first published in vnlogos Studio. MIT.
import { useEffect, useMemo, useState, type CSSProperties } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each stay one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [...s]
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}


const SHAPES = "̛̂̆" // circumflex, breve, horn: they change the vowel itself
const BELOW = "̣" // the dot of thanh nặng, the only mark that sits under the letter
const BAR = "̵" // stands in for the stroke of đ

/** The same text with every mark taken off: "Anh ăn cơm chưa" becomes "Anh an com chua". */
export function stripMarks(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
}

type Glyph = { full: string; base: string; marks: string[]; first: number }

function glyphs(text: string): { list: Glyph[]; total: number } {
  let total = 0
  const list = graphemes(text.normalize("NFC")).map((full) => {
    let base = full, marks: string[] = []
    if (full === "đ" || full === "Đ") { base = full === "đ" ? "d" : "D"; marks = [BAR] }
    else {
      // Only real accents drop: an emoji's skin tone or a Hindi vowel sign stays on its letter.
      const d = full.normalize("NFD"), rest = [...d].filter((c) => /[\u0300-\u036f]/.test(c))
      // The vowel gets its shape first (ă, ê, ơ), then its tone, as when writing by hand.
      base = d.replace(/[\u0300-\u036f]/g, "").normalize("NFC"); marks = rest.sort((x, y) => Number(SHAPES.includes(y)) - Number(SHAPES.includes(x)))
    }
    const g = { full, base, marks, first: total }
    total += marks.length
    return g
  })
  return { list, total }
}

// The letter with only its first `k` marks on.
const worn = (g: Glyph, k: number) => (k >= g.marks.length ? g.full : g.marks[0] === BAR ? g.base : (g.base + g.marks.slice(0, k).join("")).normalize("NFC"))

const css = `
.sen-bo-dau-mark { position: absolute; left: 50%; top: 0; pointer-events: none; animation: sen-bo-dau-down cubic-bezier(.55, 0, 1, .7) both; }
.sen-bo-dau-mark[data-up] { animation-name: sen-bo-dau-up; }
.sen-bo-dau-hit { display: inline-block; animation: sen-bo-dau-hit .22s cubic-bezier(.2, .8, .3, 1); }
@keyframes sen-bo-dau-down { 0% { opacity: 0; transform: translate(-50%, -1.15em); } 30% { opacity: 1; } 100% { opacity: 1; transform: translate(-50%, 0); } }
@keyframes sen-bo-dau-up { 0% { opacity: 0; transform: translate(-50%, .9em); } 30% { opacity: 1; } 100% { opacity: 1; transform: translate(-50%, 0); } }
@keyframes sen-bo-dau-hit { from { transform: translateY(.07em); } to { transform: none; } }
`

export type AccentDropProps = {
  /** The text as it should read in the end, with all its marks. */
  text: string
  /** Milliseconds between one mark and the next. */
  stagger?: number
  /** Milliseconds the finished line stays before it starts over. */
  pause?: number
  /** Start over after the pause. */
  loop?: boolean
  /** Colour of a mark while it is falling. Defaults to the text colour. */
  accent?: string
  className?: string
  style?: CSSProperties
}

export function AccentDrop({ text, stagger = 150, pause = 2200, loop = true, accent = "currentColor", className, style }: AccentDropProps) {
  const { list, total } = useMemo(() => glyphs(text), [text])
  // A fall lasts longer than the gap between marks, so several are in the air at once.
  const air = Math.max(1, Math.round(340 / Math.max(20, stagger)))
  const end = total + air
  // n marks have left so far. Before the page wakes up, and for reduced motion, they have all landed.
  const [n, setN] = useState(end)
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(end); return }
    setLive(true)
    setN(0)
  }, [end, text])

  useEffect(() => {
    if (!live || (n >= end && !loop)) return
    // The bare line holds for a moment first: it has to be read as an SMS before it is corrected.
    const wait = n >= end ? pause : n === 0 ? Math.max(700, pause * 0.4) : stagger
    const id = setTimeout(() => setN(n >= end ? 0 : n + 1), wait)
    return () => clearTimeout(id)
  }, [n, live, end, loop, pause, stagger])

  const shown = Math.min(n, end)
  return (
    <span className={className} role="img" aria-label={text} style={style}>
      <style href="sen-bo-dau" precedence="default">{css}</style>
      <span aria-hidden="true">
        {text.split(/(\s+)/).map((word, w, parts) => {
          const from = graphemes(parts.slice(0, w).join("").normalize("NFC")).length
          const size = graphemes(word.normalize("NFC")).length
          return /^\s*$/.test(word) ? word : (
            <span key={w} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
              {list.slice(from, from + size).map((g, i) => {
                if (!g.marks.length) return g.base
                const landed = Math.max(0, Math.min(g.marks.length, shown - air - g.first))
                return (
                  <span key={i} style={{ position: "relative", display: "inline-block" }}>
                    <span key={landed} className={landed && live ? "sen-bo-dau-hit" : undefined}>{worn(g, landed)}</span>
                    {g.marks.map((m, j) => g.first + j < shown && g.first + j >= shown - air && (
                      <span key={j} className="sen-bo-dau-mark" data-up={m === BELOW || undefined} style={{ color: accent, animationDuration: `${air * stagger}ms` }}>{`\u00a0${m}`}</span>
                    ))}
                  </span>
                )
              })}
            </span>
          )
        })}
      </span>
    </span>
  )
}
