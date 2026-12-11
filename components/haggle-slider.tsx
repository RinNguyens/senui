// HaggleSlider: a haggling slider. Drag the price down from the asking price and the seller's face goes from a smile to a frown; let go and the deal is struck, never below the lowest price she will take.
// From SenUI (https://senui.app/components/haggle-slider/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

/** 85000 → "85.000 đ". */
export const formatDong = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} đ`

const p = "sen-tra-gia"
const css = `
.${p}-in { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: grab; touch-action: pan-y; }
.${p}-in:active { cursor: grabbing; }
.${p}-in:focus-visible + .${p}-knob { outline: 2px solid currentColor; outline-offset: 3px; }
.${p}-knob, .${p}-fill { transition: left .35s cubic-bezier(.3, 1.4, .5, 1), width .35s cubic-bezier(.3, 1.4, .5, 1); }
[data-drag] .${p}-knob, [data-drag] .${p}-fill { transition: none; }
.${p}-face path, .${p}-face g { transition: all .15s; }
.${p}-deal { animation: ${p}-deal .4s cubic-bezier(.2, .9, .3, 1.3) both; }
@keyframes ${p}-deal { from { opacity: 0; transform: scale(1.8) rotate(-18deg); } }
@media (prefers-reduced-motion: reduce) { .${p}-knob, .${p}-fill, .${p}-face * { transition: none; } .${p}-deal { animation: none; } }
`
const SAYS = ["Trả vậy sao bán được!", "Lỗ vốn rồi em ơi…", "Thôi, bớt chút lấy lộc.", "Mua đi, hàng đẹp lắm!"]

export type HaggleSliderProps = {
  /** The price the seller asks for. The slider starts here. */
  asking?: number
  /** The lowest offer the slider allows. Defaults to 30% of the asking price. */
  min?: number
  /** The lowest price the seller takes: let go below it and the price comes back up to it. Defaults to 60% of asking. */
  floor?: number
  /** How much one step of the slider is. */
  step?: number
  /** The current offer, if you keep it yourself. */
  value?: number
  /** Called while the price is dragged. */
  onChange?: (price: number) => void
  /** Called with the agreed price when the slider is let go. */
  onDeal?: (price: number) => void
  /** What the seller says, from the worst offer to the full price. */
  says?: string[]
  /** The word on the stamp when the deal is struck. */
  dealLabel?: string
  /** Colour of the slider and the stamp. */
  accent?: string
  /** Label of the slider for screen readers. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function HaggleSlider({ asking = 150000, min, floor, step = 1000, value, onChange, onDeal, says = SAYS, dealLabel = "Chốt", accent = "#d9482b", ariaLabel = "Trả giá", className, style }: HaggleSliderProps) {
  const lo = min ?? Math.round((asking * 0.3) / step) * step
  const least = floor ?? Math.round((asking * 0.6) / step) * step
  const [own, setOwn] = useState(asking)
  const [drag, setDrag] = useState(false)
  const [deal, setDeal] = useState<number | null>(null)
  const price = Math.max(lo, Math.min(asking, value ?? own))
  // 0 at the cheekiest offer, 1 at the full price: it drives the mouth, the brows and what she says.
  const mood = asking > lo ? (price - lo) / (asking - lo) : 1
  const move = (v: number) => { setDrag(true); setDeal(null); setOwn(v); onChange?.(v) }
  const settle = () => {
    if (!drag) return
    const v = Math.max(price, least)
    setDrag(false); setDeal(v); setOwn(v)
    if (v !== price) onChange?.(v)
    onDeal?.(v)
  }
  const brow = (0.5 - mood) * 44
  const left = `calc(11px + (100% - 22px) * ${mood.toFixed(4)})`
  return (
    <div className={className} data-drag={drag || undefined} style={{ width: "100%", maxWidth: 320, fontFamily: "system-ui, sans-serif", ...style }}>
      <style href={p} precedence="default">{css}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {/* The seller under her conical hat. Only the brows, the mouth and the blush move. */}
        <svg className={`${p}-face`} aria-hidden="true" width="64" height="64" viewBox="0 0 64 64" style={{ flex: "none" }}>
          <path d="M14 36q-3 12 4 20h28q7-8 4-20z" fill="#2a1d18" />
          <circle cx="32" cy="42" r="16" fill="#f3cda4" />
          <g fill="#e8785f" opacity={Math.max(0, mood - 0.45) * 1.4}><circle cx="22" cy="47" r="3.6" /><circle cx="42" cy="47" r="3.6" /></g>
          <circle cx="25.5" cy="42" r="1.9" fill="#2a1d18" /><circle cx="38.5" cy="42" r="1.9" fill="#2a1d18" />
          <g stroke="#2a1d18" strokeWidth="1.8" strokeLinecap="round" fill="none">
            <g style={{ transformOrigin: "25px 37px", transform: `rotate(${brow}deg)` }}><path d="M21.5 37h7" /></g>
            <g style={{ transformOrigin: "39px 37px", transform: `rotate(${-brow}deg)` }}><path d="M35.5 37h7" /></g>
            <path d={`M25 50.5Q32 ${(50.5 + (mood - 0.5) * 15).toFixed(1)} 39 50.5`} />
          </g>
          <path d="M32 3L62 31Q32 39 2 31z" fill="#ead9a4" stroke="#b9a468" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M32 3L20 34M32 3L44 34M32 3v32.5" stroke="#b9a468" strokeWidth=".8" opacity=".7" />
        </svg>
        <div aria-live="polite" style={{ position: "relative", padding: "7px 11px", borderRadius: 12, background: "color-mix(in srgb, currentColor 9%, transparent)", fontSize: 14, lineHeight: 1.3 }}>
          <span aria-hidden="true" style={{ position: "absolute", left: -5, top: "50%", width: 10, height: 10, marginTop: -5, transform: "rotate(45deg)", background: "inherit", borderRadius: 2, clipPath: "polygon(0 0, 0 100%, 100% 100%)" }} />
          {says[Math.min(says.length - 1, Math.floor(mood * says.length))]}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, margin: "8px 0 4px", minHeight: 34 }}>
        <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-.02em", fontVariantNumeric: "tabular-nums" }}>{formatDong(price)}</span>
        {price < asking && <s style={{ fontSize: 13, opacity: 0.55 }}>{formatDong(asking)}</s>}
        {deal !== null && <span key={deal} className={`${p}-deal`} style={{ marginLeft: "auto", padding: "1px 8px", border: `2px solid ${accent}`, borderRadius: 5, color: accent, fontSize: 14, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase", transform: "rotate(-6deg)" }}>{dealLabel}</span>}
      </div>
      <div style={{ position: "relative", height: 26 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 10, height: 6, borderRadius: 3, background: "color-mix(in srgb, currentColor 16%, transparent)" }} />
        <div className={`${p}-fill`} style={{ position: "absolute", left: 0, top: 10, height: 6, borderRadius: 3, width: left, background: accent }} />
        <input className={`${p}-in`} type="range" aria-label={ariaLabel} aria-valuetext={formatDong(price)} min={lo} max={asking} step={step} value={price}
          onChange={(e) => move(+e.target.value)} onPointerUp={settle} onPointerCancel={settle} onKeyUp={settle} onBlur={settle} />
        <div className={`${p}-knob`} style={{ position: "absolute", top: 2, left, width: 22, height: 22, marginLeft: -11, borderRadius: "50%", background: accent, boxShadow: "0 0 0 3px #fff inset, 0 1px 4px rgb(0 0 0 / .35)", pointerEvents: "none" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, opacity: 0.55, fontVariantNumeric: "tabular-nums" }}><span>{formatDong(lo)}</span><span>{formatDong(asking)}</span></div>
    </div>
  )
}
