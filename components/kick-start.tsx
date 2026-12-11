// KickStart: a button that kick-starts a motorbike. The first presses only make it cough, shake and puff; after a few it catches, the headlight comes on and the engine keeps running. Press again to switch it off.
// From SenUI (https://senui.app/components/kick-start/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-dapno { display: inline-flex; align-items: center; gap: .7em; padding: .5em 1.2em .5em .9em; border: 1.5px solid currentColor; border-radius: 999px; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.sen-dapno:disabled { cursor: not-allowed; opacity: .5; }
.sen-dapno svg { display: block; flex: none; overflow: visible; }
.sen-dapno-lever { transform-box: view-box; transform-origin: 62px 47px; }
.sen-dapno-puff { transform-box: fill-box; transform-origin: center; opacity: 0; }
.sen-dapno-light { transition: fill .2s, opacity .2s; }
[data-sen-dapno="cough"] .sen-dapno-body { animation: sen-dapno-cough .75s ease-out; }
[data-sen-dapno="cough"] .sen-dapno-lever, [data-sen-dapno="run"] .sen-dapno-lever { animation: sen-dapno-kick .34s cubic-bezier(.3, 0, .4, 1); }
[data-sen-dapno="cough"] .sen-dapno-puff { animation: sen-dapno-puff .7s ease-out both; }
[data-sen-dapno="run"] .sen-dapno-body { animation: sen-dapno-cough .5s ease-out, sen-dapno-idle .13s linear .5s infinite; }
[data-sen-dapno="run"] .sen-dapno-puff { animation: sen-dapno-puff .66s linear infinite; }
@keyframes sen-dapno-kick { 0% { transform: none; } 35% { transform: rotate(58deg); } 100% { transform: none; } }
@keyframes sen-dapno-cough {
  0% { transform: none; } 12% { transform: translate(0, 2.2px) rotate(-1.6deg); } 26% { transform: translate(-1.3px, -1px); } 38% { transform: translate(1.2px, .6px); }
  50% { transform: translate(-1px, 0); } 62% { transform: translate(.8px, -.5px); } 78% { transform: translate(-.4px, .2px); } 100% { transform: none; }
}
@keyframes sen-dapno-idle { 0% { transform: none; } 25% { transform: translate(.5px, -.5px); } 50% { transform: translate(-.4px, .4px); } 75% { transform: translate(.4px, .3px); } 100% { transform: none; } }
@keyframes sen-dapno-puff { 0% { opacity: 0; transform: scale(.4); } 18% { opacity: .65; } 100% { opacity: 0; transform: translate(17px, -9px) scale(2); } }
@media (prefers-reduced-motion: reduce) { .sen-dapno * { animation: none !important; } }
`

export type KickStartProps = {
  /** The label while the engine is off. */
  children?: ReactNode
  /** The label once it is running. */
  runningLabel?: ReactNode
  /** How many kicks it takes to catch. */
  kicks?: number
  /** Called when the engine catches. */
  onStart?: () => void
  /** Called when a running engine is switched off. */
  onStop?: () => void
  /** Height of the motorbike in px. */
  size?: number
  /** Colour of the headlight once the engine runs. */
  light?: string
  /** No kicking. */
  disabled?: boolean
  className?: string
  style?: CSSProperties
}

export function KickStart({ children = "Đạp nổ máy", runningLabel = "Máy nổ rồi", kicks = 3, onStart, onStop, size = 40, light = "#ffd34d", disabled, className, style }: KickStartProps) {
  const [tries, setTries] = useState(0)
  const [running, setRunning] = useState(false)
  const kick = () => {
    if (running) { setRunning(false); setTries(0); onStop?.(); return }
    if (tries + 1 >= kicks) { setRunning(true); onStart?.() }
    setTries(tries + 1)
  }
  const mode = running ? "run" : tries > 0 ? "cough" : undefined
  const line = { stroke: "currentColor", fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  return (
    <button type="button" aria-pressed={running} disabled={disabled} onClick={kick} className={`sen-dapno${className ? ` ${className}` : ""}`} style={style}>
      <style href="sen-dapno" precedence="default">{css}</style>
      {/* A new key on every kick restarts the cough, the lever and the puffs. */}
      <svg key={tries} aria-hidden="true" data-sen-dapno={mode} height={size} width={size * 1.8} viewBox="0 0 126 70">
        <path className="sen-dapno-light" d="M30 21.5 1 11v27l29-10.5z" fill={light} opacity={running ? 0.3 : 0} />
        <g className="sen-dapno-body" fill="currentColor">
          <circle cx="24" cy="52" r="13" {...line} strokeWidth="3.2" /><circle cx="24" cy="52" r="2.6" />
          <circle cx="94" cy="52" r="13" {...line} strokeWidth="3.2" /><circle cx="94" cy="52" r="2.6" />
          <path d="M9 47A15.5 15.5 0 0 1 37 43.5M80 46A15 15 0 0 1 108 45" {...line} strokeWidth="2.4" />
          <path d="M24 52 37 20M31 17.5 44 15" {...line} strokeWidth="3.2" />
          <path d="M38.5 22Q41 43 56 47" {...line} strokeWidth="5.5" />
          <path d="M56 31q1-6 8-5.5l28-.5q6 0 5 5l7 6-6 6-26 1-10-9.5z" />
          <rect x="52" y="41" width="21" height="12" rx="3.5" />
          <path d="M97 27h12M70 50l24 2" {...line} strokeWidth="2.6" />
          <path d="M62 55l24 2.5" {...line} strokeWidth="3.6" /><path d="M86 57.5 113 53" {...line} strokeWidth="6.4" />
          <g className="sen-dapno-lever"><path d="M62 47 73 37" {...line} strokeWidth="2.6" /><path d="M71 35.5l5 3" {...line} strokeWidth="3.4" /></g>
          <circle className="sen-dapno-light" cx="33" cy="24.5" r="4.4" fill={running ? light : "currentColor"} />
        </g>
        {[0, 1, 2].map((i) => <circle key={i} className="sen-dapno-puff" cx="119" cy="51" r="3.6" fill="currentColor" style={{ animationDelay: `${i * (running ? 0.22 : 0.13)}s` }} />)}
      </svg>
      <span>{running ? runningLabel : children}</span>
    </button>
  )
}
