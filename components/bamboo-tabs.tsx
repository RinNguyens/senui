// BambooTabs: tabs as a t'rưng, the bamboo xylophone of the Central Highlands. Tubes of graded length hang on two cords; choosing one knocks it and it swings on the cords.
// From SenUI (https://senui.app/components/bamboo-tabs/), first published in vnlogos Studio. MIT.
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react"

const css = `
.sen-dan-trung-tube { transform-origin: 50% 50%; }
.sen-dan-trung-tube[data-hit] { animation: sen-dan-trung-knock .9s cubic-bezier(.3, .6, .4, 1) both; }
.sen-dan-trung-tab:hover .sen-dan-trung-tube { filter: brightness(1.08); }
@keyframes sen-dan-trung-knock {
  0% { transform: none; }
  9% { transform: translateY(5px) rotate(1.8deg); }
  26% { transform: translateY(-3px) rotate(-1.4deg); }
  45% { transform: translateY(2px) rotate(.9deg); }
  66% { transform: translateY(-1px) rotate(-.5deg); }
  100% { transform: none; }
}
@media (prefers-reduced-motion: reduce) { .sen-dan-trung-tube[data-hit] { animation: none; } }
`

export type BambooTabsProps = {
  /** The tab labels, from the longest tube at the top to the shortest. */
  tabs: string[]
  /** Controlled index of the chosen tab. Leave it out and the tabs keep their own. */
  value?: number
  /** Index chosen at the start when uncontrolled. */
  defaultValue?: number
  /** Called with the index of the tube that was knocked. */
  onChange?: (index: number) => void
  /** Height of a tube in px. */
  tube?: number
  /** Colour of dry bamboo. */
  color?: string
  /** Colour of the chosen tube. */
  accent?: string
  /** How much shorter the last tube is than the first, from 0 to 0.6. */
  taper?: number
  /** What a screen reader calls the set of tabs. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function BambooTabs({ tabs, value, defaultValue = 0, onChange, tube = 30, color = "#c9a55c", accent = "#e8c34a", taper = 0.4, ariaLabel = "Đàn t'rưng", className, style }: BambooTabsProps) {
  const [own, setOwn] = useState(defaultValue)
  // Which tube was knocked last and how many knocks so far: a new count restarts the swing.
  const [hit, setHit] = useState({ i: -1, n: 0 })
  const list = useRef<HTMLDivElement>(null)
  const at = value ?? own
  const n = tabs.length
  const widthOf = (i: number) => 1 - (n > 1 ? i / (n - 1) : 0) * taper
  // The cords pass through every tube a tenth of the way in from each end, so they close in as the tubes shorten.
  const cord = (i: number) => 50 - 40 * widthOf(i)
  const choose = (i: number) => { setOwn(i); setHit((h) => ({ i, n: h.n + 1 })); if (i !== at) onChange?.(i) }
  const key = (e: KeyboardEvent) => {
    const to = ({ ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: n - 1 } as Record<string, number | undefined>)[e.key]
    if (to === undefined || n === 0) return
    e.preventDefault()
    const i = (to + n) % n
    choose(i)
    list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[i].focus()
  }
  const gap = Math.round(tube * 0.28), edge = gap / (2 * (tube + gap))
  const top = cord(-0.5 - edge), bottom = cord(n - 0.5 + edge)
  return (
    <div className={className} style={{ position: "relative", width: "100%", maxWidth: 320, paddingTop: tube * 0.3, fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-dan-trung" precedence="default">{css}</style>
      {/* The pole the instrument hangs from. */}
      <div aria-hidden="true" style={{ position: "absolute", top: 0, left: 0, right: 0, height: tube * 0.3, borderRadius: tube, background: `linear-gradient(color-mix(in srgb, ${color} 60%, #3a2a14), color-mix(in srgb, ${color} 35%, #2a1c0c))` }} />
      <div ref={list} role="tablist" aria-label={ariaLabel} aria-orientation="vertical" onKeyDown={key} style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap, padding: `${gap}px 0` }}>
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
          <path d={`M${top} 0L${bottom} 100M${100 - top} 0L${100 - bottom} 100`} stroke={`color-mix(in srgb, ${color} 45%, #20140a)`} strokeWidth={2} vectorEffect="non-scaling-stroke" fill="none" />
        </svg>
        {tabs.map((label, i) => {
          const on = i === at
          const skin = on ? accent : color
          return (
            <button key={i} type="button" role="tab" aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => choose(i)} className="sen-dan-trung-tab"
              style={{ position: "relative", width: `${widthOf(i) * 100}%`, height: tube, padding: 0, border: 0, background: "none", font: "inherit", cursor: "pointer" }}>
              <span key={hit.i === i ? hit.n : 0} data-hit={hit.i === i && hit.n > 0 ? "" : undefined} className="sen-dan-trung-tube"
                style={{
                  position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 16%", color: "#2a1c0c", fontSize: tube * 0.44, fontWeight: on ? 700 : 500, whiteSpace: "nowrap", overflow: "hidden",
                  // A round tube lit from above, with a node ring near the closed end, and the open end pared away into a tongue.
                  background: `linear-gradient(90deg, transparent 0 7%, rgb(0 0 0 / .28) 7% 8%, transparent 8%), linear-gradient(color-mix(in srgb, ${skin} 70%, #fff) 0%, ${skin} 34%, color-mix(in srgb, ${skin} 62%, #3a2408) 100%)`,
                  clipPath: "polygon(0 12%, 1.5% 0, 86% 0, 100% 42%, 100% 58%, 86% 100%, 1.5% 100%, 0 88%)",
                  opacity: on ? 1 : 0.82, transition: "opacity .2s",
                }}>
                <i aria-hidden="true" style={{ position: "absolute", left: "10%", top: "50%", width: 4, height: 4, margin: -2, borderRadius: "50%", background: "#2a1c0c", opacity: 0.6 }} />
                <i aria-hidden="true" style={{ position: "absolute", left: "90%", top: "50%", width: 4, height: 4, margin: -2, borderRadius: "50%", background: "#2a1c0c", opacity: 0.6 }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
