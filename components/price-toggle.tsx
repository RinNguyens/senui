// PriceToggle: a price that switches between the shorthand of a shop sign or a chat ("25k", "1tr2") and the full figure ("25.000 ₫", "1.200.000 ₫"), the digits rolling into place.
// From SenUI (https://senui.app/components/price-toggle/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each stay one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [...s]
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}


/** Calls `tick` every `ms` while `el` is on screen and the page is visible. `wake` runs each time it starts again. */
function every(el: Element, ms: number, tick: () => void, wake?: () => void) {
  let id = 0, seen = false
  const go = () => {
    const on = seen && !document.hidden
    if (on && !id) { wake?.(); id = window.setInterval(tick, ms) }
    else if (!on && id) { clearInterval(id); id = 0 }
  }
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() })
  io.observe(el)
  document.addEventListener("visibilitychange", go)
  return () => { clearInterval(id); io.disconnect(); document.removeEventListener("visibilitychange", go) }
}


const dots = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")

/** A price in đồng, written in full ("1.200.000 ₫") or the street way ("1tr2"). The shorthand keeps three digits after the unit at most, so 1.234.567 becomes "1tr235". */
export function formatGia(value: number, style: "short" | "full" = "short", symbol = "₫") {
  const v = Math.round(Math.abs(value)), sign = value < 0 ? "-" : ""
  if (style === "full") return `${sign}${dots(v)}\u00a0${symbol}`
  // The biggest unit that fits, then what is left as the digits after it with the trailing zeros dropped: 25.500 is 25k5, 1.250.000 is 1tr25.
  for (const [unit, word] of [[1e9, "tỷ"], [1e6, "tr"], [1e3, "k"]] as const) {
    if (v < unit) continue
    let whole = Math.floor(v / unit), rest = Math.round(((v % unit) / unit) * 1000)
    if (rest === 1000) { whole += 1; rest = 0 }
    return `${sign}${whole}${word}${rest ? String(rest).padStart(3, "0").replace(/0+$/, "") : ""}`
  }
  return `${sign}${v}đ`
}

const css = `
.sen-gia-tien-slot { display: inline-block; position: relative; overflow: hidden; height: 1.2em; line-height: 1.2em; vertical-align: bottom; white-space: pre; }
.sen-gia-tien-roll { display: block; animation: sen-gia-tien-roll .75s cubic-bezier(.18, .85, .25, 1.06) var(--sen-gia-tien-d) both; }
.sen-gia-tien-pop { display: block; animation: sen-gia-tien-pop .45s cubic-bezier(.2, .8, .3, 1) var(--sen-gia-tien-d) both; }
.sen-gia-tien-grow { animation: sen-gia-tien-grow .5s ease-out var(--sen-gia-tien-d) both; }
.sen-gia-tien-gone { animation: sen-gia-tien-gone .38s ease-in both; }
@keyframes sen-gia-tien-roll { from { transform: translateY(var(--sen-gia-tien-from)); } }
@keyframes sen-gia-tien-pop { from { transform: translateY(80%); opacity: 0; } }
@keyframes sen-gia-tien-grow { from { max-width: 0; } to { max-width: 1.3em; } }
@keyframes sen-gia-tien-gone { from { max-width: 1.3em; } to { max-width: 0; opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .sen-gia-tien-roll, .sen-gia-tien-pop, .sen-gia-tien-grow { animation: none; }
  .sen-gia-tien-gone { display: none; }
}
`
const isDigit = (c: string | undefined) => c !== undefined && c >= "0" && c <= "9"
const DIGITS = "0123456789".split("")

export type PriceToggleProps = {
  /** The price in đồng. */
  value: number
  /** Hold one form. Leave it out and the price alternates between the two. */
  mode?: "short" | "full"
  /** Milliseconds each form stays before switching. */
  interval?: number
  /** The currency sign after the full figure: "₫", "đ" or "VNĐ". */
  symbol?: string
  /** Colour of the units and the currency sign. Defaults to the text colour, a little faded. */
  unitColor?: string
  className?: string
  style?: CSSProperties
}

export function PriceToggle({ value, mode, interval = 2600, symbol = "₫", unitColor, className, style }: PriceToggleProps) {
  const box = useRef<HTMLSpanElement>(null)
  const [own, setOwn] = useState<"short" | "full">("short")
  useEffect(() => {
    if (mode) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setOwn("full"); return }
    const el = box.current
    if (interval <= 0 || !el) return
    return every(el, interval, () => setOwn((m) => (m === "short" ? "full" : "short")))
  }, [mode, interval])
  const text = formatGia(value, mode ?? own, symbol)
  // What was shown before, so each slot knows what it is rolling from. It starts empty, so the price rolls in once on arrival.
  const [view, setView] = useState({ text, prev: "" })
  if (view.text !== text) setView({ text, prev: view.text })
  const prev = graphemes(view.prev)
  const unit: CSSProperties = unitColor ? { color: unitColor } : { opacity: 0.68 }

  const slots = graphemes(text).map((ch, i) => {
    const old = i < prev.length ? prev[i] : undefined
    const d = { "--sen-gia-tien-d": `${i * 45}ms` } as CSSProperties
    const look = isDigit(ch) || ch === "." || ch === "-" ? undefined : unit
    if (old === ch) return <span key={`${i}${ch}${ch}`} className="sen-gia-tien-slot" style={look}>{ch}</span>
    const cls = `sen-gia-tien-slot${old === undefined ? " sen-gia-tien-grow" : ""}`
    if (!isDigit(ch)) return <span key={`${i}${ch}${old ?? ""}`} className={cls} style={{ ...d, ...look }}><span className="sen-gia-tien-pop" style={d}>{ch}</span></span>
    // A digit is a strip of 0 to 9 in a window one line high. It rolls from the digit that was there, or from zero.
    const n = Number(ch), from = isDigit(old) ? Number(old) : n === 0 ? 9 : 0
    return (
      <span key={`${i}${ch}${old ?? ""}`} className={cls} style={d}>
        <span className="sen-gia-tien-roll" style={{ ...d, transform: `translateY(${-n * 10}%)`, "--sen-gia-tien-from": `${-from * 10}%` } as CSSProperties}>
          {DIGITS.map((x) => <span key={x} style={{ display: "block" }}>{x}</span>)}
        </span>
      </span>
    )
  })
  // Slots the shorter form no longer needs fold away instead of vanishing.
  for (let i = text.length; i < prev.length; i++) slots.push(<span key={`g${i}${prev[i]}${text}`} className="sen-gia-tien-slot sen-gia-tien-gone">{prev[i]}</span>)

  return (
    <span ref={box} className={className} style={{ position: "relative", display: "inline-flex", alignItems: "flex-end", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", ...style }}>
      <style href="sen-gia-tien" precedence="default">{css}</style>
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{formatGia(value, "full", "đồng")}</span>
      <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "flex-end" }}>{slots}</span>
    </span>
  )
}
