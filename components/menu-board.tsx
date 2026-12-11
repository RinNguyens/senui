// MenuBoard: the menu board of a small quán. Dishes with dotted leaders and prices in "k", painted on a tin sign or chalked on a blackboard, and a sold-out dish struck through.
// From SenUI (https://senui.app/components/menu-board/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties } from "react"

export type MenuBoardItem = {
  name: string
  /** Price in đồng. */
  price: number
  /** Struck through, with the sold-out word beside it. */
  soldOut?: boolean
}

/** A price the way a board writes it: 35000 is "35k", 12500 is "12,5k". */
export const giaK = (vnd: number) => `${String(Math.round(vnd / 100) / 10).replace(".", ",")}k`

const LOOKS = {
  // Enamel paint on tin: cream ground, blue letters, red prices, a ruled border.
  paint: { board: "#f4e7b6", ink: "#1b3f91", accent: "#c7241b", font: `"Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif`, wobble: 1.3 },
  // Chalk on a green board in a wooden frame.
  chalk: { board: "#24362d", ink: "#f3f0e6", accent: "#f5d45f", font: `"Segoe Print", "Comic Sans MS", "Chalkboard SE", "Noteworthy", cursive`, wobble: 2 },
}

export type MenuBoardProps = {
  /** The dishes. */
  items?: MenuBoardItem[]
  /** The heading of the board. */
  title?: string
  /** A painted tin sign or a chalkboard. */
  look?: "paint" | "chalk"
  /** Width in px. It never grows wider than its container. */
  width?: number
  /** The word written beside a sold-out dish. */
  soldOutLabel?: string
  /** Colour of the board. Each look has its own default. */
  board?: string
  /** Colour of the dish names. */
  ink?: string
  /** Colour of the heading, the prices and the strike. */
  accent?: string
  /** Font stack for the lettering. */
  font?: string
  className?: string
  style?: CSSProperties
}

const SAMPLE: MenuBoardItem[] = [
  { name: "Phở bò", price: 45000 },
  { name: "Bún chả", price: 40000 },
  { name: "Cơm tấm sườn", price: 35000 },
  { name: "Bánh cuốn", price: 30000, soldOut: true },
  { name: "Trà đá", price: 5000 },
]

export function MenuBoard({ items = SAMPLE, title = "Hôm nay có", look = "paint", width = 280, soldOutLabel = "hết", board, ink, accent, font, className, style }: MenuBoardProps) {
  const id = `sen-banggia-${useId().replace(/[^a-z0-9]/gi, "")}`
  const L = LOOKS[look], chalk = look === "chalk"
  const bg = board ?? L.board, fg = ink ?? L.ink, hot = accent ?? L.accent
  const fs = Math.max(11, width * 0.068)
  return (
    <div className={className} style={{
      position: "relative", width, maxWidth: "100%", boxSizing: "border-box", padding: `${fs * 1.1}px ${fs * 1.2}px ${fs * 1.2}px`, color: fg, fontFamily: font ?? L.font, fontSize: fs, lineHeight: 1.2,
      borderRadius: chalk ? 3 : fs * 0.5,
      background: chalk ? `radial-gradient(ellipse at 28% 22%, rgb(255 255 255 / .1), transparent 55%), radial-gradient(ellipse at 76% 80%, rgb(255 255 255 / .07), transparent 50%), ${bg}` : `linear-gradient(165deg, rgb(255 255 255 / .35), transparent 38%, rgb(0 0 0 / .06)), ${bg}`,
      boxShadow: chalk ? `0 0 0 ${fs * 0.42}px #8a5d34, 0 0 0 ${fs * 0.5}px #5f3d20, inset 0 0 ${fs}px rgb(0 0 0 / .5)` : `inset 0 0 0 ${fs * 0.18}px ${bg}, inset 0 0 0 ${fs * 0.3}px ${fg}, 0 2px 5px rgb(0 0 0 / .3)`,
      margin: chalk ? fs * 0.5 : undefined, ...style,
    }}>
      {/* Low, slow noise pushes the edges of the letters about, as a brush or a stick of chalk does; chalk also skips. */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id={id} x="-2%" y="-5%" width="104%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="wave" />
          <feDisplacementMap in="SourceGraphic" in2="wave" scale={L.wobble} xChannelSelector="R" yChannelSelector="G" result="rough" />
          {chalk && <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="9" result="grain" />}
          {chalk && <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.6" result="holes" />}
          {chalk && <feComposite in="rough" in2="holes" operator="in" />}
        </filter>
      </svg>
      {!chalk && [["left", "top"], ["right", "top"], ["left", "bottom"], ["right", "bottom"]].map(([x, y]) => (
        <span key={x + y} aria-hidden="true" style={{ position: "absolute", [x]: fs * 0.52, [y]: fs * 0.52, width: fs * 0.3, height: fs * 0.3, borderRadius: "50%", background: "#8d8f92", boxShadow: "inset 0 1px 1px rgb(0 0 0 / .5)" }} />
      ))}
      <div style={{ filter: `url(#${id})` }}>
        <div style={{ textAlign: "center", color: hot, fontSize: "1.45em", fontWeight: 800, textTransform: "uppercase", letterSpacing: ".03em", lineHeight: 1.1, marginBottom: fs * 0.7, transform: "rotate(-1.2deg)", textShadow: chalk ? undefined : `${fs * 0.06}px ${fs * 0.06}px 0 ${fg}`, textDecoration: chalk ? "underline wavy" : undefined, textUnderlineOffset: ".28em", textDecorationThickness: "1.5px" }}>{title}</div>
        <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: fs * 0.48 }}>
          {items.map((it, i) => {
            const row = (
              <>
                <span>{it.name}</span>
                <span aria-hidden="true" style={{ flex: 1, minWidth: fs, alignSelf: "flex-end", marginBottom: ".28em", borderBottom: `${Math.max(2, fs * 0.13)}px dotted currentColor`, opacity: 0.5 }} />
                <span style={{ color: hot, fontVariantNumeric: "tabular-nums", textTransform: "none" }}>{giaK(it.price)}</span>
              </>
            )
            const line: CSSProperties = { display: "flex", alignItems: "baseline", gap: fs * 0.35, flex: 1, minWidth: 0, color: "inherit", textDecoration: "none" }
            return (
              // No two lines of a hand-made board are quite level.
              <li key={i} style={{ position: "relative", display: "flex", alignItems: "baseline", gap: fs * 0.4, fontWeight: chalk ? 600 : 800, textTransform: chalk ? undefined : "uppercase", transform: `rotate(${(((i * 37) % 5) - 2) * 0.28}deg)` }}>
                {it.soldOut ? (
                  // The dish fades, and one quick stroke of the accent goes through it, price and all.
                  <span style={{ ...line, position: "relative" }}>
                    <s style={{ ...line, opacity: 0.55 }}>{row}</s>
                    <span aria-hidden="true" style={{ position: "absolute", left: "-3%", right: "-2%", top: "50%", height: Math.max(2, fs * 0.14), borderRadius: 2, background: hot, transform: "rotate(-1.6deg)" }} />
                  </span>
                ) : <span style={line}>{row}</span>}
                {it.soldOut && <span style={{ color: hot, fontSize: ".82em", fontWeight: 800, textTransform: "uppercase", transform: "rotate(-7deg)", padding: "0 .3em", border: `${Math.max(1.5, fs * 0.1)}px solid ${hot}`, borderRadius: "45% 55% 50% 50% / 60% 50% 55% 45%" }}>{soldOutLabel}</span>}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
