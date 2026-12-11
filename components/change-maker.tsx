// ChangeMaker: making change. Given the price and what was paid, the change is broken into the fewest notes and coins, and they fan out like a hand of cash. `makeChange` is exported for use on its own.
// From SenUI (https://senui.app/components/change-maker/), first published in vnlogos Studio. MIT.
import type { CSSProperties } from "react"

/** 85000 → "85.000 đ". */
export const formatDong = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} đ`
/** Vietnamese notes, then the two small coins, largest first. */
export const DENOMINATIONS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200]
export type ChangePart = { value: number; count: number }

/** Break an amount into the fewest pieces, largest first. What is smaller than the smallest piece is left out. */
export function makeChange(amount: number, denominations: number[] = DENOMINATIONS): ChangePart[] {
  let rest = Math.max(0, Math.round(amount))
  const parts: ChangePart[] = []
  for (const value of [...denominations].sort((a, b) => b - a)) {
    const count = Math.floor(rest / value)
    if (count > 0) { parts.push({ value, count }); rest -= count * value }
  }
  return parts
}

// The colour each note is known by. Pieces under 1.000 đ are coins.
const COLORS: Record<number, string> = { 200: "#b9bcc2", 500: "#c9ae62", 1000: "#8f8a5c", 2000: "#8a7566", 5000: "#3d5a94", 10000: "#b98d2f", 20000: "#3a74b8", 50000: "#c2507f", 100000: "#4a9450", 200000: "#b5553a", 500000: "#2b8c9c" }
const p = "sen-thoi-tien"
const css = `
.${p}-piece { position: absolute; left: 50%; top: 0; display: flex; align-items: flex-start; box-sizing: border-box; color: #fff; font-weight: 800; text-shadow: 0 1px 1px rgb(0 0 0 / .3); box-shadow: -1px 1px 3px rgb(0 0 0 / .3); transform: rotate(var(--a)); animation: ${p}-fan .6s cubic-bezier(.2, .9, .3, 1.15) var(--d) backwards; }
.${p}-piece::after { content: ""; position: absolute; inset: 3px; border: 1px solid rgb(255 255 255 / .4); border-radius: inherit; }
@keyframes ${p}-fan { from { transform: rotate(0deg) translateY(12%); opacity: .4; } }
@media (prefers-reduced-motion: reduce) { .${p}-piece { animation: none; } }
`

export type ChangeMakerProps = {
  /** What the goods cost. */
  price: number
  /** What the customer handed over. */
  paid: number
  /** The pieces change can be made from. */
  denominations?: number[]
  /** Width of one note in px. */
  size?: number
  /** The words shown for: change due, exact money, not enough. */
  labels?: [change: string, exact: string, short: string]
  className?: string
  style?: CSSProperties
}

const LABELS: [string, string, string] = ["Thối lại", "Vừa đủ", "Còn thiếu"]

export function ChangeMaker({ price, paid, denominations = DENOMINATIONS, size = 92, labels = LABELS, className, style }: ChangeMakerProps) {
  const due = paid - price
  const parts = makeChange(due, denominations)
  // One entry per piece of paper or metal; a hand holds about a dozen before it stops being readable.
  const pieces = parts.flatMap((part) => Array.from({ length: part.count }, () => part.value)).slice(0, 12)
  const step = pieces.length > 1 ? Math.min(13, 96 / (pieces.length - 1)) : 0
  const spread = step * (pieces.length - 1), reach = size * 1.6
  // The fan is as wide as the arc its pieces travel, and as deep as the outer ones drop.
  const half = (spread / 2) * (Math.PI / 180)
  const height = size * 0.46 + (reach + size * 0.23) * (1 - Math.cos(half)) + size * 0.25 * Math.sin(half) + 10
  return (
    <div className={className} style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", ...style }}>
      <style href={p} precedence="default">{css}</style>
      <div style={{ fontSize: 13, opacity: 0.6 }}>{due > 0 ? labels[0] : due === 0 ? labels[1] : labels[2]}</div>
      <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.02em", fontVariantNumeric: "tabular-nums" }}>{formatDong(Math.abs(due))}</div>
      <div style={{ fontSize: 12, opacity: 0.55, fontVariantNumeric: "tabular-nums" }}>{formatDong(paid)} − {formatDong(price)}</div>
      {pieces.length > 0 && (
        <div key={due} aria-hidden="true" style={{ position: "relative", height, marginTop: 12, fontSize: size * 0.155 }}>
          {pieces.map((value, i) => {
            const coin = value < 1000, c = value in COLORS ? COLORS[value] : "#777"
            const w = coin ? size * 0.42 : size, h = coin ? size * 0.42 : size * 0.46
            return (
              <span key={i} className={`${p}-piece`}
                style={{ "--a": `${(i * step - spread / 2).toFixed(1)}deg`, "--d": `${i * 45}ms`, width: w, height: h, marginLeft: -w / 2, padding: coin ? 0 : "5% 0 0 6%", justifyContent: coin ? "center" : undefined, alignItems: coin ? "center" : undefined, borderRadius: coin ? "50%" : size * 0.05, transformOrigin: `50% ${reach + h / 2}px`, background: `linear-gradient(135deg, color-mix(in srgb, ${c} 78%, #fff), ${c} 45%, color-mix(in srgb, ${c} 82%, #000))` } as CSSProperties}>
                {value >= 1000 ? `${value / 1000}k` : value}
              </span>
            )
          })}
        </div>
      )}
      {/* The same breakdown in words, for reading and for screen readers. */}
      {parts.length > 0 && <div style={{ marginTop: 8, fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{parts.map((part) => `${part.count} × ${formatDong(part.value)}`).join(" · ")}</div>}
    </div>
  )
}
