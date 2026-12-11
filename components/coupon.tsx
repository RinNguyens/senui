// Coupon: a paper coupon with a clipped corner and a perforated stub. Click the perforation, or drag along it, and the stub tears off and falls away: the coupon is redeemed.
// From SenUI (https://senui.app/components/coupon/), first published in vnlogos Studio. MIT.
import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"

const css = `
.sen-tem-phieu-stub { transition: transform .22s ease-out; transform-origin: 0 100%; }
.sen-tem-phieu-stub[data-torn] { transition: transform .7s cubic-bezier(.45, 0, .85, .5), opacity .7s ease-in .1s; transform: translate(34%, 70%) rotate(26deg) !important; opacity: 0; pointer-events: none; }
.sen-tem-phieu-line { position: absolute; top: 0; bottom: 0; width: 26px; margin-left: -13px; padding: 0; border: 0; background: none; cursor: grab; touch-action: none; z-index: 2; border-radius: 4px; }
.sen-tem-phieu-line:active { cursor: grabbing; }
.sen-tem-phieu-line:disabled { cursor: default; pointer-events: none; }
.sen-tem-phieu-line:disabled::after { display: none; }
.sen-tem-phieu-line::after { content: ""; position: absolute; top: 8%; bottom: 8%; left: 50%; border-left: 1.5px dashed currentColor; opacity: 0; transition: opacity .15s; }
.sen-tem-phieu-line:hover::after, .sen-tem-phieu-line:focus-visible::after { opacity: .7; }
.sen-tem-phieu-used { opacity: 0; transform: rotate(-9deg) scale(1.5); transition: opacity .2s ease-out .35s, transform .3s cubic-bezier(.2, .9, .3, 1.25) .35s; }
.sen-tem-phieu-used[data-on] { opacity: .85; transform: rotate(-9deg) scale(1); }
@media (prefers-reduced-motion: reduce) { .sen-tem-phieu-stub, .sen-tem-phieu-stub[data-torn], .sen-tem-phieu-used { transition: none; } }
`

export type CouponProps = {
  /** The coupon itself: what it is worth, what it is for. */
  children: ReactNode
  /** What is printed on the stub: a number, a code. */
  stub?: ReactNode
  /** Width in px. */
  width?: number
  /** Height in px. */
  height?: number
  /** Share of the width taken by the stub, 0.15 to 0.45. */
  stubSize?: number
  /** Colour of the paper. */
  paper?: string
  /** Colour of the print and the borders. */
  ink?: string
  /** The red word stamped on the coupon once the stub is gone. Pass "" for none. */
  usedLabel?: string
  /** Controlled state. Leave it out and the coupon keeps its own. */
  torn?: boolean
  /** Start with the stub already torn off. */
  defaultTorn?: boolean
  /** Called once, when the stub comes off. */
  onTear?: () => void
  /** What a screen reader says for the perforation. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function Coupon({ children, stub, width = 320, height = 140, stubSize = 0.26, paper = "#f1e6c8", ink = "#7c2a1d", usedLabel = "ĐÃ DÙNG", torn, defaultTorn = false, onTear, ariaLabel = "Xé cuống phiếu", className, style }: CouponProps) {
  const [own, setOwn] = useState(defaultTorn)
  const [pull, setPull] = useState(0)
  const drag = useRef<{ y: number; moved: boolean } | null>(null)
  const isTorn = torn ?? own
  const tear = () => { if (isTorn) return; setPull(0); setOwn(true); onTear?.() }

  const down = (e: ReactPointerEvent<HTMLButtonElement>) => { if (isTorn) return; drag.current = { y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    const far = Math.abs(e.clientY - d.y)
    if (far > 4) d.moved = true
    setPull(Math.min(1, far / (height * 0.7)))
  }
  // A long enough drag tears it; a short one lets the paper spring back.
  const up = () => { if (drag.current?.moved) { if (pull > 0.6) tear(); else setPull(0) } }
  // detail is 0 when the click comes from the keyboard, which never drags.
  const click = (detail: number) => { const d = drag.current; drag.current = null; if (detail === 0 || !d?.moved) tear() }

  const cut = Math.round(height * 0.16), hole = 5, pitch = 12
  const sw = Math.round(width * Math.min(0.45, Math.max(0.15, stubSize)))
  // Half of each punched hole belongs to each side, so the edge stays scalloped after the tear.
  const bites = (side: "left" | "right") => `radial-gradient(circle at ${side === "right" ? "100%" : "0"} 50%, #0000 ${hole - 0.5}px, #000 ${hole}px) 0 ${(height % pitch) / 2}px / 100% ${pitch}px repeat-y`
  const piece: CSSProperties = { position: "absolute", top: 0, bottom: 0, boxSizing: "border-box", background: `radial-gradient(120% 90% at 30% 20%, rgb(255 255 255 / .35), transparent 60%), ${paper}`, color: ink }
  const inner: CSSProperties = { position: "absolute", inset: 7, border: `1.5px solid ${ink}`, outline: `1px solid color-mix(in srgb, ${ink} 45%, transparent)`, outlineOffset: -5 }
  return (
    <div className={className} style={{ position: "relative", width, height, fontFamily: 'Georgia, "Times New Roman", serif', filter: "drop-shadow(0 6px 10px rgb(0 0 0 / .28))", ...style }}>
      <style href="sen-tem-phieu" precedence="default">{css}</style>
      <div style={{ ...piece, left: 0, right: sw, mask: bites("right"), WebkitMask: bites("right"), clipPath: `polygon(${cut}px 0, 100% 0, 100% 100%, 0 100%, 0 ${cut}px)` }}>
        <span aria-hidden="true" style={{ ...inner, right: 12, clipPath: `polygon(${cut - 3}px 0, 100% 0, 100% 100%, 0 100%, 0 ${cut - 3}px)` }} />
        {/* The rule that closes the frame across the clipped corner. */}
        <span aria-hidden="true" style={{ position: "absolute", left: 7, top: 7, width: cut - 3, height: cut - 3, background: `linear-gradient(to bottom right, #0000 calc(50% - 1px), ${ink} calc(50% - 1px), ${ink} calc(50% + 1px), #0000 calc(50% + 1px))` }} />
        <div style={{ position: "absolute", inset: "14px 22px 14px 18px", display: "grid", alignContent: "center" }}>{children}</div>
        {usedLabel !== "" && (
          <span className="sen-tem-phieu-used" data-on={isTorn || undefined} aria-hidden={!isTorn} style={{ position: "absolute", right: "10%", bottom: "12%", padding: "2px 8px", border: "2px solid #c8231c", borderRadius: 3, color: "#c8231c", font: `800 ${Math.max(11, height * 0.11)}px/1.3 "Arial Narrow", Arial, sans-serif`, letterSpacing: ".08em", mixBlendMode: "multiply" }}>{usedLabel}</span>
        )}
      </div>
      <div className="sen-tem-phieu-stub" data-torn={isTorn || undefined} style={{ ...piece, right: 0, width: sw, mask: bites("left"), WebkitMask: bites("left"), transform: `rotate(${pull * 9}deg)` }}>
        <span aria-hidden="true" style={{ ...inner, left: 12 }} />
        <div style={{ position: "absolute", inset: "14px 14px 14px 20px", display: "grid", placeItems: "center", textAlign: "center" }}>{stub}</div>
      </div>
      <button type="button" className="sen-tem-phieu-line" aria-label={ariaLabel} aria-pressed={isTorn} disabled={isTorn} onClick={(e) => click(e.detail)} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setPull(0) }}
        style={{ left: width - sw, color: ink }} />
    </div>
  )
}
