// StoolStepper: a quantity stepper made of plastic stools. Each plus drops a red or blue stool onto the pile with a wobble, each minus lifts one off.
// From SenUI (https://senui.app/components/stool-stepper/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

const css = `
.sen-ghenhua-stool { position: absolute; left: 0; display: block; opacity: 0; transform: translateY(-75%) rotate(-6deg); transition: transform .26s cubic-bezier(.5, 0, .8, .5), opacity .26s; pointer-events: none; }
.sen-ghenhua-stool[data-on] { opacity: 1; transform: none; transition: none; }
.sen-ghenhua-stool[data-drop] { animation: sen-ghenhua-drop .52s cubic-bezier(.3, .7, .3, 1) both; }
@keyframes sen-ghenhua-drop {
  0% { opacity: 0; transform: translateY(-95%) rotate(-8deg); }
  42% { opacity: 1; transform: translateY(0) rotate(3.5deg); }
  62% { transform: translateY(-7%) rotate(-2.5deg); }
  82% { transform: translateY(0) rotate(1deg); }
  100% { transform: none; }
}
.sen-ghenhua-btn { display: grid; place-items: center; padding: 0; border: 1.5px solid currentColor; border-radius: 50%; background: none; color: inherit; font: inherit; line-height: 1; cursor: pointer; }
.sen-ghenhua-btn:disabled { opacity: .3; cursor: default; }
.sen-ghenhua-btn:not(:disabled):active { transform: scale(.92); }
@media (prefers-reduced-motion: reduce) { .sen-ghenhua-stool { transition: none; } .sen-ghenhua-stool[data-drop] { animation: none; } }
`

// The stool from the side, 100 × 80: a seat, four splayed legs, and the arch between them that lets them nest.
const STOOL = "M16 6H84Q89 6 90 11L98 75Q98 80 94 80H80Q76 80 75 76L68 40Q66 30 56 30H44Q34 30 32 40L25 76Q24 80 20 80H6Q2 80 2 75L10 11Q11 6 16 6Z"

export type StoolStepperProps = {
  /** Controlled value. Leave it out and the stepper keeps its own. */
  value?: number
  /** Where it starts when it keeps its own value. */
  defaultValue?: number
  /** The least it counts to. */
  min?: number
  /** The most it counts to. The pile shows up to twelve stools. */
  max?: number
  /** Called with the new value. */
  onChange?: (value: number) => void
  /** Width of a stool in px. */
  size?: number
  /** Stool colours, used in turn from the bottom up. */
  colors?: string[]
  /** What the stepper counts, for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function StoolStepper({ value, defaultValue = 2, min = 0, max = 8, onChange, size = 64, colors = ["#c8201a", "#1f5fb4"], label = "Số ghế", className, style }: StoolStepperProps) {
  const [own, setOwn] = useState(defaultValue)
  // Only the stool that was just added drops; the ones already there on first paint stand still.
  const [dropped, setDropped] = useState(-1)
  const n = Math.min(max, Math.max(min, value ?? own))
  const set = (next: number) => { setDropped(next > n ? next - 1 : -1); setOwn(next); onChange?.(next) }
  const pile = Math.min(max, 12), h = size * 0.8, step = size * 0.17, btn = Math.max(24, size * 0.44)
  return (
    <div role="group" aria-label={label} className={className} style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: size * 0.14, ...style }}>
      <style href="sen-ghenhua" precedence="default">{css}</style>
      <div aria-hidden="true" style={{ position: "relative", width: size, height: h + step * (pile - 1) + size * 0.2 }}>
        {Array.from({ length: pile }, (_, i) => {
          const c = colors[i % colors.length]
          return (
            <svg key={i} className="sen-ghenhua-stool" data-on={i < n || undefined} data-drop={i === dropped && i < n || undefined} viewBox="0 0 100 80" width={size} height={h} style={{ bottom: i * step, zIndex: i }}>
              <path d={STOOL} fill={c} />
              <path d={STOOL} fill="none" stroke="#000" strokeOpacity=".28" strokeWidth="1.5" />
              <path d="M17 12H83" stroke="#fff" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
              <path d="M11 21H89M19 30L13 72M81 30L87 72" stroke="#000" strokeOpacity=".2" strokeWidth="2" strokeLinecap="round" fill="none" />
            </svg>
          )
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: size * 0.16 }}>
        <button type="button" className="sen-ghenhua-btn" aria-label="Bớt một ghế" disabled={n <= min} onClick={() => set(n - 1)} style={{ width: btn, height: btn, fontSize: btn * 0.6 }}>−</button>
        <output aria-live="polite" style={{ minWidth: "1.6em", textAlign: "center", fontWeight: 700, fontSize: Math.max(15, size * 0.32), fontVariantNumeric: "tabular-nums" }}>{n}</output>
        <button type="button" className="sen-ghenhua-btn" aria-label="Thêm một ghế" disabled={n >= max} onClick={() => set(n + 1)} style={{ width: btn, height: btn, fontSize: btn * 0.6 }}>+</button>
      </div>
    </div>
  )
}
