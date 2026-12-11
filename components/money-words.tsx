// MoneyWords: an amount that counts up and reads itself out in Vietnamese words, the way a bank transfer or an invoice writes it ("Một triệu hai trăm năm mươi nghìn đồng").
// From SenUI (https://senui.app/components/money-words/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

const DIGIT = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"]

export type Dialect = "bac" | "nam"

/** A whole number in Vietnamese words. North says "nghìn" and "linh", South says "ngàn" and "lẻ". */
export function readNumber(value: number, dialect: Dialect = "bac"): string {
  let n = Math.floor(Math.abs(value))
  if (!Number.isFinite(n)) return ""
  if (n === 0) return DIGIT[0]
  const thousand = dialect === "nam" ? "ngàn" : "nghìn"
  const odd = dialect === "nam" ? "lẻ" : "linh"
  const UNIT = ["", thousand, "triệu", "tỷ", `${thousand} tỷ`, "triệu tỷ"]
  const groups: number[] = []
  for (; n > 0; n = Math.floor(n / 1000)) groups.push(n % 1000)
  const words: string[] = []
  for (let g = groups.length - 1; g >= 0; g--) {
    const v = groups[g]
    if (!v) continue
    const h = Math.floor(v / 100), t = Math.floor(v / 10) % 10, u = v % 10
    // "không trăm" is only said when a bigger group came before.
    const led = g < groups.length - 1
    if (h || led) words.push(DIGIT[h], "trăm")
    if (t === 0) { if (u) words.push(...(h || led ? [odd] : []), DIGIT[u]) }
    else if (t === 1) words.push("mười", ...(u === 5 ? ["lăm"] : u ? [DIGIT[u]] : []))
    else words.push(DIGIT[t], "mươi", ...(u === 1 ? ["mốt"] : u === 4 ? ["tư"] : u === 5 ? ["lăm"] : u ? [DIGIT[u]] : []))
    if (UNIT[g]) words.push(UNIT[g])
  }
  return (value < 0 ? "âm " : "") + words.join(" ")
}

// While it counts, the words follow a rounder number, so the line reads instead of flickering.
const round = (n: number) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1); return Math.round(n / p) * p }

export type MoneyWordsProps = {
  value: number
  /** Milliseconds the count takes. */
  duration?: number
  /** Said after the number: "đồng". */
  unit?: string
  /** Shown after the digits: "₫". */
  symbol?: string
  dialect?: Dialect
  className?: string
  style?: CSSProperties
  /** Style of the line of words. */
  wordsStyle?: CSSProperties
}

export function MoneyWords({ value, duration = 1200, unit = "đồng", symbol = "₫", dialect = "bac", className, style, wordsStyle }: MoneyWordsProps) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = from.current
    if (start === value || matchMedia("(prefers-reduced-motion: reduce)").matches) { from.current = value; setShown(value); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const v = Math.round(start + (value - start) * (1 - (1 - p) ** 4))
      from.current = v
      setShown(v)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])

  const said = readNumber(shown === value ? value : round(shown), dialect)
  const final = `${readNumber(value, dialect)} ${unit}`.trim()
  return (
    <span className={className} style={{ display: "inline-grid", gap: ".35em", ...style }}>
      <span aria-hidden="true" style={{ fontVariantNumeric: "tabular-nums", fontWeight: 650, letterSpacing: "-.02em", lineHeight: 1 }}>
        {shown.toLocaleString("vi-VN")}{symbol && <span style={{ marginLeft: ".18em", opacity: 0.55, fontWeight: 500 }}>{symbol}</span>}
      </span>
      <span aria-label={`${value.toLocaleString("vi-VN")} ${unit}: ${final}`} style={{ fontSize: "max(13px, .3em)", lineHeight: 1.45, opacity: 0.72, minHeight: "2.9em", ...wordsStyle }}>
        {said.charAt(0).toUpperCase() + said.slice(1)} {unit}
      </span>
    </span>
  )
}
