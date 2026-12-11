// NoticeBoard: a neighbourhood notice board (bảng tin). Each child is pinned up as a sheet of paper at a slight angle; under the pointer a sheet swings on its pin and lifts off the board.
// From SenUI (https://senui.app/components/notice-board/), first published in vnlogos Studio. MIT.
import { Children, type CSSProperties, type ReactNode } from "react"

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const css = `
.sen-bang-tin-note { position: relative; transform-origin: 50% .7em; transform: rotate(var(--sen-bt-a)); transition: transform .35s cubic-bezier(.3, 1.4, .5, 1), box-shadow .3s ease; box-shadow: 0 1px 1px rgb(0 0 0 / .25), 0 .3em .5em -.2em rgb(0 0 0 / .45); }
.sen-bang-tin-note:hover, .sen-bang-tin-note:focus-within { z-index: 2; transform: perspective(40em) rotate(calc(var(--sen-bt-a) * -.35)) rotateX(13deg) scale(1.05); box-shadow: 0 1px 1px rgb(0 0 0 / .2), 0 1.6em 1.6em -.7em rgb(0 0 0 / .55); }
.sen-bang-tin-pin { position: absolute; left: 50%; top: .35em; width: .8em; height: .8em; margin-left: -.4em; border-radius: 50%; background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / .75) 0 12%, transparent 30%), var(--sen-bt-pin); box-shadow: .12em .22em .18em rgb(0 0 0 / .45), inset -.06em -.1em .12em rgb(0 0 0 / .3); }
@media (prefers-reduced-motion: reduce) { .sen-bang-tin-note { transition: none; } }
`

const PAPERS = ["#fffdf5", "#fff3b8", "#fde2e2", "#dff0ff", "#e6f5d8"]
const PINS = ["#d8321f", "#1f6fd8", "#e2a713", "#1c8a4b"]

export type NoticeBoardProps = {
  /** The notices. Each child becomes one pinned sheet. */
  children: ReactNode
  /** The words on the red header. Pass "" for a board without one. */
  title?: string
  /** Width of a sheet: px or any CSS length. */
  noteWidth?: number | string
  /** The most a sheet leans, in degrees. */
  tilt?: number
  /** A different seed pins the sheets differently. */
  seed?: number
  /** Colour of the felt. */
  board?: string
  /** Colour of the wooden frame. */
  frame?: string
  /** Colour of the header. */
  accent?: string
  /** Colours of the sheets, used in a shuffled order. */
  papers?: string[]
  className?: string
  style?: CSSProperties
}

export function NoticeBoard({ children, title = "BẢNG TIN", noteWidth = 150, tilt = 4, seed = 2, board = "#2f5f49", frame = "#7b4b27", accent = "#c8201a", papers = PAPERS, className, style }: NoticeBoardProps) {
  const rand = rng(seed)
  const notes = Children.toArray(children)
  // Everything is sized in em, so the board scales with its font size.
  return (
    <div className={className} style={{ position: "relative", boxSizing: "border-box", width: "100%", padding: ".75em", borderRadius: ".4em", background: `linear-gradient(135deg, color-mix(in srgb, ${frame} 82%, #fff), ${frame} 40%, color-mix(in srgb, ${frame} 75%, #000))`, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / .35), inset 0 1px 0 1px rgb(255 255 255 / .18), 0 1em 2em -1.2em rgb(0 0 0 / .6)", color: "#2a241c", textAlign: "left", ...style }}>
      <style href="sen-bang-tin" precedence="default">{css}</style>
      <div style={{ borderRadius: ".15em", background: `radial-gradient(rgb(255 255 255 / .07) 1px, transparent 1.5px) 0 0 / 5px 5px, radial-gradient(rgb(0 0 0 / .12) 1px, transparent 1.5px) 2px 3px / 7px 7px, ${board}`, boxShadow: "inset 0 .25em .6em rgb(0 0 0 / .5)" }}>
        {title !== "" && (
          <div style={{ display: "flex", justifyContent: "center", paddingTop: ".7em" }}>
            <div style={{ padding: ".3em 1.4em", borderRadius: ".2em", background: accent, color: "#ffe24a", boxShadow: "0 .15em .3em rgb(0 0 0 / .4), inset 0 0 0 .12em rgb(255 226 74 / .7)", fontFamily: '"Arial Black", "Helvetica Neue", Arial, system-ui, sans-serif', fontSize: "1.15em", fontWeight: 900, letterSpacing: ".16em", lineHeight: 1.3, whiteSpace: "nowrap" }}>{title}</div>
          </div>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "flex-start", gap: "1.1em 1.3em", padding: "1.2em 1.2em 1.6em" }}>
          {notes.map((note, i) => {
            const lean = (rand() * 2 - 1) * tilt, drop = rand() * 0.9, paper = papers[Math.floor(rand() * papers.length)], pin = PINS[Math.floor(rand() * PINS.length)]
            return (
              <div key={i} className="sen-bang-tin-note" style={{ "--sen-bt-a": `${lean.toFixed(2)}deg`, "--sen-bt-pin": pin, boxSizing: "border-box", width: noteWidth, maxWidth: "100%", marginTop: `${drop.toFixed(2)}em`, padding: "1.5em .9em .9em", background: `linear-gradient(rgb(0 0 0 / .05), transparent 1.6em), ${paper}` } as CSSProperties}>
                <span aria-hidden="true" className="sen-bang-tin-pin" />
                {note}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
