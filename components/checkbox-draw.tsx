// Checkbox Draw: a real checkbox whose tick is painted like one brush stroke, heavy where the brush presses at the turn and running dry at the tail, past the edge of the box.
// From SenUI (https://senui.app/components/checkbox-draw/). MIT.
import { useId, type ChangeEvent, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-cbd { display: inline-flex; align-items: center; gap: .6em; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.sen-cbd[data-off] { cursor: default; opacity: .5; }
.sen-cbd-box { position: relative; flex: none; display: inline-grid; }
.sen-cbd-in { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: inherit; }
.sen-cbd-svg { display: block; overflow: visible; border-radius: 22%; }
.sen-cbd-frame { fill: color-mix(in srgb, var(--sen-cbd-ink) 0%, transparent); stroke: currentColor; stroke-opacity: .42; transition: stroke-opacity .2s, fill .3s; }
.sen-cbd:hover .sen-cbd-frame { stroke-opacity: .75; }
.sen-cbd-in:checked + .sen-cbd-svg .sen-cbd-frame { fill: color-mix(in srgb, var(--sen-cbd-ink) 7%, transparent); }
.sen-cbd-in:focus-visible + .sen-cbd-svg { outline: 2px solid var(--sen-cbd-ring); outline-offset: 3px; }
.sen-cbd-brush { stroke-dasharray: 1 2; stroke-dashoffset: 1.16; transition: stroke-dashoffset calc(.14s / var(--sen-cbd-speed)) ease-in; }
.sen-cbd-in:checked + .sen-cbd-svg .sen-cbd-brush { stroke-dashoffset: 0; transition: stroke-dashoffset calc(.42s / var(--sen-cbd-speed)) cubic-bezier(.55, 0, .25, 1); }
.sen-cbd-in:checked + .sen-cbd-svg { animation: sen-cbd-press calc(.4s / var(--sen-cbd-speed)) cubic-bezier(.3, 1.6, .5, 1); }
@keyframes sen-cbd-press { from { scale: .88; } }
@media (prefers-reduced-motion: reduce) { .sen-cbd-brush, .sen-cbd-in:checked + .sen-cbd-svg .sen-cbd-brush { transition: none; } .sen-cbd-in:checked + .sen-cbd-svg { animation: none; } }
`

export type CheckboxDrawProps = {
  /** Checked or not, when you control it. Leave it out to let the box keep its own state. */
  checked?: boolean
  /** Checked at the start, when the box keeps its own state. */
  defaultChecked?: boolean
  /** Called with the new state and the change event. */
  onChange?: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void
  /** The label beside the box. */
  children?: ReactNode
  /** Width of the box in px. */
  size?: number
  /** Colour of the ink. Defaults to the text colour. */
  color?: string
  /** Colour of the keyboard focus ring. */
  ring?: string
  /** Multiplies the pace of the stroke. */
  speed?: number
  disabled?: boolean
  name?: string
  value?: string
  id?: string
  className?: string
  style?: CSSProperties
}

export function CheckboxDraw({ checked, defaultChecked, onChange, children, size = 22, color = "currentColor", ring = "#3b82f6", speed = 1, disabled, name, value, id, className, style }: CheckboxDrawProps) {
  const uid = useId().replace(/[^\w-]/g, "")
  return (
    <label className={`sen-cbd${className ? " " + className : ""}`} data-off={disabled || undefined} style={{ "--sen-cbd-ink": color, "--sen-cbd-ring": ring, "--sen-cbd-speed": speed, ...style } as CSSProperties}>
      <style href="sen-checkbox-draw" precedence="default">{css}</style>
      <span className="sen-cbd-box" style={{ width: size, height: size }}>
        <input type="checkbox" className="sen-cbd-in" id={id} name={name} value={value} disabled={disabled} checked={checked} defaultChecked={defaultChecked}
          onChange={onChange && ((e) => onChange(e.target.checked, e))} />
        <svg className="sen-cbd-svg" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <defs>
            {/* The brush's path, revealed from the first touch to the tail. */}
            <mask id={`sen-cbd-m${uid}`} maskUnits="userSpaceOnUse" x="-4" y="-4" width="40" height="40">
              <path className="sen-cbd-brush" d="M6.4 16.3L13.1 23.8L29.6 3.4" pathLength={1} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            </mask>
            {/* Paper fibres: the edge of the ink wanders a little. */}
            <filter id={`sen-cbd-f${uid}`} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} seed={4} />
              <feDisplacementMap in="SourceGraphic" scale={1.1} />
            </filter>
          </defs>
          <path className="sen-cbd-frame" d="M5.3 4.7C11.2 4.1 21.3 4.4 27.2 4.9C27.9 11 27.7 20.6 27.2 27.2C20.7 27.8 11.1 27.6 4.8 27.1C4.3 20.7 4.4 10.9 5.3 4.7Z" strokeWidth={1.6} />
          <g mask={`url(#sen-cbd-m${uid})`}>
            <g filter={`url(#sen-cbd-f${uid})`} fill={color} stroke={color}>
              {/* Light at the first touch, pressed down hard at the turn, then flicked thin up to the tail. */}
              <path stroke="none" d="M6 16.2C8.3 17.4 10.5 19.1 12.7 21C17.2 14.6 22.6 8.6 29.6 3.4C25.2 10.4 19.4 18.2 14.3 25.4C13.6 26.3 12.5 26.2 11.9 25.4C9.9 22.3 8 19.3 6 16.2Z" />
              {/* Dry-brush hairs splitting off near the tail. */}
              <path fill="none" strokeWidth={0.5} strokeLinecap="round" opacity={0.75} d="M20.4 17.4C23 13.9 25.6 10.6 28.6 7.4" />
              <path fill="none" strokeWidth={0.35} strokeLinecap="round" opacity={0.5} d="M22.6 15.6C24.6 13 26.6 10.8 29 8.6" />
            </g>
          </g>
        </svg>
      </span>
      {children !== undefined && <span>{children}</span>}
    </label>
  )
}
