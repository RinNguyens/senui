// Number Flow: a number that rolls each digit to its new value like an odometer, written the way any locale writes it.
// From SenUI (https://senui.app/components/number-flow/). MIT.
import { useEffect, useMemo, useState, type CSSProperties } from "react"

let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return Array.from(s)
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}
const mod10 = (n: number) => ((n % 10) + 10) % 10

/** One cell of the number: a digit, keyed by its place so 9 → 10 keeps the 0 under the 9, or any other mark. */
type Cell = { k: string; d?: number; s?: string; out?: boolean; fresh?: boolean }

function cellsOf(nf: Intl.NumberFormat, digits: string[], value: number): Cell[] {
  const parts = nf.formatToParts(value)
  let place = parts.reduce((n, p) => n + (p.type === "integer" ? graphemes(p.value).length : 0), 0), frac = 0
  const seen: Record<string, number> = {}, out: Cell[] = []
  for (const p of parts) {
    if (p.type === "integer" || p.type === "fraction") {
      for (const g of graphemes(p.value)) {
        const d = digits.indexOf(g)
        out.push(d < 0 ? { k: `x${out.length}${g}`, s: g } : p.type === "integer" ? { k: `i${--place}`, d } : { k: `f${frac++}`, d })
      }
    } else if (p.type === "group") out.push({ k: `g${place}`, s: p.value })
    else {
      // Keyed with its text, so K → M or ₫ → € leaves and arrives instead of swapping in place.
      seen[p.type] = (seen[p.type] ?? -1) + 1
      out.push({ k: `${p.type}${seen[p.type]}${p.value}`, s: p.value })
    }
  }
  return out
}

/** The new cells, with the ones that are leaving kept where they were until they have shrunk away. */
function merge(prev: Cell[], next: Cell[]): Cell[] {
  const live = new Set(prev.filter((c) => !c.out).map((c) => c.k))
  const res: Cell[] = next.map((c) => ({ ...c, fresh: !live.has(c.k) }))
  let at = -1
  for (const c of prev) {
    const i = res.findIndex((r) => r.k === c.k)
    if (i >= 0) at = i
    else res.splice(++at, 0, { ...c, out: true, fresh: false })
  }
  return res
}

/** A wheel of digits. `p` counts every step it ever turned, so it always rolls the short way and a
 *  new value mid-roll carries on from wherever the wheel is. */
function Wheel({ d, g, still }: { d: number; g: string[]; still: boolean }) {
  const [s, set] = useState({ p: d, lo: d, hi: d })
  const now = mod10(s.p)
  if (now !== d) {
    let step = d - now
    if (step > 5) step -= 10
    else if (step < -5) step += 10
    const p = s.p + step
    set(still ? { p, lo: p, hi: p } : { p, lo: Math.min(s.lo, p), hi: Math.max(s.hi, p) })
  }
  const strip = []
  for (let n = s.lo; n <= s.hi; n++) strip.push(<span key={n} style={{ top: `${n * 100}%` }}>{g[mod10(n)]}</span>)
  return (
    <span className="sen-nf-wheel">
      <span className="sen-nf-ghost">{g[d]}</span>
      <span className="sen-nf-strip" style={{ transform: `translateY(${-s.p * 100}%)` }}
        onTransitionEnd={(e) => { if (e.target === e.currentTarget) set((x) => (x.lo === x.p && x.hi === x.p ? x : { ...x, lo: x.p, hi: x.p })) }}>
        {strip}
      </span>
    </span>
  )
}

