// SpiceLevel: a spice-level picker. A row of chilies from 0 to 5; the hotter the level, the more they redden, shake and steam.
// From SenUI (https://senui.app/components/spice-level/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type KeyboardEvent } from "react"

// --a is how far a chili rocks and --t how fast; both come from the level, so a mild bowl sits still.
const css = `
.sen-docay-b { position: relative; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; border-radius: 6px; }
.sen-docay-b svg { display: block; overflow: visible; transform-origin: 60% 20%; }
.sen-docay-b[aria-pressed="true"] svg { animation: sen-docay-pop .32s cubic-bezier(.3, 1.6, .5, 1), sen-docay-shake var(--t) ease-in-out .32s infinite; }
.sen-docay-b path { transition: fill .35s, stroke .35s, opacity .35s; }
.sen-docay-s { position: absolute; left: 30%; bottom: 82%; opacity: 0; transform-origin: 50% 100%; animation: sen-docay-steam 1.5s linear infinite; }
@keyframes sen-docay-pop { from { transform: scale(.6) rotate(-14deg); } to { transform: none; } }
@keyframes sen-docay-shake { 0%, 100% { transform: rotate(calc(var(--a) * -1)); } 50% { transform: rotate(var(--a)); } }
@keyframes sen-docay-steam { 0% { opacity: 0; transform: translateY(30%) scale(.5); } 30% { opacity: var(--o); } 100% { opacity: 0; transform: translateY(-45%) scale(1.15, 1.3); } }
@media (prefers-reduced-motion: reduce) {
  .sen-docay-b[aria-pressed="true"] svg { animation: none; }
  .sen-docay-s { animation: none; opacity: calc(var(--o) * .7); }
}
`

// Green when it only tickles, through orange, to the dark red of a chili that means it.
const HEAT = ["#6f9d2e", "#b3a528", "#e58a1f", "#e0491d", "#c21a12"]
/** The colour of the lit chilies at a level out of `max`. */
export const heatColor = (level: number, max = 5) => HEAT[Math.max(0, Math.min(HEAT.length - 1, Math.round(((level - 1) / Math.max(1, max - 1)) * (HEAT.length - 1))))]

export type SpiceLevelProps = {
  /** Controlled level, 0 to `max`. */
  value?: number
  /** The level it starts at. */
  defaultValue?: number
  /** Called with the new level when a chili is pressed or an arrow key used. */
  onChange?: (level: number) => void
  /** How many chilies. */
  max?: number
  /** Size of one chili in px. */
  size?: number
  /** A name for each level, from 0 up, shown under the row. Pass an empty array to hide it. */
  labels?: string[]
  /** What a screen reader calls the group. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function SpiceLevel({ value, defaultValue = 2, onChange, max = 5, size = 34, labels = ["Không cay", "Hơi cay", "Cay vừa", "Cay", "Rất cay", "Cay xé lưỡi"], ariaLabel = "Độ cay", className, style }: SpiceLevelProps) {
  const [own, setOwn] = useState(defaultValue)
  const level = Math.max(0, Math.min(max, value ?? own))
  const set = (n: number) => { const next = Math.max(0, Math.min(max, n)); setOwn(next); onChange?.(next) }
  const keys = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0
    if (!d) return
    e.preventDefault(); set(level + d)
  }
  const hot = level / max, red = heatColor(level, max)
  // Shaking starts past the middle; steam only at the top two levels.
  const sway = Math.max(0, hot - 0.4) * 15, steam = Math.max(0, hot - 0.6) * 2.2
  return (
    <div role="group" aria-label={ariaLabel} className={className} onKeyDown={keys} style={{ display: "inline-grid", justifyItems: "center", gap: size * 0.22, ...style }}>
      <style href="sen-do-cay" precedence="default">{css}</style>
      <div style={{ display: "flex", gap: size * 0.1, paddingTop: size * 0.45 }}>
        {Array.from({ length: max }, (_, i) => {
          const on = i < level
          return (
            // Pressing the last lit chili takes it away, so the row can go back down to zero.
            <button key={i} type="button" className="sen-docay-b" aria-pressed={on} aria-label={`${ariaLabel} ${i + 1}/${max}`} onClick={() => set(i + 1 === level ? i : i + 1)}
              style={{ "--a": `${sway.toFixed(1)}deg`, "--t": `${(0.34 - hot * 0.2).toFixed(2)}s` } as CSSProperties}>
              {on && steam > 0 && (
                <svg aria-hidden="true" className="sen-docay-s" viewBox="0 0 12 30" width={size * 0.36} height={size * 0.75} fill="none" style={{ "--o": Math.min(0.9, steam).toFixed(2), animationDelay: `${-i * 0.37}s` } as CSSProperties}>
                  <path d="M6 30C2 24 10 20 6 14S2 6 6 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              )}
              <svg aria-hidden="true" viewBox="0 0 40 40" width={size} height={size} style={{ animationDelay: `0s, ${(0.32 + i * 0.05).toFixed(2)}s` }}>
                <path d="M26.5 10.5c5 1.6 7.6 6 6.6 11.8C31.6 30.4 23 36.5 7 37c8.2-3.6 11.4-8.4 12.4-14.4.9-5.8 2.3-9.7 7.1-12.1Z" fill={on ? red : "none"} stroke={on ? red : "currentColor"} strokeWidth="1.5" strokeLinejoin="round" opacity={on ? 1 : 0.38} />
                {on && <path d="M27 14.5c2.6 1.4 3.7 4 3.2 7.3" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity=".4" />}
                <path d="M21.2 11.2c2-3.3 7.6-3.5 10.3.3-3.5.8-7 .7-10.3-.3ZM27 9.3c.3-2.6 1.5-4.6 3.6-6" fill={on ? "#4e8a2c" : "none"} stroke={on ? "#4e8a2c" : "currentColor"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity={on ? 1 : 0.38} />
              </svg>
            </button>
          )
        })}
      </div>
      {labels.length > 0 && <span aria-live="polite" style={{ fontSize: Math.max(11, size * 0.38), lineHeight: 1.2, fontWeight: 600, color: level ? red : undefined, opacity: level ? 1 : 0.6, transition: "color .35s" }}>{labels[Math.min(labels.length - 1, Math.round((level / max) * (labels.length - 1)))]}</span>}
    </div>
  )
}
