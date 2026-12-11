// QueueBoard: the queue board of a bank or a hospital. When the number changes it flips over, the row blinks three times, the last few calls drop into the list below and a line scrolls past: "Xin mời khách hàng có số thứ tự 045 đến quầy số 3".
// From SenUI (https://senui.app/components/queue-board/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

const css = `
.sen-so-thu-tu-in { animation: sen-so-thu-tu-in .42s cubic-bezier(.2, .9, .35, 1.15) .16s both; transform-origin: 50% 50%; backface-visibility: hidden; }
.sen-so-thu-tu-out { animation: sen-so-thu-tu-out .2s ease-in both; transform-origin: 50% 50%; }
.sen-so-thu-tu-blink { animation: sen-so-thu-tu-blink 1.7s steps(1) .6s both; }
.sen-so-thu-tu-row { animation: sen-so-thu-tu-row .45s ease-out both; }
.sen-so-thu-tu-run { display: inline-block; padding-left: 100%; white-space: nowrap; animation: sen-so-thu-tu-run var(--sen-so-thu-tu-s) linear infinite; }
@keyframes sen-so-thu-tu-in { from { transform: perspective(400px) rotateX(-90deg); opacity: .2; } }
@keyframes sen-so-thu-tu-out { to { transform: perspective(400px) rotateX(90deg); opacity: .2; } }
/* An LED board blinks by switching the lamps off and on, not by fading. */
@keyframes sen-so-thu-tu-blink { 0%, 33%, 66% { opacity: 1; } 16%, 50%, 83% { opacity: .12; } }
@keyframes sen-so-thu-tu-row { from { transform: translateY(-60%); opacity: 0; } }
@keyframes sen-so-thu-tu-run { to { transform: translateX(-100%); } }
@media (prefers-reduced-motion: reduce) {
  .sen-so-thu-tu-in, .sen-so-thu-tu-blink, .sen-so-thu-tu-row { animation: none; }
  .sen-so-thu-tu-out { display: none; }
  .sen-so-thu-tu-run { animation: none; padding-left: 0; }
}
`

/** One call on the board. */
export type QueueBoardCall = { number: number; counter: number | string }
/** A plausible list of the calls before this one, newest first, for the board to show before any real history exists. */
export function earlierCalls(number: number, counter: number | string, count: number): QueueBoardCall[] {
  const c = typeof counter === "number" ? counter : 0
  return Array.from({ length: Math.max(0, Math.min(count, number - 1)) }, (_, i) => ({
    number: number - i - 1,
    // Counters free up in no fixed order, so the earlier calls hop between them.
    counter: typeof counter === "number" ? ((c + i * 2) % 5) + 1 : counter,
  }))
}

export type QueueBoardProps = {
  /** The number being called now. */
  number: number
  /** The counter (quầy) or room it is called to. */
  counter: number | string
  /** Digits the number is padded to: 45 shows as 045. */
  digits?: number
  /** How many earlier calls are listed under the current one. */
  history?: number
  /** The earlier calls to start with, newest first. Leave it out and the board makes up the few before `number`. */
  recent?: QueueBoardCall[]
  /** Header over the number column. */
  numberLabel?: string
  /** Header over the counter column. */
  counterLabel?: string
  /** The scrolling line under the board. {number} and {counter} are filled in. An empty string hides it. */
  message?: string
  /** Colour of the LEDs. */
  color?: string
  /** Colour of the header strip. */
  accent?: string
  /** Colour of the board behind them. */
  board?: string
  /** The widest it grows, in px. It shrinks with its container. */
  width?: number
  className?: string
  style?: CSSProperties
}

