// TrainTicket: a train ticket card. Two stations, the train number, carriage and seat, date and time, a tear-off stub with a barcode, and the hole the conductor punches through it.
// From SenUI (https://senui.app/components/train-ticket/), first published in vnlogos Studio. MIT.
import { type CSSProperties } from "react"

// The notches at the tear line and the punched hole are cut with masks, so whatever is behind the
// ticket really shows through. The hole's radius is a registered property so it can snap open.
const NOTCH = "radial-gradient(circle .62em at 72% 0, #0000 97%, #000), radial-gradient(circle .62em at 72% 100%, #0000 97%, #000)"
const HOLE = "radial-gradient(circle var(--sen-ve-tau-r) at 64% calc(100% - 1.75em), #0000 96%, #000)"
const css = `
@property --sen-ve-tau-r { syntax: "<length>"; inherits: false; initial-value: 0px; }
.sen-ve-tau-paper { -webkit-mask: ${NOTCH}, ${HOLE}; mask: ${NOTCH}, ${HOLE}; -webkit-mask-composite: source-in; mask-composite: intersect; transition: --sen-ve-tau-r .2s cubic-bezier(.3, 1.8, .5, 1); }
.sen-ve-tau-paper[data-punched] { --sen-ve-tau-r: .8em; }
@media (prefers-reduced-motion: reduce) { .sen-ve-tau-paper { transition: none; } }
`

/** Bars for a string, as a CSS gradient: the same text always prints the same barcode. */
export function barcode(text: string, ink = "#000") {
  const stops: string[] = []
  let h = 2166136261, x = 0
  for (let i = 0; x < 100; i++) {
    h = Math.imul(h ^ (text.charCodeAt(i % Math.max(1, text.length)) || 7), 16777619) >>> 0
    const bar = 1 + (h % 4), gap = 1 + ((h >>> 5) % 3)
    stops.push(`${ink} ${x}% ${x + bar}%`, `#0000 ${x + bar}% ${x + bar + gap}%`)
    x += bar + gap
  }
  return `linear-gradient(90deg, ${stops.join(", ")})`
}

export type TrainTicketProps = {
  /** Departure station. */
  from?: string
  /** Arrival station. */
  to?: string
  /** Train number. */
  train?: string
  /** Carriage (toa). */
  carriage?: string
  /** Seat or berth (chỗ). */
  seat?: string
  /** Date of travel, already formatted. */
  date?: string
  /** Departure time, already formatted. */
  time?: string
  /** The kind of seat, printed along the bottom. */
  seatClass?: string
  /** Punch the conductor's hole through the ticket. */
  punched?: boolean
  /** Widest it gets, in px. It shrinks with its container and the type scales with it. */
  width?: number
  /** Colour of the header band and the train number. */
  accent?: string
  /** Colour of the paper. */
  paper?: string
  /** Colour of the print. */
  ink?: string
  className?: string
  style?: CSSProperties
}

export function TrainTicket({ from = "Hà Nội", to = "Sài Gòn", train = "SE1", carriage = "5", seat = "24", date = "12/02/2027", time = "21:10", seatClass = "Nằm mềm điều hoà", punched = false, width = 380, accent = "#1d5c8a", paper = "#f6efe0", ink = "#22303f", className, style }: TrainTicketProps) {
  const label: CSSProperties = { display: "block", fontSize: ".62em", letterSpacing: ".08em", textTransform: "uppercase", opacity: 0.6, whiteSpace: "nowrap" }
  const value: CSSProperties = { display: "block", fontWeight: 700, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }
  const station: CSSProperties = { fontSize: "1.45em", fontWeight: 800, letterSpacing: "-.02em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
  const field = (name: string, text: string) => <span><span style={label}>{name}</span><span style={value}>{text}</span></span>
  return (
    <div className={className} style={{ width: "100%", maxWidth: width, containerType: "inline-size", filter: "drop-shadow(0 6px 10px rgb(0 0 0 / .28))", ...style }}>
      <style href="sen-ve-tau" precedence="default">{css}</style>
      <div className="sen-ve-tau-paper" data-punched={punched || undefined}
        style={{ display: "grid", gridTemplateColumns: "72% 28%", fontSize: "clamp(8.5px, 3.9cqw, 16px)", lineHeight: 1.25, fontFamily: "system-ui, sans-serif", color: ink, borderRadius: ".5em", background: `repeating-linear-gradient(115deg, color-mix(in srgb, ${accent} 8%, transparent) 0 1px, transparent 1px 7px), ${paper}` }}>
        <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", padding: ".5em 1.1em", background: accent, color: paper, fontSize: ".66em", fontWeight: 700, letterSpacing: ".14em" }}>
          <span>THẺ LÊN TÀU HỎA</span><span style={{ opacity: 0.7 }}>BOARDING PASS</span>
        </div>
        <div style={{ minWidth: 0, padding: ".9em 1.1em .8em", display: "grid", gap: ".75em" }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)", alignItems: "end", gap: ".6em" }}>
            <span style={{ minWidth: 0 }}><span style={label}>Ga đi</span><span style={{ ...station, display: "block" }}>{from}</span></span>
            {/* The line between the stations, with an arrowhead. */}
            <span aria-hidden="true" style={{ position: "relative", width: "2.2em", height: "1.8em" }}>
              <span style={{ position: "absolute", left: 0, right: 0, top: "50%", borderTop: `1.5px solid ${accent}` }} />
              <span style={{ position: "absolute", right: 0, top: "50%", width: ".5em", height: ".5em", borderTop: `1.5px solid ${accent}`, borderRight: `1.5px solid ${accent}`, transform: "translateY(calc(-50% + .75px)) rotate(45deg)" }} />
            </span>
            <span style={{ minWidth: 0, textAlign: "right" }}><span style={label}>Ga đến</span><span style={{ ...station, display: "block" }}>{to}</span></span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: ".6em", paddingTop: ".6em", borderTop: `1px solid color-mix(in srgb, ${ink} 18%, transparent)` }}>
            {field("Ngày đi", date)}{field("Giờ đi", time)}{field("Toa", carriage)}{field("Chỗ", seat)}
          </div>
          {/* Kept to the left: the punch goes through the right of this row. */}
          <span style={{ maxWidth: "72%" }}><span style={label}>Loại chỗ</span><span style={{ ...value, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" }}>{seatClass}</span></span>
        </div>
        <div style={{ minWidth: 0, padding: ".9em .7em .8em", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: ".5em", textAlign: "center", borderLeft: `1px dashed color-mix(in srgb, ${ink} 45%, transparent)` }}>
          <span><span style={label}>Tàu</span><span style={{ display: "block", fontSize: "1.5em", fontWeight: 800, color: accent, lineHeight: 1.1 }}>{train}</span></span>
          <span style={{ fontSize: ".78em", fontWeight: 600, whiteSpace: "nowrap" }}>Toa {carriage} · Chỗ {seat}</span>
          <span aria-hidden="true">
            <span style={{ display: "block", height: "2.1em", background: barcode(`${train}${carriage}${seat}${date}${time}`, ink) }} />
            <span style={{ display: "block", marginTop: ".3em", fontSize: ".5em", letterSpacing: ".2em", fontFamily: "ui-monospace, monospace", opacity: 0.7 }}>0000 {train} 0000</span>
          </span>
        </div>
      </div>
    </div>
  )
}
