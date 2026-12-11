// CheersButton: the cheers button. Press it and two beer mugs swing back, come together, the foam jumps and "Dô!" pops up. It counts every round.
// From SenUI (https://senui.app/components/cheers-button/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

const p = "sen-mot-hai-ba-do"
// The mugs lean apart at rest. A round is: swing back, meet above the table, bounce once, settle.
const css = `
.${p}-btn { display: inline-flex; align-items: center; gap: .55em; padding: .4em 1em .4em .7em; border: 1.5px solid color-mix(in srgb, currentColor 22%, transparent); border-radius: 999px; background: color-mix(in srgb, currentColor 5%, transparent); color: inherit; font: inherit; font-weight: 700; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .12s; }
.${p}-btn:active { transform: scale(.96); }
.${p}-btn svg { display: block; overflow: visible; }
.${p}-l, .${p}-r, .${p}-foam { transform-box: fill-box; transform-origin: 50% 100%; }
.${p}-l { transform: rotate(-7deg); }
.${p}-r { transform: rotate(7deg); }
.${p}-pop, .${p}-drop { opacity: 0; transform-box: fill-box; transform-origin: 50% 50%; }
.${p}-n { display: inline-block; min-width: 1.2em; text-align: center; font-variant-numeric: tabular-nums; }
[data-go] .${p}-l { animation: ${p}-l .72s cubic-bezier(.3, .7, .3, 1); }
[data-go] .${p}-r { animation: ${p}-r .72s cubic-bezier(.3, .7, .3, 1); }
[data-go] .${p}-foam { animation: ${p}-foam .72s ease-out; }
[data-go] .${p}-drop { animation: ${p}-drop .72s ease-out; }
[data-go] .${p}-pop { animation: ${p}-pop 1s ease-out; }
[data-go] .${p}-n { animation: ${p}-n .3s ease-out .3s backwards; }
@keyframes ${p}-l { 22% { transform: translate(-3px, 1px) rotate(-13deg); } 46% { transform: translate(3px, -5px) rotate(12deg); } 58% { transform: translate(1px, -3px) rotate(6deg); } 70% { transform: translate(3px, -4px) rotate(10deg); } }
@keyframes ${p}-r { 22% { transform: translate(3px, 1px) rotate(13deg); } 46% { transform: translate(-3px, -5px) rotate(-12deg); } 58% { transform: translate(-1px, -3px) rotate(-6deg); } 70% { transform: translate(-3px, -4px) rotate(-10deg); } }
@keyframes ${p}-foam { 0%, 44% { transform: none; } 56% { transform: translateY(-3px) scale(1.06, 1.5); } 100% { transform: none; } }
@keyframes ${p}-drop { 0%, 44% { opacity: 0; transform: none; } 48% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(.5); } }
@keyframes ${p}-pop { 0%, 30% { opacity: 0; transform: scale(.3) rotate(-14deg); } 42% { opacity: 1; transform: scale(1.25) rotate(-8deg); } 52%, 80% { opacity: 1; transform: scale(1) rotate(-6deg); } 100% { opacity: 0; transform: translateY(-5px) rotate(-6deg); } }
@keyframes ${p}-n { from { opacity: 0; transform: translateY(.5em); } }
@media (prefers-reduced-motion: reduce) { .${p}-btn, .${p}-btn * { animation: none !important; transition: none !important; } }
`
// Where the foam flies when the rims meet: mostly up, a little to each side.
const DROPS = [[-17, -15], [-9, -22], [-2, -26], [5, -24], [12, -19], [18, -11], [-13, -6]]

export type CheersButtonProps = {
  /** The number of rounds, if you keep it yourself. */
  count?: number
  /** Where an uncontrolled count starts. */
  defaultCount?: number
  /** Called with the new count after each press. */
  onCheer?: (count: number) => void
  /** The word that pops up when the mugs meet. */
  shout?: string
  /** Width of the drawing in px. */
  size?: number
  /** Colour of the beer and of the shout. */
  color?: string
  /** Colour of the foam. */
  foam?: string
  /** What a screen reader says for the button. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function CheersButton({ count, defaultCount = 0, onCheer, shout = "Dô!", size = 64, color = "#f2a91c", foam = "#fff6dc", ariaLabel = "Cụng ly", className, style }: CheersButtonProps) {
  const [own, setOwn] = useState(defaultCount)
  // Each press gets a new key, which restarts the animation even in the middle of the last one.
  const [go, setGo] = useState(0)
  const n = count ?? own
  const cheer = () => { setGo(go + 1); setOwn(n + 1); onCheer?.(n + 1) }
  const mug = (side: "l" | "r") => (
    <g transform={`translate(${side === "l" ? 34 : 86} 88)`}>
      <g className={`${p}-${side}`}>
        <g transform={side === "l" ? undefined : "scale(-1 1)"}>
          <path d="M-13.5-36h-5a7 7 0 0 0-7 7v10a7 7 0 0 0 7 7h4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M-11.6-38h23.2l-1.6 34h-20z" fill={color} />
          <path d="M-4-33v25M4-33v25" stroke="#fff" strokeOpacity=".4" strokeWidth="1.6" strokeLinecap="round" />
          <g className={`${p}-foam`} fill={foam}>
            <circle cx="-8" cy="-41" r="5" /><circle cx="0" cy="-43.5" r="6" /><circle cx="8" cy="-41" r="5" /><rect x="-12" y="-41" width="24" height="5" rx="2" />
          </g>
          <path d="M-14-46h28l-2 43a3 3 0 0 1-3 3h-18a3 3 0 0 1-3-3z" fill="#fff" fillOpacity=".1" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </g>
    </g>
  )
  return (
    <button type="button" className={`${p}-btn${className ? ` ${className}` : ""}`} style={style} onClick={cheer} aria-label={`${ariaLabel}: ${n}`}>
      <style href={p} precedence="default">{css}</style>
      {/* The drawing is cropped to the mugs; the shout pops up above the button. */}
      <svg key={go} data-go={go > 0 || undefined} aria-hidden="true" width={size} height={size * 0.5} viewBox="0 32 120 60">
        {mug("l")}{mug("r")}
        {DROPS.map(([x, y], i) => <circle key={i} className={`${p}-drop`} cx="60" cy="38" r={i % 2 ? 2.4 : 3.2} fill={foam} style={{ "--x": `${x}px`, "--y": `${y}px` } as CSSProperties} />)}
        <text className={`${p}-pop`} x="60" y="24" textAnchor="middle" fontSize="24" fontWeight="800" fill={color} stroke="currentColor" strokeWidth=".8" paintOrder="stroke">{shout}</text>
      </svg>
      <span key={`n${go}`} data-go={go > 0 || undefined} aria-hidden="true"><span className={`${p}-n`}>{n}</span></span>
    </button>
  )
}
