// ZodiacWheel: the wheel of the twelve zodiac animals. Give it a year and the wheel turns until that year's animal sits at the top, with the can chi name of the year in the middle (2026 is Bính Ngọ, the horse). In Vietnam the fourth animal is the cat.
// From SenUI (https://senui.app/components/zodiac-wheel/), first published in vnlogos Studio. MIT.
import { useEffect, useState, type CSSProperties } from "react"

const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"]
const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"]
const CON = ["chuột", "trâu", "hổ", "mèo", "rồng", "rắn", "ngựa", "dê", "khỉ", "gà", "chó", "lợn"]
// One small line drawing per animal on a 24 × 24 square. "h.01" with round caps is a dot: an eye, a nostril.
const MARK = [
  "M6.5 11.5Q12 25 17.5 11.5 12 8 6.5 11.5ZM3 7.5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 7.5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M10 13h.01M14 13h.01M9.5 17 5 18M14.5 17l4.5 1",
  "M8 9Q2 9 3 3M16 9q6 0 5-6M8 8.5h8l-1 9q-3 3.5-6 0ZM10 12h.01M14 12h.01M10.5 17h.01M13.5 17h.01",
  "M4.5 13a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0M6.3 8 5.5 4 9 5.8M17.7 8l.8-4L15 5.8M12 6v3.5M9.5 7l.5 2.5M14.5 7 14 9.5M4.8 13.5h2.7M19.2 13.5h-2.7M9.5 13h.01M14.5 13h.01M11 16.5h2l-1 1.2Z",
  "M5 4l1.2 8Q6 20 12 20t5.8-8L19 4l-4.5 4h-5ZM9.5 12.5h.01M14.5 12.5h.01M9 16l-5-1M9 17.5 4.5 19M15 16l5-1M15 17.5l4.5 1.5",
  "M9 8.5 7.5 3M8.4 6 5.5 4.5M15 8.5 16.5 3M15.6 6l2.9-1.5M7.5 9h9l1.5 3.5-3 3V19H9v-3.5l-3-3ZM10 12h.01M14 12h.01M10.8 17h.01M13.2 17h.01M9 17.2q-3.5 1-6-1.7-.5-2 1-2.5M15 17.2q3.5 1 6-1.7.5-2-1-2.5M10.5 19l1.5 2.8 1.5-2.800",
  "M6 20h9a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6h5.5H18l1.5-1.2M18 8l1.5 1.2",
  "M7 20Q5 9 11 4.5l1-2.5 1.5 2.5L19 10l-1.5 3-4-2q.5 5 3.5 9ZM13.5 7.5h.01M8 9.5l2.5 1M7.2 13l2.5.6",
  "M9.5 8.5Q8 3 3.5 5.5 6 6 6.5 9.5M14.5 8.5Q16 3 20.5 5.5 18 6 17.5 9.5M8.5 9h7L14 17.5h-4ZM11 17.5l1 3.5 1-3.5M10.5 12h.01M13.5 12h.01",
  "M5.5 12.5a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0M5.6 10.8a2.4 2.4 0 1 0 0 4M18.4 10.8a2.4 2.4 0 1 1 0 4M8.5 12.5a1.9 1.9 0 0 1 3.5-1 1.9 1.9 0 0 1 3.5 1q0 4-3.5 4t-3.5-4ZM10.4 12.6h.01M13.6 12.6h.01M11 15h2",
  "M6 13a5 5 0 1 0 10 0 5 5 0 1 0-10 0M7.5 8.5q-.5-4 2-1.8Q10.5 2.5 12 6.3q2-2.3 2.3 2M15.8 11.5 21 13l-5.2 1.8M13 17.8q.8 3.7-1.5 3.2-1.3-.6-.5-3M12.5 12h.01",
  "M7.5 7h9v8.5Q16.5 20 12 20t-4.5-4.5ZM7.5 7Q3.5 7 4 14.5L7.5 12M16.5 7q4 0 3.5 7.5L16.5 12M10 12h.01M14 12h.01M11 15.5h2l-1 1.3Z",
  "M5 13a7 7 0 1 0 14 0 7 7 0 1 0-14 0M6.5 8.5 6 4l4 2.3M17.5 8.5 18 4l-4 2.3M8.6 15a3.4 2.4 0 1 0 6.8 0 3.4 2.4 0 1 0-6.8 0M10.8 15h.01M13.2 15h.01M9.5 10.5h.01M14.5 10.5h.01",
]
const mod = (n: number, m: number) => ((n % m) + m) % m

