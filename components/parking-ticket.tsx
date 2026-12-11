// ParkingTicket: a parking ticket. A slip of thin coloured paper with the lot's name, a hand-stamped number, a dotted line where the plate is written in pen, and a perforated stub. The stamp comes down again each time the number changes.
// From SenUI (https://senui.app/components/parking-ticket/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties } from "react"

const css = `
.sen-vexe-no { display: inline-block; transform: rotate(-4deg); animation: sen-vexe-down .42s cubic-bezier(.2, .9, .3, 1.25) both; }
@keyframes sen-vexe-down {
  0% { opacity: 0; transform: translateY(-.9em) scale(1.7) rotate(-13deg); }
  60% { opacity: 1; transform: scale(.93) rotate(-3deg); }
  100% { transform: rotate(-4deg); }
}
@media (prefers-reduced-motion: reduce) { .sen-vexe-no { animation: none; } }
`

/** The number as the numbering stamp prints it: 128 gives "0128". */
export const padNumber = (n: number | string, digits = 4) => String(n).padStart(digits, "0")

export type ParkingTicketProps = {
  /** The ticket number. Change it and the stamp comes down again. */
  number?: number | string
  /** The plate the attendant wrote down. Use a made-up one. */
  plate?: string
  /** Name of the lot, printed across the top. */
  lot?: string
  /** The big line under it. */
  title?: string
  /** The fee. */
  price?: string
  /** The small print. */
  note?: string
  /** Width in px. */
  width?: number
  /** Colour of the paper: these tickets are usually pink, yellow or pale green. */
  paper?: string
  /** Colour of the printing. */
  ink?: string
  /** Colour of the stamped number. */
  stamp?: string
  /** Colour of the pen. */
  pen?: string
  className?: string
  style?: CSSProperties
}

export function ParkingTicket({ number = 128, plate = "29-B1 123.45", lot = "Bãi xe Cô Ba", title = "Vé giữ xe", price = "5.000đ", note = "Mất vé không trả xe", width = 280, paper = "#f4cdd6", ink = "#27408b", stamp = "#b3201a", pen = "#1c2a6e", className, style }: ParkingTicketProps) {
  const id = `sen-vexe-${useId().replace(/[^a-z0-9]/gi, "")}`
  const no = padNumber(number), u = width / 100
  // Half circles bitten out of the right edge, where the slip was torn from the strip.
  const bite = `radial-gradient(circle at 100% 50%, #0000 ${1.1 * u}px, #000 ${1.1 * u + 0.5}px) 0 0 / 100% ${3.6 * u}px`
  const stamped: CSSProperties = { color: stamp, fontFamily: '"Courier New", Courier, monospace', fontWeight: 700, letterSpacing: ".06em", filter: `url(#${id})`, mixBlendMode: "multiply" }
  return (
    <div className={className} style={{ display: "inline-block", width, maxWidth: "100%", filter: "drop-shadow(0 5px 8px rgb(0 0 0 / .3))", ...style }}>
      <style href="sen-vexe" precedence="default">{css}</style>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
          {/* A numbering stamp never inks evenly: coarse noise takes bites out of the digits. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -8 5.4" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </svg>
      <div style={{ display: "grid", gridTemplateColumns: "20% auto 1fr", color: ink, fontFamily: '"Times New Roman", Times, serif', fontSize: 4.6 * u, lineHeight: 1.25, background: `repeating-linear-gradient(0deg, rgb(255 255 255 / .16) 0 1px, transparent 1px 3px), ${paper}`, WebkitMask: bite, mask: bite }}>
        {/* The stub that stays in the book, read sideways. */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.6em", writingMode: "vertical-rl", transform: "rotate(180deg)", fontSize: "0.82em" }}>
          <span style={{ letterSpacing: ".1em", textTransform: "uppercase" }}>Cuống vé</span>
          <span key={no} className="sen-vexe-no" style={{ ...stamped, fontSize: "1.25em" }}>{no}</span>
        </div>
        <div aria-hidden="true" style={{ width: 2 * u, background: `radial-gradient(circle, rgb(0 0 0 / .42) ${0.52 * u}px, transparent ${0.6 * u}px) center / 100% ${2.6 * u}px repeat-y` }} />
        <div style={{ padding: `${5 * u}px ${7 * u}px ${4.5 * u}px ${4 * u}px` }}>
          <div style={{ textAlign: "center", fontSize: "0.86em", fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase" }}>{lot}</div>
          <div style={{ textAlign: "center", fontSize: "1.9em", fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase", lineHeight: 1.15 }}>{title}</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "0.5em", marginTop: "0.25em" }}>
            <span>Số:</span>
            <span key={no} className="sen-vexe-no" style={{ ...stamped, fontSize: "2em", lineHeight: 1 }}>{no}</span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "0.4em", marginTop: "0.5em" }}>
            <span style={{ whiteSpace: "nowrap" }}>Biển số xe:</span>
            <span style={{ position: "relative", flex: 1, height: "1.3em", borderBottom: `1px dotted ${ink}` }}>
              <span style={{ position: "absolute", left: "2%", bottom: "-0.12em", whiteSpace: "nowrap", color: pen, font: `1.22em/1 "Segoe Script", "Bradley Hand", "Snell Roundhand", "Comic Sans MS", cursive`, transform: "rotate(-3deg)", transformOrigin: "0 100%" }}>{plate}</span>
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.6em", marginTop: "0.7em", fontSize: "0.8em" }}>
            <span style={{ fontStyle: "italic" }}>{note}</span>
            <b style={{ fontSize: "1.3em", whiteSpace: "nowrap" }}>{price}</b>
          </div>
        </div>
      </div>
    </div>
  )
}
