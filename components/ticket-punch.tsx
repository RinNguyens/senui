// TicketPunch: a checkbox that punches a ticket. Checking it punches a round hole through the stub, the ticket jolts and the little disc of paper falls away.
// From SenUI (https://senui.app/components/ticket-punch/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-bamve { position: relative; display: inline-flex; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; line-height: 1.2; }
.sen-bamve input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 2; }
.sen-bamve input:disabled { cursor: not-allowed; }
.sen-bamve input:disabled + .sen-bamve-ticket { opacity: .55; }
.sen-bamve input:focus-visible + .sen-bamve-ticket { outline: 2px solid currentColor; outline-offset: 3px; border-radius: .2em; }
.sen-bamve-ticket { position: relative; display: inline-flex; filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / .35)); }
.sen-bamve-hit { animation: sen-bamve-hit .3s cubic-bezier(.2, .8, .3, 1); }
.sen-bamve-chad { position: absolute; left: 1.3em; top: 50%; width: .92em; height: .92em; border-radius: 50%; pointer-events: none; animation: sen-bamve-fall .85s cubic-bezier(.45, 0, .9, .55) both; }
@keyframes sen-bamve-hit { 0% { transform: none; } 25% { transform: translateY(.14em) rotate(-1.4deg) scale(.985); } 100% { transform: none; } }
@keyframes sen-bamve-fall {
  0% { transform: translate(-50%, -50%); opacity: 1; }
  70% { opacity: 1; }
  100% { transform: translate(calc(-50% + .7em), 3.4em) rotate(230deg) scaleX(.6); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .sen-bamve-hit { animation: none; } .sen-bamve-chad { display: none; } }
`

export type TicketPunchProps = {
  /** The line printed on the ticket: what is being ticked. */
  children: ReactNode
  /** Controlled state. Leave it out and the ticket keeps its own. */
  checked?: boolean
  /** Start punched. */
  defaultChecked?: boolean
  /** Called with the new state. */
  onChange?: (checked: boolean) => void
  /** The small heading printed above the line. */
  title?: string
  /** The serial number next to the heading. */
  serial?: string
  /** Font size in px; the whole ticket scales with it. */
  size?: number
  /** Colour of the paper. */
  paper?: string
  /** Colour of the print. */
  ink?: string
  /** Name of the checkbox in a form. */
  name?: string
  /** No punching. */
  disabled?: boolean
  className?: string
  style?: CSSProperties
}

export function TicketPunch({ children, checked, defaultChecked = false, onChange, title = "VÉ LƯỢT", serial = "No 004127", size = 16, paper = "#f5e6b6", ink = "#9c231c", name, disabled, className, style }: TicketPunchProps) {
  const [own, setOwn] = useState(defaultChecked)
  // Counts punches made by hand, so a ticket that starts punched does not drop a disc on first paint.
  const [punches, setPunches] = useState(0)
  const on = checked ?? own
  const flip = (next: boolean) => { setOwn(next); if (next) setPunches((n) => n + 1); onChange?.(next) }
  // The hole is a real hole: whatever is behind the ticket shows through.
  const hole = on ? "radial-gradient(circle at 1.3em 50%, transparent .46em, #000 .5em)" : undefined
  return (
    <label className={`sen-bamve${className ? ` ${className}` : ""}`} style={{ fontSize: size, color: ink, fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-bamve" precedence="default">{css}</style>
      <input type="checkbox" name={name} disabled={disabled} checked={on} onChange={(e) => flip(e.target.checked)} />
      <span className="sen-bamve-ticket">
        <span key={punches} className={punches > 0 && on ? "sen-bamve-hit" : undefined}
          style={{ display: "inline-flex", alignItems: "stretch", borderRadius: ".16em", background: `repeating-linear-gradient(118deg, color-mix(in srgb, ${ink} 7%, transparent) 0 1px, transparent 1px .38em), ${paper}`, WebkitMaskImage: hole, maskImage: hole }}>
          {/* The stub: the dashed circle says "punch here", the dashed edge is the perforation. */}
          <span aria-hidden="true" style={{ position: "relative", width: "2.6em", flex: "none", borderRight: `.09em dashed color-mix(in srgb, ${ink} 55%, transparent)` }}>
            {!on && <span style={{ position: "absolute", left: "50%", top: "50%", width: "1em", height: "1em", transform: "translate(-50%, -50%)", boxSizing: "border-box", borderRadius: "50%", border: `.09em dashed color-mix(in srgb, ${ink} 70%, transparent)` }} />}
          </span>
          <span style={{ display: "grid", gap: ".12em", padding: ".5em .95em .55em .8em", textAlign: "left" }}>
            <span aria-hidden="true" style={{ display: "flex", gap: ".9em", justifyContent: "space-between", fontSize: ".58em", fontWeight: 700, letterSpacing: ".1em", opacity: 0.8, whiteSpace: "nowrap" }}>
              <span>{title}</span><span style={{ fontFamily: "ui-monospace, monospace", letterSpacing: ".04em" }}>{serial}</span>
            </span>
            <span style={{ fontWeight: 600, color: "#2a1d16" }}>{children}</span>
          </span>
        </span>
        {punches > 0 && on && <span key={punches} aria-hidden="true" className="sen-bamve-chad" style={{ background: paper }} />}
      </span>
    </label>
  )
}
