// KnifeSwitch: a knife switch (cầu dao) as a toggle. The copper blade is thrown down into its jaw to switch on and pulled up to switch off, and a spark jumps at the contact each time.
// From SenUI (https://senui.app/components/knife-switch/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

const css = `
.sen-caudao { display: inline-block; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.sen-caudao:disabled { cursor: not-allowed; opacity: .5; }
.sen-caudao-blade { transform-box: view-box; transform-origin: 26px 62px; transform: rotate(-44deg); transition: transform .34s cubic-bezier(.3, 1.5, .5, 1); }
.sen-caudao[aria-checked="true"] .sen-caudao-blade { transform: rotate(0deg); transition: transform .2s cubic-bezier(.6, 0, 1, .5); }
.sen-caudao-spark { transform-box: fill-box; transform-origin: center; opacity: 0; animation: sen-caudao-spark .26s steps(4, end) both; }
.sen-caudao-lamp { transition: fill .15s .16s, opacity .15s .16s; }
@keyframes sen-caudao-spark { 0% { opacity: 1; transform: scale(.4) rotate(0deg); } 40% { opacity: 1; transform: scale(1.15) rotate(25deg); } 70% { opacity: .9; transform: scale(.8) rotate(-20deg); } 100% { opacity: 0; transform: scale(1.3) rotate(10deg); } }
@media (prefers-reduced-motion: reduce) { .sen-caudao-blade, .sen-caudao[aria-checked="true"] .sen-caudao-blade, .sen-caudao-lamp { transition: none; } .sen-caudao-spark { display: none; } }
`

export type KnifeSwitchProps = {
  /** Controlled state. Leave it out and the switch keeps its own. */
  checked?: boolean
  /** Start switched on. */
  defaultChecked?: boolean
  /** Called with the new state. */
  onChange?: (checked: boolean) => void
  /** Width in px. The height is four fifths of it. */
  width?: number
  /** Colour of the porcelain base. */
  base?: string
  /** Colour of the blade, the hinge and the jaw. */
  copper?: string
  /** Colour of the handle. */
  handle?: string
  /** Colour of the spark and of the pilot light. */
  spark?: string
  /** What a screen reader calls the switch. */
  ariaLabel?: string
  /** The switch cannot be thrown. */
  disabled?: boolean
  className?: string
  style?: CSSProperties
}

export function KnifeSwitch({ checked, defaultChecked = false, onChange, width = 120, base = "#ece6d8", copper = "#c77a3c", handle = "#1f1c1a", spark = "#ffd34d", ariaLabel = "Cầu dao", disabled, className, style }: KnifeSwitchProps) {
  const [own, setOwn] = useState(defaultChecked)
  // Counts throws made by hand: no spark on first paint.
  const [throws, setThrows] = useState(0)
  const on = checked ?? own
  const flip = () => { setOwn(!on); setThrows((n) => n + 1); onChange?.(!on) }
  const dark = `color-mix(in srgb, ${copper} 62%, #000)`
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={ariaLabel} disabled={disabled} onClick={flip} className={`sen-caudao${className ? ` ${className}` : ""}`} style={style}>
      <style href="sen-caudao" precedence="default">{css}</style>
      <svg aria-hidden="true" width={width} height={width * 0.8} viewBox="0 0 120 96" style={{ display: "block", overflow: "visible" }}>
        {/* The porcelain base, with a shadow line under it and the two screws that hold it to the wall. */}
        <rect x="3" y="78" width="114" height="15" rx="3.5" fill={`color-mix(in srgb, ${base} 70%, #000)`} />
        <rect x="3" y="75" width="114" height="15" rx="3.5" fill={base} />
        <rect x="8" y="77" width="104" height="2.2" rx="1.1" fill="#fff" opacity=".55" />
        {[11, 109].map((x) => <g key={x}><circle cx={x} cy="83" r="2.6" fill="#8d8a84" /><path d={`M${x - 1.7} 83h3.4`} stroke="#4a4844" strokeWidth=".9" /></g>)}
        {/* A pilot light on the base says "live" without reading the blade. */}
        <circle className="sen-caudao-lamp" cx="60" cy="84" r="2.6" fill={on ? spark : "#5b5750"} opacity={on ? 1 : 0.5} />
        {/* The jaw the blade drops into, and the terminals with their wires. */}
        <path d="M82 76V60q0-4 4-4h1v20zM93 76V56h1q4 0 4 4v16z" fill={dark} />
        <rect x="80" y="70" width="20" height="6" rx="1" fill={copper} />
        <rect x="19" y="68" width="14" height="8" rx="1" fill={copper} />
        <path d="M26 76v20M90 76v20" stroke="currentColor" strokeOpacity=".45" strokeWidth="2.4" />
        <g className="sen-caudao-blade">
          <rect x="22" y="59.2" width="74" height="5.6" rx="1.2" fill={copper} />
          <rect x="24" y="60" width="70" height="1.3" rx=".6" fill="#fff" opacity=".35" />
          <rect x="94" y="55.5" width="23" height="13" rx="5.5" fill={handle} />
          <rect x="98" y="57.5" width="15" height="2" rx="1" fill="#fff" opacity=".22" />
        </g>
        <path d="M21 70V60a5 5 0 0 1 10 0v10z" fill={dark} />
        <circle cx="26" cy="62" r="2.2" fill="#e9c9a4" />
        {throws > 0 && (
          // Closing, the spark jumps just before the blade lands; opening, the moment it leaves.
          <g key={throws} className="sen-caudao-spark" style={{ animationDelay: on ? ".1s" : "0s" }}>
            <circle cx="90" cy="54" r="9" fill={spark} opacity=".28" />
            <path d="M90 43l1.8 7.2 6.4-3.6-3.9 6 7.5 1.6-7.3 2 3.3 6.5-6.2-4-2.4 7-1.6-7.3-6.6 3.4 4.2-5.9-7.3-2.2 7.4-1.4-3.5-6.3 6.1 3.9z" fill={spark} />
            <path d="M90 49.5l.9 3 2.7-1.2-1.6 2.5 3 .8-3 .8 1.3 2.7-2.5-1.7-1 2.9-.7-3-2.7 1.4 1.7-2.5-3-.9 3-.6-1.4-2.6 2.5 1.6z" fill="#fff" />
          </g>
        )}
      </svg>
    </button>
  )
}
