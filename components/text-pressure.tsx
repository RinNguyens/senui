// Text Pressure: a headline that fills its width, its letters swelling wider and heavier toward the pointer.
// From SenUI (https://senui.app/components/text-pressure/). MIT.
import { useEffect, useMemo, useRef, type CSSProperties, type ElementType } from "react"

// Letters as a reader sees them: "Ộ" swells as one letter, never as an O with two loose marks.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return Array.from(s)
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}

const look = (wg: [number, number], wd: [number, number], t: number) => {
  const w = wg[0] + (wg[1] - wg[0]) * t
  return { fontVariationSettings: `"wght" ${w.toFixed(0)}, "wdth" ${(wd[0] + (wd[1] - wd[0]) * t).toFixed(1)}`, fontWeight: String(Math.round(w)) }
}

const css = `
.sen-tp { display: block; }
.sen-tp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.sen-tp-row { display: flex; justify-content: space-between; white-space: pre; line-height: 1.05; padding-top: .14em; }
`

export type TextPressureProps = {
  /** The headline. One line: it is sized to fill the width. */
  text: string
  /** Weight (wght) far from the pointer, and right under it. */
  weight?: [number, number]
  /** Width (wdth) far from the pointer, and right under it. Needs a font with a width axis, like Roboto Flex. */
  width?: [number, number]
  /** Reach of the pointer, as a share of the headline's width. */
  radius?: number
  /** Size the type so the line fills its container. */
  fit?: boolean
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function TextPressure({ text, weight = [200, 900], width = [60, 150], radius = 0.3, fit = true, as: Tag = "div", className, style }: TextPressureProps) {
  const ref = useRef<HTMLElement>(null)
  const row = useRef<HTMLSpanElement>(null)
  const opts = useRef({ weight, width, radius, fit })
  opts.current = { weight, width, radius, fit }
  const gs = useMemo(() => graphemes(text), [text])
  const refit = useRef(() => {})

  useEffect(() => {
    const el = ref.current, rw = row.current
    if (!el || !rw) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const letters = Array.from(rw.children) as HTMLElement[]
    const pull = letters.map(() => 0.5)
    let px: number | null = null, py = 0, raf = 0, cw = -1

    // With no pointer, the press rests on the middle of the line: that is the still frame.
    const frame = (instant: boolean) => {
      const { weight: wg, width: wd, radius: r } = opts.current
      const box = el.getBoundingClientRect(), reach = Math.max(1, r * box.width)
      const cx = px ?? box.left + box.width / 2, cy = px === null ? box.top + box.height / 2 : py
      let busy = false
      letters.map((l) => l.getBoundingClientRect()).forEach((b, i) => {
        const d = Math.hypot(cx - b.left - b.width / 2, cy - b.top - b.height / 2) / reach
        const goal = Math.exp(-1.5 * d * d), v = instant ? goal : pull[i] + (goal - pull[i]) * 0.16
        pull[i] = Math.abs(goal - v) < 0.002 ? goal : v
        if (pull[i] !== goal) busy = true
      })
      letters.forEach((l, i) => Object.assign(l.style, look(wg, wd, pull[i])))
      return busy
    }
    const tick = () => { raf = 0; if (frame(still)) raf = requestAnimationFrame(tick) }
    const go = () => { if (!raf) raf = requestAnimationFrame(tick) }

    // Fill the width: measure the line at rest and scale the type; a few rounds, as the press
    // moves a little each time the letters do.
    const size = (force?: boolean) => {
      if (!force && rw.clientWidth === cw) return
      cw = rw.clientWidth
      rw.style.fontSize = ""
      if (opts.current.fit) {
        const keep = px
        px = null
        for (let k = 0; k < 3; k++) {
          frame(true)
          const sum = letters.reduce((s, l) => s + l.getBoundingClientRect().width, 0)
          if (sum) rw.style.fontSize = `${(parseFloat(getComputedStyle(rw).fontSize) * cw) / sum}px`
        }
        px = keep
      }
      go()
    }
    size(true)
    const ro = new ResizeObserver(() => size())
    ro.observe(rw)
    const again = (refit.current = () => size(true))
    document.fonts?.ready.then(() => refit.current())
    document.fonts?.addEventListener("loadingdone", again)

    const move = (e: PointerEvent) => { px = e.clientX; py = e.clientY; go() }
    const away = (e: PointerEvent) => { if (e.type === "pointerout" ? !e.relatedTarget : e.pointerType !== "mouse") { px = null; go() } }
    const on = () => {
      addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", move, { passive: true })
      addEventListener("pointerup", away); addEventListener("pointercancel", away); addEventListener("pointerout", away)
    }
    const off = () => {
      removeEventListener("pointermove", move); removeEventListener("pointerdown", move)
      removeEventListener("pointerup", away); removeEventListener("pointercancel", away); removeEventListener("pointerout", away)
    }
    const io = still ? null : new IntersectionObserver(([e]) => { off(); if (e.isIntersecting) on() })
    io?.observe(el)
    return () => {
      io?.disconnect(); off(); ro.disconnect(); cancelAnimationFrame(raf)
      document.fonts?.removeEventListener("loadingdone", again)
      refit.current = () => {}
    }
  }, [gs, fit])
  // New axes or reach: settle the line again with them.
  useEffect(() => refit.current(), [weight[0], weight[1], width[0], width[1], radius]) // eslint-disable-line react-hooks/exhaustive-deps

  const mid = look(weight, width, 0.5)
  return (
    <Tag ref={ref} className={className ? `sen-tp ${className}` : "sen-tp"} style={style}>
      <style href="sen-text-pressure" precedence="default">{css}</style>
      <span className="sen-tp-sr">{text}</span>
      <span ref={row} className="sen-tp-row" aria-hidden="true">
        {gs.map((g, i) => <span key={i} style={mid}>{g}</span>)}
      </span>
    </Tag>
  )
}