const css = `
.sen-nf { display: inline-flex; position: relative; white-space: pre; font-variant-numeric: tabular-nums; --sen-nf-e: cubic-bezier(.3, 1.2, .5, 1); }
.sen-nf-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.sen-nf-row { display: inline-flex; }
.sen-nf-cell { display: inline-grid; grid-template-columns: 1fr; transition: grid-template-columns var(--sen-nf-t) var(--sen-nf-e), opacity var(--sen-nf-t); }
.sen-nf-cell > * { min-width: 0; overflow-x: clip; }
.sen-nf-cell.sen-nf-out { grid-template-columns: 0fr; opacity: 0; }
.sen-nf-cell.sen-nf-in { animation: sen-nf-in var(--sen-nf-t) var(--sen-nf-e) both; }
@keyframes sen-nf-in { from { grid-template-columns: 0fr; opacity: 0; } }
.sen-nf-wheel { position: relative; display: inline-block; padding: .2em 0; margin: -.2em 0; overflow: clip;
  -webkit-mask: var(--sen-nf-m); mask: var(--sen-nf-m); --sen-nf-m: linear-gradient(transparent, #000 .2em, #000 calc(100% - .2em), transparent); }
.sen-nf-ghost { visibility: hidden; }
.sen-nf-strip { position: absolute; inset: .2em 0; transition: transform var(--sen-nf-t) var(--sen-nf-e); }
.sen-nf-strip > span { position: absolute; left: 0; right: 0; text-align: center; }
@media (prefers-reduced-motion: reduce) { .sen-nf-cell, .sen-nf-strip { transition: none; animation: none !important; } }
`

export type NumberFlowProps = {
  /** The number to show. Change it and the digits roll to the new value. */
  value: number
  /** Locale(s) to write it in, as for Intl.NumberFormat: "vi-VN", "de-DE", "hi-IN"… Defaults to the reader's. */
  locales?: string | string[]
  /** Intl.NumberFormat options: currency, percent, compact, decimals… */
  format?: Intl.NumberFormatOptions
  /** Milliseconds a roll takes. */
  duration?: number
  /** Multiplies every duration: 2 is twice as fast. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function NumberFlow({ value, locales, format, duration = 900, speed = 1, className, style }: NumberFlowProps) {
  const loc = String(locales ?? ""), opts = JSON.stringify(format ?? {})
  const nf = useMemo(() => new Intl.NumberFormat(locales, format), [loc, opts]) // eslint-disable-line react-hooks/exhaustive-deps
  // The locale's own digits: 0–9, or ٠–٩, or ०–९ when it asks for them.
  const digits = useMemo(() => { const f = new Intl.NumberFormat(`en-u-nu-${nf.resolvedOptions().numberingSystem}`); return Array.from({ length: 10 }, (_, i) => f.format(i)) }, [nf])
  const next = useMemo(() => cellsOf(nf, digits, value), [nf, digits, value])
  const sig = next.map((c) => c.k + (c.d ?? "")).join("|")

  const [still, setStill] = useState(false)
  useEffect(() => setStill(matchMedia("(prefers-reduced-motion: reduce)").matches), [])
  const [st, setSt] = useState(() => ({ sig, cells: next }))
  if (st.sig !== sig) setSt({ sig, cells: still ? next : merge(st.cells, next) })

  const dur = duration / speed
  useEffect(() => {
    if (!st.cells.some((c) => c.out)) return
    const id = setTimeout(() => setSt((s) => ({ ...s, cells: s.cells.filter((c) => !c.out) })), dur + 60)
    return () => clearTimeout(id)
  }, [st, dur])

  return (
    <span className={className ? `sen-nf ${className}` : "sen-nf"} style={{ "--sen-nf-t": `${dur}ms`, ...style } as CSSProperties}>
      <style href="sen-number-flow" precedence="default">{css}</style>
      <span className="sen-nf-sr">{nf.format(value)}</span>
      <span className="sen-nf-row" aria-hidden="true">
        {st.cells.map((c) => (
          <span key={c.k} className={`sen-nf-cell${c.out ? " sen-nf-out" : c.fresh ? " sen-nf-in" : ""}`}>
            {c.d === undefined ? <span>{c.s}</span> : <Wheel d={c.d} g={digits} still={still} />}
          </span>
        ))}
      </span>
    </span>
  )
}
