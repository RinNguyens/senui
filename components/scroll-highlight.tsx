// Scroll Highlight: a paragraph whose words go from faint to full ink, one after another, as it scrolls through the screen.
// From SenUI (https://senui.app/components/scroll-highlight/). MIT.
import { useEffect, useMemo, useRef, type CSSProperties, type ElementType } from "react"

// Cut by what a reader sees: words in any script (Japanese and Thai too), letters as whole graphemes.
const cutters: Partial<Record<"grapheme" | "word", Intl.Segmenter>> = {}
function cut(s: string, by: "grapheme" | "word") {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return by === "word" ? s.split(/(\s+)/).filter(Boolean) : Array.from(s)
  return Array.from((cutters[by] ??= new Intl.Segmenter(undefined, { granularity: by })).segment(s), (x) => x.segment)
}

// Browsers with scroll-driven animations do it all in CSS, off the main thread. The others get
// --sen-sh-x (how far the paragraph is through its scroller) from a scroll listener, and the same
// sum in calc(). Before either starts, every word is at full ink.
const css = `
@supports (animation-timeline: view()) {
  .sen-sh { view-timeline: --sen-sh-t block; }
  .sen-sh-p { animation: sen-sh linear both; animation-timeline: --sen-sh-t; animation-range: cover calc(var(--sen-sh-a) * 100%) cover calc(var(--sen-sh-b) * 100%); }
}
@keyframes sen-sh { from { opacity: var(--sen-sh-dim); } to { opacity: 1; } }
.sen-sh[data-sen-js] .sen-sh-p { opacity: calc(var(--sen-sh-dim) + (1 - var(--sen-sh-dim)) * clamp(0, (var(--sen-sh-x, 0) - var(--sen-sh-a)) / (var(--sen-sh-b) - var(--sen-sh-a)), 1)); }
.sen-sh-p { color: var(--sen-scroll-highlight-color, currentColor); }
@media (prefers-reduced-motion: reduce) { .sen-sh .sen-sh-p { animation: none; opacity: 1 !important; } }
`

export type ScrollHighlightProps = {
  /** The paragraph. */
  text: string
  /** Light it word by word, or letter by letter. */
  by?: "word" | "letter"
  /** How faint a piece is before its turn, from 0 (gone) to 1 (no change). */
  dim?: number
  /** Where the first piece lights, as progress of the paragraph through the screen: 0 when its top
   *  meets the bottom of the screen, 1 when its bottom leaves the top. */
  start?: number
  /** Where the last piece is fully lit, on the same scale. */
  end?: number
  /** Colour of the text. Defaults to the text colour. */
  color?: string
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function ScrollHighlight({ text, by = "word", dim = 0.18, start = 0.15, end = 0.55, color, as: Tag = "p", className, style }: ScrollHighlightProps) {
  const ref = useRef<HTMLElement>(null)
  const toks = useMemo(() => {
    const out: string[] = []
    // Punctuation stays with its word, so "chưa?" lights as one.
    for (const s of cut(text, "word")) {
      const last = out.length - 1
      if (last >= 0 && !/\s/.test(s) && !/\s$/.test(out[last]) && !/[\p{L}\p{N}]/u.test(s)) out[last] += s
      else if (last >= 0 && /^\s+$/.test(s)) out[last] += s
      else out.push(s)
    }
    return by === "letter" ? out.flatMap((w) => cut(w, "grapheme")) : out
  }, [text, by])

  useEffect(() => {
    const el = ref.current
    if (!el || CSS.supports("animation-timeline: view()") || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // The nearest scroller is what the paragraph moves through: a panel, or the page.
    let box = el.parentElement
    while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement
    const target: HTMLElement | Window = box ?? window
    let raf = 0
    const update = () => {
      raf = 0
      const r = el.getBoundingClientRect(), top = box ? box.getBoundingClientRect().top + box.clientTop : 0, h = box ? box.clientHeight : innerHeight
      el.style.setProperty("--sen-sh-x", String((top + h - r.top) / (h + r.height)))
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(update) }
    const io = new IntersectionObserver(([e]) => {
      target.removeEventListener("scroll", on)
      if (e.isIntersecting) { target.addEventListener("scroll", on, { passive: true }); on() }
    })
    el.setAttribute("data-sen-js", "")
    update()
    io.observe(el)
    addEventListener("resize", on)
    return () => {
      io.disconnect(); target.removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(raf)
      el.removeAttribute("data-sen-js"); el.style.removeProperty("--sen-sh-x")
    }
  }, [])

  // Each piece lights over its own stretch of the scroll; the stretches overlap, so a soft edge
  // of a few words travels through the text instead of one hard cut.
  const n = toks.filter((t) => !/^\s+$/.test(t)).length
  const span = Math.max(0.01, end - start), win = span * Math.min(1, 4 / Math.max(1, n))
  let i = 0
  return (
    <Tag ref={ref} className={className ? `sen-sh ${className}` : "sen-sh"}
      style={{ "--sen-sh-dim": Math.min(1, Math.max(0, dim)), ...(color ? { "--sen-scroll-highlight-color": color } : null), ...style } as CSSProperties}>
      <style href="sen-scroll-highlight" precedence="default">{css}</style>
      {toks.map((t, k) => {
        if (/^\s+$/.test(t)) return t
        const a = start + ((span - win) * i++) / Math.max(1, n - 1)
        return <span key={k} className="sen-sh-p" style={{ "--sen-sh-a": a.toFixed(4), "--sen-sh-b": (a + win).toFixed(4) } as CSSProperties}>{t}</span>
      })}
    </Tag>
  )
}