export function QueueBoard({ number, counter, digits = 3, history = 3, recent, numberLabel = "MỜI SỐ", counterLabel = "ĐẾN QUẦY", message = "Xin mời khách hàng có số thứ tự {number} đến quầy số {counter}", color = "#ff3b26", accent = "#1c3f8f", board = "#0c0b0a", width = 320, className, style }: QueueBoardProps) {
  // The board remembers what it showed: when the props move on, the old call goes to the top of the list.
  const [now, setNow] = useState(() => ({ number, counter, past: recent ?? earlierCalls(number, counter, 8), tick: 0 }))
  if (now.number !== number || now.counter !== counter) {
    setNow({ number, counter, past: [{ number: now.number, counter: now.counter }, ...now.past].slice(0, 8), tick: now.tick + 1 })
  }
  const pad = (n: number) => String(n).padStart(digits, "0")
  const said = message.replace("{number}", pad(number)).replace("{counter}", String(counter))
  const glow = `0 0 .06em ${color}, 0 0 .28em color-mix(in srgb, ${color} 55%, transparent)`
  const led: CSSProperties = { color, textShadow: glow, fontFamily: "ui-monospace, Menlo, Consolas, monospace", fontWeight: 800, fontVariantNumeric: "tabular-nums", letterSpacing: ".04em", lineHeight: 1 }
  const cols: CSSProperties = { display: "grid", gridTemplateColumns: "1.5fr auto 1fr", alignItems: "center", justifyItems: "center" }
  const prev = now.past[0] as QueueBoardCall | undefined
  const big = (n: number, c: number | string, cls: string, extra?: CSSProperties) => (
    <span className={cls} style={{ ...cols, gridArea: "1 / 1", width: "100%", ...extra }}>
      <span>{pad(n)}</span><span style={{ fontSize: "45%", opacity: 0.8 }}>▸</span><span>{c}</span>
    </span>
  )
  return (
    <div className={className} style={{ position: "relative", width: "100%", maxWidth: width, containerType: "inline-size", fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-so-thu-tu" precedence="default">{css}</style>
      <span aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" }}>{said}</span>
      <div aria-hidden="true" style={{ position: "relative", padding: "3cqw", borderRadius: "2.4cqw", background: "linear-gradient(170deg, #4a4845, #232220 40%, #2e2d2a)", boxShadow: "inset 0 .4cqw 0 rgb(255 255 255 / .14), 0 4cqw 7cqw -4cqw rgb(0 0 0 / .7)" }}>
        <div style={{ ...cols, padding: "1.6cqw 0", marginBottom: "1.6cqw", borderRadius: "1.2cqw", background: accent, color: "#fff", fontSize: "3.6cqw", fontWeight: 800, letterSpacing: ".08em" }}>
          <span>{numberLabel}</span><span /><span>{counterLabel}</span>
        </div>
        <div style={{ position: "relative", overflow: "hidden", padding: "2.6cqw 0 1.8cqw", borderRadius: "1.2cqw", background: board, boxShadow: "inset 0 0 3cqw rgb(0 0 0 / .9)" }}>
          <div key={now.tick} className="sen-so-thu-tu-blink" style={{ ...led, display: "grid", fontSize: "19cqw", paddingBottom: "2cqw", borderBottom: `1px solid color-mix(in srgb, ${color} 25%, transparent)` }}>
            {now.tick > 0 && prev && big(prev.number, prev.counter, "sen-so-thu-tu-out")}
            {big(number, counter, "sen-so-thu-tu-in")}
          </div>
          {now.past.slice(0, history).map((c, i) => (
            <div key={`${now.tick}-${i}`} className={i === 0 ? "sen-so-thu-tu-row" : undefined} style={{ ...led, ...cols, fontSize: "7.6cqw", padding: "1.3cqw 0", opacity: 0.62 - i * 0.12, textShadow: "none" }}>
              <span>{pad(c.number)}</span><span style={{ fontSize: "60%" }}>▸</span><span>{c.counter}</span>
            </div>
          ))}
          {/* The lamps are a grid of dots: a dark mesh with round holes over everything lit. */}
          <span style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(circle, transparent 48%, color-mix(in srgb, ${board} 70%, transparent) 62%) 0 0 / .9cqw .9cqw` }} />
        </div>
        {message && (
          <div style={{ marginTop: "1.6cqw", padding: "1.2cqw 0", overflow: "hidden", borderRadius: "1cqw", background: board, fontSize: "4cqw", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            <span key={said} className="sen-so-thu-tu-run" style={{ ...led, fontWeight: 700, letterSpacing: ".02em", "--sen-so-thu-tu-s": `${Math.max(6, said.length * 0.2)}s` } as CSSProperties}>{said}</span>
          </div>
        )}
      </div>
    </div>
  )
}
