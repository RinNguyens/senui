// OilLamp: an oil lamp (đèn dầu) that works as a switch. Press it and the wick knob turns, the flame climbs inside the glass chimney and throws a warm glow round it; press again and it goes out. Made for a dark-mode toggle.
// From SenUI (https://senui.app/components/oil-lamp/), first published in vnlogos Studio. MIT.
import { useId, useState, type CSSProperties } from "react"

const css = `
.sen-den-dau-move { transition: transform .8s cubic-bezier(.2, .8, .3, 1.15), opacity .5s ease, fill .6s ease; }
.sen-den-dau-flame { transform-box: view-box; transform-origin: 50px 104px; }
.sen-den-dau-knob { transform-box: fill-box; transform-origin: center; }
.sen-den-dau-flick { transform-box: view-box; transform-origin: 50px 104px; animation: sen-den-dau-flick 2.3s ease-in-out infinite; }
.sen-den-dau-glow[data-on] { animation: sen-den-dau-breathe 3.1s ease-in-out infinite; }
@keyframes sen-den-dau-flick {
  0%, 100% { transform: none; }
  18% { transform: scale(.95, 1.06) skewX(-2.5deg); }
  41% { transform: scale(1.04, .94) skewX(1.5deg); }
  63% { transform: scale(.98, 1.04) skewX(-1deg); }
  82% { transform: scale(1.02, .97) skewX(2deg); }
}
@keyframes sen-den-dau-breathe { 0%, 100% { opacity: 1; } 37% { opacity: .82; } 64% { opacity: .95; } }
@media (prefers-reduced-motion: reduce) { .sen-den-dau-move { transition: none; } .sen-den-dau-flick, .sen-den-dau-glow[data-on] { animation: none; } }
`

export type OilLampProps = {
  /** Controlled state: true is lit. */
  checked?: boolean
  /** Start lit when uncontrolled. */
  defaultChecked?: boolean
  /** Called with the new state. */
  onChange?: (checked: boolean) => void
  /** Height in px. The lamp is a little over half as wide. */
  size?: number
  /** Colour of the light thrown round the lamp. */
  glow?: string
  /** Colour of the glass. */
  glass?: string
  /** Colour of the brass burner and knob. */
  metal?: string
  /** Colour of the kerosene in the fount. */
  oil?: string
  /** What a screen reader calls the switch. */
  ariaLabel?: string
  disabled?: boolean
  className?: string
  style?: CSSProperties
}

// The chimney: wide at the burner, a round belly where the flame sits, then a long straight neck.
const CHIMNEY = "M33 106C24 97 22 79 30 69C36 61 38.5 57 38.5 50V17H61.5V50C61.5 57 64 61 70 69C78 79 76 97 67 106Z"
const FOUNT = "M31 128C11 132 9 167 31 172H69C91 167 89 132 69 128Z"

