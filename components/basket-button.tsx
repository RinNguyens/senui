// BasketButton: an add-to-basket button drawn as the red plastic market basket. Press it and an item drops in with a bounce, the basket gives under the weight and the count ticks up.
// From SenUI (https://senui.app/components/basket-button/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

const p = "sen-gio-di-cho"
const css = `
.${p}-btn { display: inline-flex; align-items: center; gap: .6em; padding: .45em 1em .45em .6em; border: 1.5px solid color-mix(in srgb, currentColor 22%, transparent); border-radius: 12px; background: color-mix(in srgb, currentColor 5%, transparent); color: inherit; font: inherit; font-weight: 600; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .12s; }
.${p}-btn:active { transform: scale(.97); }
.${p}-btn svg { display: block; overflow: visible; flex: none; }
.${p}-body { transform-box: fill-box; transform-origin: 50% 100%; }
.${p}-item { opacity: 0; }
.${p}-peek { transition: opacity .15s .4s; }
[data-go] .${p}-item { animation: ${p}-item .62s cubic-bezier(.5, 0, .9, .6); }
[data-go] .${p}-body { animation: ${p}-body .62s ease-out; }
[data-go] .${p}-n { animation: ${p}-n .32s cubic-bezier(.3, 1.6, .5, 1) .38s backwards; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes ${p}-item { 0% { opacity: 0; transform: translateY(-34px); } 12% { opacity: 1; } 62% { opacity: 1; transform: translateY(0); } 78% { transform: translateY(-4px); } 100% { opacity: 1; transform: translateY(12px); } }
@keyframes ${p}-body { 0%, 58% { transform: none; } 68% { transform: scale(1.05, .9); } 84% { transform: scale(.98, 1.04); } 100% { transform: none; } }
@keyframes ${p}-n { from { transform: scale(.3); } }
@media (prefers-reduced-motion: reduce) { .${p}-btn, .${p}-btn * { animation: none !important; transition: none !important; } }
`
// What shows over the rim once there is something in the basket: greens, an orange, a lemon.
const PEEK = [{ x: 24, y: 15, r: 7, c: "#5faa45" }, { x: 14.5, y: 17, r: 5.5, c: "#f29a2e" }, { x: 33.5, y: 17, r: 5.5, c: "#ecd04a" }]

export type BasketButtonProps = {
  /** The text on the button. */
  label?: string
  /** How many items are in the basket, if you keep the number yourself. */
  count?: number
  /** Where an uncontrolled count starts. */
  defaultCount?: number
  /** Called with the new count after each press. */
  onAdd?: (count: number) => void
  /** Colour of the basket. */
  color?: string
  /** Width of the basket in px. */
  size?: number
  className?: string
  style?: CSSProperties
}

export function BasketButton({ label = "Thêm vào giỏ", count, defaultCount = 0, onAdd, color = "#d8261c", size = 40, className, style }: BasketButtonProps) {
  const [own, setOwn] = useState(defaultCount)
  // The moving parts get a new key on every press, which restarts them even in the middle of the last drop.
  const [go, setGo] = useState(0)
  const n = count ?? own
  const add = () => { setGo(go + 1); setOwn(n + 1); onAdd?.(n + 1) }
  const dark = `color-mix(in srgb, ${color} 70%, #000)`
  return (
    <button type="button" className={`${p}-btn${className ? ` ${className}` : ""}`} style={style} onClick={add} aria-label={`${label} (${n})`}>
      <style href={p} precedence="default">{css}</style>
      <svg data-go={go > 0 || undefined} aria-hidden="true" width={size} height={size} viewBox="0 0 48 48">
        <path d="M13 21Q24-3 35 21" fill="none" stroke={dark} strokeWidth="3" strokeLinecap="round" />
        {PEEK.map((f, i) => <circle key={i} className={`${p}-peek`} cx={f.x} cy={f.y} r={f.r} fill={f.c} opacity={n > i ? 1 : 0} />)}
        {/* The thing being dropped ends up behind the front of the basket. */}
        <g key={`i${go}`} className={`${p}-item`}><circle cx="24" cy="14" r="6" fill={PEEK[n % 3].c} /><circle cx="22" cy="12" r="1.6" fill="#fff" fillOpacity=".5" /></g>
        <g key={`b${go}`} className={`${p}-body`}>
          <path d="M6 21h36l-3.4 20.5a3 3 0 0 1-3 2.5H12.4a3 3 0 0 1-3-2.5z" fill={color} />
          {/* The rows of slots moulded into the plastic. */}
          {[0, 1, 2].map((row) => [0, 1, 2, 3, 4, 5].map((col) => (
            <rect key={`${row}-${col}`} x={10.6 + row * 0.8 + col * (4.85 - row * 0.27)} y={27 + row * 5.2} width={2.6} height={3.4} rx={0.8} fill="#000" fillOpacity=".3" />
          )))}
          <rect x="4" y="18.5" width="40" height="5.5" rx="2.75" fill={`color-mix(in srgb, ${color} 82%, #fff)`} />
          <path d="M11 20Q24 1 37 20" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </g>
        {n > 0 && (
          <g key={`n${go}`} className={`${p}-n`}>
            <circle cx="40" cy="9" r="8" fill="currentColor" />
            <text x="40" y="12.4" textAnchor="middle" fontSize={n > 99 ? 7 : 9.5} fontWeight="700" fill={color} style={{ fontVariantNumeric: "tabular-nums" }}>{n > 99 ? "99+" : n}</text>
          </g>
        )}
      </svg>
      {label}
    </button>
  )
}
