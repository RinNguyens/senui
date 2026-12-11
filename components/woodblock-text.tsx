// WoodblockText: text printed like a Đông Hồ woodblock. Each colour block is pressed in turn, a little out of register, the ink has rough edges and misses in places, and the black line block comes last.
// From SenUI (https://senui.app/components/woodblock-text/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react"

/** The traditional inks: yellow from hoa hoè, red from sỏi son, green from lá chàm. */
export const KHAC_GO_COLORS = ["#e0a32a", "#c9442d", "#3c7b58"]

// Which way each block slips. No printer lines up four blocks by hand.
const SLIP = [[-1, 0.7], [0.9, -0.6], [0.4, 1], [-0.7, -0.9]]

const css = `
.sen-khacgo { position: relative; display: inline-block; isolation: isolate; }
.sen-khacgo-plate { display: block; opacity: 0; mix-blend-mode: multiply; }
.sen-khacgo[data-on] .sen-khacgo-plate { opacity: 1; animation: sen-khacgo-press .45s cubic-bezier(.2, .8, .3, 1) both; animation-delay: calc(var(--sen-i) * var(--sen-gap)); }
@keyframes sen-khacgo-press { from { opacity: 0; scale: 1.05; translate: 0 -.16em; } 55% { opacity: 1; scale: .995; translate: 0 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .sen-khacgo .sen-khacgo-plate { opacity: 1; animation: none; } }
`

export type WoodblockTextProps = {
  /** The text to print. */
  children: string
  /** One ink per colour block. The letters (or words) take them in turn. */
  colors?: string[]
  /** Ink of the line block, printed last. */
  ink?: string
  /** Colour of the paper. Use "transparent" on a light page of your own. */
  paper?: string
  /** How far the blocks sit out of register, in px. */
  offset?: number
  /** How ragged the edge of the ink is, in px. */
  rough?: number
  /** 0 prints solid; towards 1 the ink misses more of the paper. */
  wear?: number
  /** Change colour at every letter or at every word. */
  by?: "letter" | "word"
  /** The line block prints outlines only, so the colour shows inside. Off prints solid black letters. */
  outline?: boolean
  /** Milliseconds between one block and the next. */
  gap?: number
  /** Start when it scrolls into view (default) or straight away. */
  inView?: boolean
  className?: string
  style?: CSSProperties
}

export function WoodblockText({ children, colors = KHAC_GO_COLORS, ink = "#1c1611", paper = "#eadfc4", offset = 2.5, rough = 2, wear = 0.3, by = "letter", outline = true, gap = 380, inView = true, className, style }: WoodblockTextProps) {
  const id = `sen-khacgo-${useId().replace(/[^a-z0-9]/gi, "")}`
  const ref = useRef<HTMLSpanElement>(null)
  const [on, setOn] = useState(false)
  // Cut the text into pieces and deal the colour blocks out over them; spaces belong to no block.
  const pieces = useMemo(() => {
    const parts = by === "word" ? children.split(/(\s+)/) : Array.from(children)
    let n = 0
    return parts.map((text) => ({ text, plate: text.trim() ? n++ % Math.max(1, colors.length) : -1 }))
  }, [children, by, colors.length])
  useEffect(() => {
    const el = ref.current
    if (!el || !inView) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [inView])
  const plate = (i: number): CSSProperties => {
    const [dx, dy] = SLIP[i % SLIP.length]
    return { "--sen-i": i, transform: `translate(${(dx * offset).toFixed(2)}px, ${(dy * offset).toFixed(2)}px)` } as CSSProperties
  }
  // The rough-ink filter goes on only once printing starts, after mount: Chrome can miss a url(#…)
  // filter that is there from the first paint and draw the text blank. Every plate carries the same
  // per-piece spans, so all of them break lines at the same places (spans change the kerning).
  const print = (i: number, show: (plate: number) => boolean) => (
    <span style={{ display: "block", filter: on ? `url(#${id}-${i})` : undefined }}>
      {pieces.map((p, k) => <span key={k} style={{ visibility: show(p.plate) ? undefined : "hidden" }}>{p.text}</span>)}
    </span>
  )
  return (
    <span ref={ref} className={`sen-khacgo${className ? ` ${className}` : ""}`} data-on={on || undefined}
      style={{ "--sen-gap": `${gap}ms`, padding: ".3em .55em", background: paper, boxShadow: paper === "transparent" ? undefined : "inset 0 0 1.6em rgb(120 84 30 / .16)", ...style } as CSSProperties}>
      <style href="sen-khacgo" precedence="default">{css}</style>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        {[...colors, ink].map((_, i) => (
          <filter key={i} id={`${id}-${i}`} x="-5%" y="-10%" width="110%" height="120%">
            {/* Slow noise pushes the edge about; fine noise is where the block did not take the ink. */}
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed={i * 11 + 3} result="edge" />
            <feDisplacementMap in="SourceGraphic" in2="edge" scale={rough * 2} xChannelSelector="R" yChannelSelector="G" result="cut" />
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="1" seed={i * 7 + 1} />
            <feColorMatrix type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 ${9 * (1 - wear * 0.62)}`} result="miss" />
            <feComposite in="cut" in2="miss" operator="in" />
          </filter>
        ))}
      </svg>
      <span style={{ position: "relative", display: "block" }}>
        {colors.map((c, i) => (
          <span key={i} aria-hidden="true" className="sen-khacgo-plate" style={{ position: "absolute", inset: 0, color: c, ...plate(i) }}>
            {print(i, (n) => n === i)}
          </span>
        ))}
        <span className="sen-khacgo-plate" style={{ position: "relative", color: outline ? "transparent" : ink, WebkitTextStroke: outline ? `.035em ${ink}` : undefined, ...plate(colors.length) }}>
          {print(colors.length, () => true)}
        </span>
      </span>
    </span>
  )
}
