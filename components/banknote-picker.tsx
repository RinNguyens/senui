// BanknotePicker: a denomination picker. One chip per banknote value, in the colour people know that note by; tap chips and they stack up into an amount.
// From SenUI (https://senui.app/components/banknote-picker/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

/** 85000 → "85.000 đ". */
export const formatDong = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} đ`
/** The colour each note is known by: 10k yellow-brown, 20k blue, 50k pink, 100k green, 200k red-brown, 500k teal. */
export const NOTE_COLORS: Record<number, string> = { 1000: "#8f8a5c", 2000: "#8a7566", 5000: "#3d5a94", 10000: "#b98d2f", 20000: "#3a74b8", 50000: "#c2507f", 100000: "#4a9450", 200000: "#b5553a", 500000: "#2b8c9c" }
export type NoteCounts = Record<number, number>
/** What a pile of notes is worth. */
export const noteTotal = (counts: NoteCounts) => Object.entries(counts).reduce((sum, [value, n]) => sum + +value * n, 0)

const p = "sen-menh-gia"
const css = `
.${p}-chip { position: relative; display: grid; place-items: center; padding: 0; border: 0; border-radius: 6px; color: #fff; font: inherit; font-weight: 800; letter-spacing: -.01em; text-shadow: 0 1px 1px rgb(0 0 0 / .3); cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .12s, box-shadow .15s; }
.${p}-chip::after { content: ""; position: absolute; inset: 3px; border: 1px solid rgb(255 255 255 / .4); border-radius: 4px; pointer-events: none; }
.${p}-chip:active { transform: translate(1px, 1px) scale(.97); }
.${p}-less { width: 22px; height: 22px; padding: 0; border: 1.5px solid color-mix(in srgb, currentColor 30%, transparent); border-radius: 50%; background: none; color: inherit; font: inherit; line-height: 1; cursor: pointer; }
.${p}-clear { margin-left: auto; padding: 3px 10px; border: 1.5px solid color-mix(in srgb, currentColor 30%, transparent); border-radius: 999px; background: none; color: inherit; font: inherit; font-size: 12px; cursor: pointer; }
.${p}-bump { display: inline-block; animation: ${p}-bump .25s cubic-bezier(.3, 1.6, .5, 1); }
@keyframes ${p}-bump { from { transform: translateY(-.25em) scale(1.08); } }
@media (prefers-reduced-motion: reduce) { .${p}-chip { transition: none; } .${p}-bump { animation: none; } }
`

export type BanknotePickerProps = {
  /** Which notes to offer, by value. */
  notes?: number[]
  /** How many of each note are picked, if you keep it yourself: `{ 50000: 2 }`. */
  value?: NoteCounts
  /** Where an uncontrolled picker starts. */
  defaultValue?: NoteCounts
  /** Called with the total and the count of each note after every change. */
  onChange?: (total: number, counts: NoteCounts) => void
  /** Width of one chip in px. */
  size?: number
  /** Write "50k" on the chips instead of "50.000". */
  short?: boolean
  /** The word in front of the total. */
  label?: string
  /** The text of the button that empties the pile. */
  clearLabel?: string
  className?: string
  style?: CSSProperties
}

const NOTES = [10000, 20000, 50000, 100000, 200000, 500000]
const NONE: NoteCounts = {}

export function BanknotePicker({ notes = NOTES, value, defaultValue = NONE, onChange, size = 76, short = false, label = "Tổng", clearLabel = "Xoá", className, style }: BanknotePickerProps) {
  const [own, setOwn] = useState(defaultValue)
  const counts = value ?? own
  const total = noteTotal(counts)
  const set = (next: NoteCounts) => { setOwn(next); onChange?.(noteTotal(next), next) }
  const of = (note: number) => (note in counts ? counts[note] : 0)
  const name = (note: number) => (short ? `${note / 1000}k` : formatDong(note).slice(0, -2))
  return (
    <div className={className} style={{ fontFamily: "system-ui, sans-serif", ...style }}>
      <style href={p} precedence="default">{css}</style>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 13, opacity: 0.6 }}>{label}</span>
        <output aria-live="polite" style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-.02em", fontVariantNumeric: "tabular-nums" }}><span key={total} className={`${p}-bump`}>{formatDong(total)}</span></output>
        {total > 0 && <button type="button" className={`${p}-clear`} onClick={() => set({})}>{clearLabel}</button>}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: `10px ${Math.max(8, size * 0.12)}px` }}>
        {notes.map((note) => {
          const n = of(note), c = note in NOTE_COLORS ? NOTE_COLORS[note] : "#777"
          const edge = `color-mix(in srgb, ${c} 62%, #000)`
          return (
            <div key={note} style={{ display: "grid", justifyItems: "center", gap: 4, width: size }}>
              {/* Each extra note shows as one more edge under the chip, up to three. */}
              <button type="button" className={`${p}-chip`} onClick={() => set({ ...counts, [note]: n + 1 })} aria-label={`Thêm một tờ ${formatDong(note)}`}
                style={{ width: size, height: size * 0.5, fontSize: Math.max(11, size * 0.21), background: `linear-gradient(135deg, color-mix(in srgb, ${c} 78%, #fff), ${c} 45%, color-mix(in srgb, ${c} 82%, #000))`, boxShadow: Array.from({ length: Math.min(3, Math.max(0, n - 1)) }, (_, i) => `${(i + 1) * 2}px ${(i + 1) * 2}px 0 ${i % 2 ? c : edge}`).join(", ") || "none" }}>
                {name(note)}
              </button>
              <span style={{ display: "flex", alignItems: "center", gap: 6, height: 22, fontSize: 12, fontVariantNumeric: "tabular-nums", visibility: n > 0 ? "visible" : "hidden" }}>
                <button type="button" className={`${p}-less`} disabled={n === 0} onClick={() => set({ ...counts, [note]: n - 1 })} aria-label={`Bớt một tờ ${formatDong(note)}`}>−</button>
                <span key={n} className={`${p}-bump`}>×{n}</span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