/** The can chi name of a lunar year and its animal: 2026 gives Bính Ngọ, index 6, "ngựa". */
export function conGiap(year: number) {
  const index = mod(year - 4, 12)
  return { index, chi: CHI[index], animal: CON[index], name: `${CAN[mod(year - 4, 10)]} ${CHI[index]}` }
}

export type ZodiacWheelProps = {
  /** The lunar year. It changes at Tết, not on 1 January. */
  year: number
  /** Diameter in px. */
  size?: number
  /** Colour of the window at the top, where the year's animal stops. */
  accent?: string
  /** Colour of the lines and the names. Defaults to the text colour. */
  color?: string
  /** Seconds the wheel takes to turn. */
  duration?: number
  className?: string
  style?: CSSProperties
}

export function ZodiacWheel({ year, size = 280, accent = "#c0261c", color = "currentColor", duration = 1.1, className, style }: ZodiacWheelProps) {
  const cur = conGiap(year), home = -cur.index * 30
  // The wheel keeps the angle it has reached and goes the short way round to the next animal.
  const [rot, setRot] = useState(home)
  useEffect(() => { setRot((r) => home + 360 * Math.round((r - home) / 360)) }, [home])
  const R = size * 0.385, cell = size * 0.2, move = `transform ${duration}s cubic-bezier(.3, 1.25, .45, 1)`
  return (
    <div className={className} role="img" aria-label={`Năm ${year}: ${cur.name}, năm con ${cur.animal}`}
      style={{ position: "relative", width: size, height: size, flex: "none", color, fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-con-giap" precedence="default">{`@media (prefers-reduced-motion: reduce) { .sen-con-giap-turn { transition: none !important; } }`}</style>
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "1px solid color-mix(in srgb, currentColor 28%, transparent)" }} />
      <div style={{ position: "absolute", inset: size * 0.23, borderRadius: "50%", border: "1px solid color-mix(in srgb, currentColor 28%, transparent)", background: "color-mix(in srgb, currentColor 5%, transparent)" }} />
      {/* The window at the top stays put: whichever animal stops in it is the year's. */}
      <div style={{ position: "absolute", left: "50%", top: size / 2 - R - size * 0.105, width: size * 0.21, height: size * 0.21, marginLeft: -size * 0.105, borderRadius: size * 0.05, background: accent }} />
      <div className="sen-con-giap-turn" style={{ position: "absolute", inset: 0, transform: `rotate(${rot}deg)`, transition: move }}>
        {CHI.map((chi, i) => {
          const on = i === cur.index
          return (
            // Each animal turns back by as much as the wheel has turned, so it stays upright all the way round.
            <div key={chi} className="sen-con-giap-turn" style={{ position: "absolute", left: "50%", top: "50%", width: cell, height: cell, margin: -cell / 2, display: "grid", placeItems: "center", transform: `rotate(${i * 30}deg) translateY(${-R}px) rotate(${-i * 30 - rot}deg)`, transition: `${move}, color ${on ? `.4s ${duration * 0.6}s` : ".15s"}`, color: on ? "#fff" : undefined }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: on ? 1 : 0.8 }}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width={size * 0.105} height={size * 0.105} fill="none" stroke="currentColor" strokeWidth={on ? 1.7 : 1.4} strokeLinecap="round" strokeLinejoin="round"><path d={MARK[i]} /></svg>
                <span style={{ fontSize: Math.max(8, size * 0.043), fontWeight: on ? 800 : 600, lineHeight: 1.2 }}>{chi}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ position: "absolute", inset: size * 0.25, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", lineHeight: 1.2 }}>
        <span style={{ fontSize: Math.max(8, size * 0.042), letterSpacing: ".12em", fontWeight: 600, opacity: 0.6, fontVariantNumeric: "tabular-nums" }}>NĂM {year}</span>
        <span style={{ fontSize: size * 0.092, fontWeight: 800, letterSpacing: "-.01em" }}>{cur.name}</span>
        <span style={{ fontSize: Math.max(8, size * 0.046), opacity: 0.7 }}>con {cur.animal}</span>
      </div>
    </div>
  )
}