export function OilLamp({ checked, defaultChecked = false, onChange, size = 160, glow = "#ffb04a", glass = "#d9ece6", metal = "#c39443", oil = "#d9a03c", ariaLabel = "Đèn dầu", disabled = false, className, style }: OilLampProps) {
  const [own, setOwn] = useState(defaultChecked)
  const on = checked ?? own
  const id = `sen-den-dau-${useId().replace(/[^a-z0-9]/gi, "")}`
  const dark = `color-mix(in srgb, ${metal} 55%, #000)`
  // A mid-tone edge, so the glass reads on a dark page and on a light one.
  const edge = `color-mix(in srgb, ${glass} 62%, #4f6660)`
  const toggle = () => { setOwn(!on); onChange?.(!on) }
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={ariaLabel} disabled={disabled} onClick={toggle} className={className}
      style={{ position: "relative", display: "inline-block", width: (size * 100) / 190, height: size, padding: 0, border: 0, background: "transparent", cursor: disabled ? "not-allowed" : "pointer", ...style }}>
      <style href="sen-den-dau" precedence="default">{css}</style>
      {/* Light on the wall behind: much wider than the lamp, so it spills onto whatever is around it. */}
      <span aria-hidden="true" className="sen-den-dau-move" style={{ position: "absolute", left: "-90%", right: "-90%", top: "-25%", bottom: "-5%", pointerEvents: "none", opacity: on ? 1 : 0, background: `radial-gradient(closest-side at 50% 46%, color-mix(in srgb, ${glow} 42%, transparent), color-mix(in srgb, ${glow} 12%, transparent) 55%, transparent)` }} />
      <svg viewBox="0 0 100 190" width="100%" height="100%" aria-hidden="true" style={{ position: "relative", display: "block", overflow: "visible" }}>
        <defs>
          <radialGradient id={`${id}-f`} cx="50%" cy="72%" r="60%">
            <stop offset="0" stopColor="#fffbe6" />
            <stop offset=".45" stopColor="#ffd36b" />
            <stop offset=".8" stopColor="#ff8a2a" />
            <stop offset="1" stopColor="#e2471c" stopOpacity=".6" />
          </radialGradient>
          <radialGradient id={`${id}-g`}>
            <stop offset="0" stopColor={glow} stopOpacity=".7" />
            <stop offset="1" stopColor={glow} stopOpacity="0" />
          </radialGradient>
          <clipPath id={`${id}-c`}><path d={FOUNT} /></clipPath>
        </defs>
        <ellipse cx={50} cy={184} rx={46} ry={5} fill={glow} className="sen-den-dau-move" opacity={on ? 0.35 : 0} />
        {/* Fount and foot: thick glass with the kerosene showing through. */}
        <path d="M35 172L31 182Q50 187 69 182L65 172Z" fill={glass} fillOpacity={0.45} stroke={edge} strokeWidth={1.2} />
        <path d={FOUNT} fill={glass} fillOpacity={0.28} />
        <rect x={0} y={148} width={100} height={30} fill={oil} opacity={0.6} clipPath={`url(#${id}-c)`} />
        <path d={FOUNT} fill="none" stroke={edge} strokeWidth={1.4} />
        <path d="M22 140C19 149 20 158 24 164" fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
        {/* The brass burner: a threaded collar, then the gallery with its slots that holds the chimney. */}
        <rect x={34} y={118} width={32} height={11} rx={1.5} fill={metal} stroke={dark} strokeWidth={0.8} />
        {[121, 124, 127].map((y) => <path key={y} d={`M35 ${y}H65`} stroke={dark} strokeWidth={0.6} opacity={0.7} />)}
        <path d="M29 106H71L67 118H33Z" fill={metal} stroke={dark} strokeWidth={0.8} />
        {[36, 42, 48, 54, 60].map((x) => <rect key={x} x={x} y={109} width={3} height={6} rx={1} fill={dark} opacity={0.7} />)}
        <rect x={66} y={111.5} width={9} height={3} fill={dark} />
        <g className="sen-den-dau-move sen-den-dau-knob" style={{ transform: `rotate(${on ? 210 : 0}deg)` }}>
          <circle cx={80} cy={113} r={6.5} fill={metal} stroke={dark} strokeWidth={0.9} />
          {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M80 107.2V109.4" stroke={dark} strokeWidth={1.1} transform={`rotate(${a} 80 113)`} />)}
          <circle cx={80} cy={113} r={1.6} fill={dark} />
        </g>
        <circle cx={50} cy={82} r={60} fill={`url(#${id}-g)`} className={on ? "sen-den-dau-move sen-den-dau-glow" : "sen-den-dau-move"} data-on={on || undefined} opacity={on ? 1 : 0} />
        {/* The flat wick, then the flame: a fan of orange round a pale core, blue where it leaves the wick. */}
        <rect x={44} y={102} width={12} height={5} fill="#2b211a" />
        <g className="sen-den-dau-move sen-den-dau-flame" style={{ transform: `scale(${on ? 1 : 0.02})`, opacity: on ? 1 : 0 }}>
          <g className="sen-den-dau-flick">
            <path d="M50 104C37 101 38 88 50 64C62 88 63 101 50 104Z" fill={`url(#${id}-f)`} />
            <path d="M50 102C44.5 100 45 91 50 79C55 91 55.5 100 50 102Z" fill="#fff7d6" opacity={0.9} />
            <ellipse cx={50} cy={102.6} rx={5.5} ry={1.7} fill="#5b8cff" opacity={0.7} />
          </g>
        </g>
        <path d={CHIMNEY} className="sen-den-dau-move" fill={on ? glow : glass} fillOpacity={on ? 0.16 : 0.14} stroke={edge} strokeWidth={1.3} />
        <path d="M31.5 94C28 86 29.5 77 34 71M41.5 48V22" fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={1.8} strokeLinecap="round" />
        <path d="M36.5 17H63.5" stroke={edge} strokeWidth={2.4} strokeLinecap="round" />
      </svg>
    </button>
  )
}
