// TierBar: a tiered price bar, like the electricity tariff (giá điện bậc thang). Usage fills one tier after another, each in its own colour, and the cost of every tier and the total are worked out underneath.
// From SenUI (https://senui.app/components/tier-bar/), first published in vnlogos Studio. MIT.
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react"

export type Tier = {
  /** Where this tier ends. `null` for the last, open-ended one. */
  upTo: number | null
  /** Price per unit inside this tier. */
  price: number
  /** Colour of this tier. Leave it out for green through to red. */
  color?: string
}

/** Six tiers in the shape of the household electricity tariff, with invented prices in đồng per kWh. */
export const GIA_DIEN: Tier[] = [
  { upTo: 50, price: 1800 },
  { upTo: 100, price: 1860 },
  { upTo: 200, price: 2160 },
  { upTo: 300, price: 2720 },
  { upTo: 400, price: 3040 },
  { upTo: null, price: 3150 },
]

export type TierPart = { from: number; to: number | null; used: number; price: number; cost: number }

/** How much of `value` falls in each tier, what each part costs, and the total. */
export function splitTiers(tiers: Tier[], value: number): { parts: TierPart[]; total: number } {
  let from = 0, total = 0
  const parts = tiers.map((t) => {
    const used = Math.max(0, Math.min(t.upTo === null ? Infinity : t.upTo - from, value - from))
    const part = { from, to: t.upTo, used, price: t.price, cost: used * t.price }
    total += part.cost
    from = t.upTo ?? from
    return part
  })
  return { parts, total }
}

const PALETTE = ["#45a85a", "#97c23d", "#efc12f", "#f2952b", "#e4602c", "#c4302a"]
const group = (n: number, sep: string) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep)
const WORDS = { vi: { tier: "Bậc", total: "Tổng tiền", sep: "." }, en: { tier: "Tier", total: "Total", sep: "," } }
const STEP = 0.32

export type TierBarProps = {
  /** How much was used, in units. */
  value: number
  /** The tiers, cheapest first. */
  tiers?: Tier[]
  /** Name of the unit. */
  unit?: string
  /** Written after every amount of money. */
  currency?: string
  locale?: "vi" | "en"
  /** Height of the bar in px. */
  height?: number
  /** Show the cost of each tier under the bar. */
  breakdown?: boolean
  className?: string
  style?: CSSProperties
}

export function TierBar({ value, tiers = GIA_DIEN, unit = "kWh", currency = "đ", locale = "vi", height = 14, breakdown = true, className, style }: TierBarProps) {
  const w = WORDS[locale]
  const { parts, total } = splitTiers(tiers, value)
  // The open last tier has no end, so it is drawn as long as the tier before it.
  const room = parts.map((p, i) => (p.to === null ? (i > 0 ? (parts[i - 1].to ?? 100) - parts[i - 1].from : 100) : p.to - p.from))
  const fill = (v: number) => parts.map((p, i) => Math.min(1, Math.max(0, v - p.from) / (room[i] || 1)))

  // Remember the value before the last change, so the tiers fill (or empty) one after another in order.
  const [now, setNow] = useState(value)
  const [before, setBefore] = useState(value)
  if (value !== now) { setBefore(now); setNow(value) }
  const a = fill(before), b = fill(value), rising = value >= before
  const moving = parts.map((_, i) => i).filter((i) => a[i] !== b[i])
  if (!rising) moving.reverse()

  // The total counts up or down to its new figure instead of jumping. It runs before paint, so the new figure never flashes first.
  const out = useRef<HTMLSpanElement>(null)
  const shown = useRef(total)
  useLayoutEffect(() => {
    const el = out.current
    if (!el) return
    const from = shown.current
    const write = (n: number) => { shown.current = n; el.textContent = `${group(n, w.sep)} ${currency}` }
    if (from === total || matchMedia("(prefers-reduced-motion: reduce)").matches) return write(total)
    write(from)
    const t0 = performance.now(), span = 300 + moving.length * STEP * 1000
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / span)
      write(from + (total - from) * (1 - (1 - k) ** 3))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [total, currency, w.sep, moving.length])

  const colour = (i: number) => tiers[i].color ?? PALETTE[Math.min(i, PALETTE.length - 1)]
  const small: CSSProperties = { fontSize: ".72em", opacity: 0.6, fontVariantNumeric: "tabular-nums" }
  return (
    <div className={className} style={{ minWidth: 0, fontVariantNumeric: "tabular-nums", ...style }}>
      <style href="sen-bac-thang" precedence="default">{`@media (prefers-reduced-motion: reduce) { .sen-bac-thang-fill { transition: none !important; } }`}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, marginBottom: ".6em" }}>
        <div>
          <div style={{ ...small, textTransform: "uppercase", letterSpacing: ".1em" }}>{w.total}</div>
          <div style={{ fontSize: "1.8em", fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.1 }}><span ref={out}>{group(total, w.sep)} {currency}</span></div>
        </div>
        <div style={{ fontSize: "1.05em", fontWeight: 600, opacity: 0.8, whiteSpace: "nowrap" }}>{group(value, w.sep)} {unit}</div>
      </div>
      <div role="img" aria-label={`${group(value, w.sep)} ${unit}: ${group(total, w.sep)} ${currency}`} style={{ display: "flex", gap: 3, height }}>
        {parts.map((_, i) => {
          const order = moving.indexOf(i)
          return (
            <div key={i} style={{ position: "relative", flex: 1, overflow: "hidden", borderRadius: i === 0 ? `${height / 2}px 3px 3px ${height / 2}px` : i === parts.length - 1 ? `3px ${height / 2}px ${height / 2}px 3px` : 3, background: `color-mix(in srgb, ${colour(i)} 18%, transparent)` }}>
              <div className="sen-bac-thang-fill" style={{ position: "absolute", inset: 0, right: "auto", width: `${b[i] * 100}%`, background: colour(i), transition: `width ${STEP}s linear ${order < 0 ? 0 : order * STEP}s` }} />
            </div>
          )
        })}
      </div>
      <div aria-hidden="true" style={{ display: "flex", gap: 3, marginTop: 4 }}>
        {parts.map((p, i) => <span key={i} style={{ flex: 1, ...small, fontSize: ".66em" }}>{p.from}</span>)}
      </div>
      {breakdown && (
        <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", columnGap: ".7em", rowGap: ".45em", marginTop: ".9em" }}>
          {parts.map((p, i) => (
            <div key={i} style={{ display: "contents" }}>
              <span style={{ width: ".7em", height: ".7em", borderRadius: 2, background: colour(i), opacity: p.used ? 1 : 0.35 }} />
              <span style={{ opacity: p.used ? 1 : 0.45, transition: "opacity .3s" }}>
                <span style={{ fontWeight: 600 }}>{w.tier} {i + 1}</span>{" "}
                <span style={small}>{p.to === null ? `${p.from}+` : `${p.from}–${p.to}`} {unit}</span>
              </span>
              <span style={{ textAlign: "right", opacity: p.used ? 1 : 0.45, transition: "opacity .3s" }}>
                <span style={{ ...small, marginRight: ".6em" }}>{group(p.used, w.sep)} × {group(p.price, w.sep)}</span>
                <span style={{ fontWeight: 700 }}>{group(p.cost, w.sep)}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
