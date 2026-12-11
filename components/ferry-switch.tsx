// FerrySwitch: a two-way switch as a river ferry (đò ngang). The two options are the two banks, and a small rowed boat carries the choice across the water when you flip it.
// From SenUI (https://senui.app/components/ferry-switch/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

const css = `
.sen-do-ngang-boat { transition: left 1.15s cubic-bezier(.45, .05, .3, 1); }
.sen-do-ngang-boat > svg { transition: scale .3s ease; animation: sen-do-ngang-bob 2.2s ease-in-out infinite alternate; }
.sen-do-ngang-water { animation: sen-do-ngang-flow 2.6s linear infinite; }
.sen-do-ngang-side { transition: opacity .4s; }
@keyframes sen-do-ngang-bob { from { transform: translateY(-.5px) rotate(-1.6deg); } to { transform: translateY(.8px) rotate(1.6deg); } }
@keyframes sen-do-ngang-flow { to { transform: translateX(-20px); } }
@media (prefers-reduced-motion: reduce) { .sen-do-ngang-boat, .sen-do-ngang-boat > svg { transition: none; } .sen-do-ngang-boat > svg, .sen-do-ngang-water { animation: none; } }
`
// Enough ripples to cover the widest river and the 20 px they drift before the loop starts over.
const RIPPLES = "M0 3" + "q5-3 10 0t10 0".repeat(16) + "V16H0Z"

export type FerrySwitchProps = {
  /** Whether the ferry is at the far bank (the second option). Leave it out and the switch keeps its own. */
  checked?: boolean
  /** Start at the far bank. */
  defaultChecked?: boolean
  /** Called with the new state when the ferry sets off. */
  onChange?: (checked: boolean) => void
  /** The names of the two banks: the near one (off) and the far one (on). */
  labels?: [string, string]
  /** Width of the river in px. */
  width?: number
  /** Colour of the boat. */
  boat?: string
  /** Colour of the water. */
  water?: string
  /** Colour of the banks, the rower and the names. Defaults to the text colour. */
  color?: string
  /** What a screen reader calls the switch. Defaults to the name of the far bank. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function FerrySwitch({ checked, defaultChecked = false, onChange, labels = ["Bên này", "Bên kia"], width = 120, boat = "#8a5a33", water = "#3f8f9c", color = "currentColor", ariaLabel, className, style }: FerrySwitchProps) {
  const [own, setOwn] = useState(defaultChecked)
  const on = checked ?? own
  const h = Math.round(width * 0.32), fh = h * 0.64, fw = (fh * 32) / 22
  const bank = (far: boolean): CSSProperties => ({ position: "absolute", bottom: 0, [far ? "right" : "left"]: 0, width: "15%", height: "58%", background: "currentColor", opacity: 0.55, borderRadius: far ? "70% 0 0 0 / 100% 0 0 0" : "0 70% 0 0 / 0 100% 0 0" })
  const side = (lit: boolean): CSSProperties => ({ fontWeight: 600, opacity: lit ? 1 : 0.45, whiteSpace: "nowrap" })
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={ariaLabel ?? labels[1]} className={className} onClick={() => { setOwn(!on); onChange?.(!on) }}
      style={{ display: "inline-flex", alignItems: "center", gap: ".6em", padding: 0, border: 0, background: "none", color, font: "inherit", cursor: "pointer", ...style }}>
      <style href="sen-do-ngang" precedence="default">{css}</style>
      <span aria-hidden="true" className="sen-do-ngang-side" style={side(!on)}>{labels[0]}</span>
      <span aria-hidden="true" style={{ position: "relative", flex: "none", width, height: h, borderRadius: h * 0.28, overflow: "hidden", background: "color-mix(in srgb, currentColor 9%, transparent)" }}>
        <span className="sen-do-ngang-boat" style={{ position: "absolute", top: "8%", left: on ? `calc(85% - ${fw.toFixed(1)}px)` : "15%", width: fw, height: fh }}>
          {/* Drawn with the bow to the right and the rower standing at the stern; mirrored for the way back. */}
          <svg viewBox="0 0 32 22" width={fw} height={fh} fill="none" strokeLinecap="round" style={{ display: "block", overflow: "visible", scale: `${on ? 1 : -1} 1` }}>
            <path d="M6.5 9.5 1 20" stroke={boat} strokeWidth="1.3" />
            <path d="M6 14.5V8" stroke="currentColor" strokeWidth="1.8" /><circle cx="6" cy="6" r="1.7" fill="currentColor" />
            <path d="M2.2 5.6 6 2 9.8 5.6Z" fill="currentColor" />
            <path d="M12 14.5Q17 4.5 23 14.5Z" fill={boat} opacity=".55" /><path d="M12 14.5Q17 4.5 23 14.5" stroke={boat} strokeWidth="1.2" />
            <path d="M1.5 14H30.5Q28 20.5 22 20.5H9Q3.5 20.5 1.5 14Z" fill={boat} />
          </svg>
        </span>
        {/* The water is drawn over the boat, so the hull sits in it rather than on it. */}
        <svg className="sen-do-ngang-water" viewBox="0 0 320 16" preserveAspectRatio="none" width="320" height={h * 0.42} style={{ position: "absolute", left: 0, bottom: 0, display: "block" }}>
          <path d={RIPPLES} fill={water} opacity=".82" />
        </svg>
        <span style={bank(false)} /><span style={bank(true)} />
      </span>
      <span aria-hidden="true" className="sen-do-ngang-side" style={side(on)}>{labels[1]}</span>
    </button>
  )
}
