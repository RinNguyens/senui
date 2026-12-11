// BalanceToggle: an account balance with the eye button of a banking app. Press it and each digit rolls over into a dot, one after another; press again and the number rolls back.
// From SenUI (https://senui.app/components/balance-toggle/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each stay one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [...s]
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}


/** 12500000 → "12.500.000". */
export const groupDigits = (n: number, separator = ".") => Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, separator)

const css = `
.sen-so-du-col { display: inline-block; height: 1.15em; overflow: hidden; vertical-align: bottom; }
.sen-so-du-roll { display: flex; flex-direction: column; transition: transform .42s cubic-bezier(.3, .9, .3, 1.12); transition-delay: calc(var(--sen-sd-i) * 34ms); }
.sen-so-du-roll > span { height: 1.15em; line-height: 1.15em; text-align: center; }
.sen-so-du[data-hidden] .sen-so-du-roll { transform: translateY(-50%); }
.sen-so-du-sep { display: inline-block; overflow: hidden; vertical-align: bottom; max-width: .5em; transition: max-width .3s ease, opacity .2s ease; transition-delay: calc(var(--sen-sd-i) * 34ms); }
.sen-so-du[data-hidden] .sen-so-du-sep { max-width: 0; opacity: 0; }
.sen-so-du-eye { display: grid; place-items: center; flex: none; width: 1.7em; height: 1.7em; padding: 0; border: 0; border-radius: 50%; background: none; color: inherit; font: inherit; cursor: pointer; opacity: .65; transition: opacity .15s, background .15s; }
.sen-so-du-eye:hover { opacity: 1; background: color-mix(in srgb, currentColor 10%, transparent); }
.sen-so-du-lid { transform-origin: 50% 50%; transition: transform .25s ease; }
.sen-so-du[data-hidden] .sen-so-du-lid { transform: scaleY(.12); }
.sen-so-du-slash { stroke-dasharray: 22; stroke-dashoffset: 22; transition: stroke-dashoffset .25s ease; }
.sen-so-du[data-hidden] .sen-so-du-slash { stroke-dashoffset: 0; }
@media (prefers-reduced-motion: reduce) { .sen-so-du-roll, .sen-so-du-sep, .sen-so-du-lid, .sen-so-du-slash { transition: none; } }
`

export type BalanceToggleProps = {
  /** The balance, in whole units of the currency. */
  amount: number
  /** What is written after the number. */
  currency?: string
  /** The small line above the number. Pass "" for none. */
  label?: string
  /** Controlled state. Leave it out and the component keeps its own. */
  hidden?: boolean
  /** Start with the balance hidden, as banking apps do. */
  defaultHidden?: boolean
  /** Called when the eye is pressed. */
  onHiddenChange?: (hidden: boolean) => void
  /** Font size of the number in px. */
  size?: number
  /** Thousands separator. */
  separator?: string
  /** Colour of the text and the eye. Defaults to the text colour around it. */
  color?: string
  /** What a screen reader says for the eye when the balance is shown. */
  hideLabel?: string
  /** What a screen reader says for the eye when the balance is hidden. */
  showLabel?: string
  /** What a screen reader reads in place of the number while it is hidden. */
  maskedLabel?: string
  className?: string
  style?: CSSProperties
}

export function BalanceToggle({ amount, currency = "đ", label = "Số dư khả dụng", hidden, defaultHidden = false, onHiddenChange, size = 34, separator = ".", color = "currentColor", hideLabel = "Ẩn số dư", showLabel = "Hiện số dư", maskedLabel = "Số dư đang ẩn", className, style }: BalanceToggleProps) {
  const [own, setOwn] = useState(defaultHidden)
  const isHidden = hidden ?? own
  const toggle = () => { setOwn(!isHidden); onHiddenChange?.(!isHidden) }
  const text = (amount < 0 ? "−" : "") + groupDigits(amount, separator)
  const chars = graphemes(text)
  // Hiding rolls from the last digit to the first, showing rolls back the other way, like a counter.
  const order = (i: number) => (isHidden ? chars.length - 1 - i : i)
  return (
    <div className={`sen-so-du${className ? ` ${className}` : ""}`} data-hidden={isHidden || undefined} style={{ display: "inline-block", color, fontFamily: "system-ui, sans-serif", textAlign: "left", ...style }}>
      <style href="sen-so-du" precedence="default">{css}</style>
      {label !== "" && <div style={{ marginBottom: size * 0.12, fontSize: Math.max(11, size * 0.36), opacity: 0.65 }}>{label}</div>}
      <div style={{ display: "flex", alignItems: "center", gap: size * 0.3, fontSize: size }}>
        <span style={{ fontWeight: 700, letterSpacing: "-.01em", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
          {/* The real number is for screen readers only while it shows; the rolling columns are decoration. */}
          <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{isHidden ? maskedLabel : `${text} ${currency}`}</span>
          <span aria-hidden="true">
            {chars.map((ch, i) => /\d/.test(ch) ? (
              <span key={i} className="sen-so-du-col" style={{ "--sen-sd-i": order(i), width: ".62em" } as CSSProperties}>
                <span className="sen-so-du-roll">
                  <span>{ch}</span>
                  <span><span style={{ display: "inline-block", width: ".3em", height: ".3em", borderRadius: "50%", background: "currentColor", verticalAlign: "middle", marginTop: "-.12em" }} /></span>
                </span>
              </span>
            ) : (
              <span key={i} className="sen-so-du-sep" style={{ "--sen-sd-i": order(i) } as CSSProperties}>{ch}</span>
            ))}
            <span style={{ marginLeft: ".28em", fontSize: ".6em", fontWeight: 600, opacity: 0.7 }}>{currency}</span>
          </span>
        </span>
        <button type="button" className="sen-so-du-eye" aria-pressed={isHidden} aria-label={isHidden ? showLabel : hideLabel} onClick={toggle} style={{ fontSize: Math.max(14, size * 0.6) }}>
          <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <g className="sen-so-du-lid">
              <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
              <circle cx="12" cy="12" r="3" />
            </g>
            <path className="sen-so-du-slash" d="M5 4.5 19 19.5" />
          </svg>
        </button>
      </div>
    </div>
  )
}
