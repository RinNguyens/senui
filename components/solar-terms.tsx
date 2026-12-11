// SolarTerms: a ring of the twenty-four solar terms (tiết khí), from Lập xuân round to Đại hàn, coloured by season. It works out where the sun is on a given day, lights the term that day belongs to and puts a small sun on the ring at the exact spot.
// From SenUI (https://senui.app/components/solar-terms/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

/** Calls `tick` every `ms` while `el` is on screen and the page is visible. `wake` runs each time it starts again. */
function every(el: Element, ms: number, tick: () => void, wake?: () => void) {
  let id = 0, seen = false
  const go = () => {
    const on = seen && !document.hidden
    if (on && !id) { wake?.(); id = window.setInterval(tick, ms) }
    else if (!on && id) { clearInterval(id); id = 0 }
  }
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() })
  io.observe(el)
  document.addEventListener("visibilitychange", go)
  return () => { clearInterval(id); io.disconnect(); document.removeEventListener("visibilitychange", go) }
}


/** The 24 solar terms in order, starting from Lập xuân (the sun at 315°). Each one covers 15° of the sun's path. */
export const TIET_KHI = ["Lập xuân", "Vũ thủy", "Kinh trập", "Xuân phân", "Thanh minh", "Cốc vũ", "Lập hạ", "Tiểu mãn", "Mang chủng", "Hạ chí", "Tiểu thử", "Đại thử", "Lập thu", "Xử thử", "Bạch lộ", "Thu phân", "Hàn lộ", "Sương giáng", "Lập đông", "Tiểu tuyết", "Đại tuyết", "Đông chí", "Tiểu hàn", "Đại hàn"]
const MUA = ["Mùa xuân", "Mùa hạ", "Mùa thu", "Mùa đông"]

/** The sun's ecliptic longitude at a moment, in degrees: 0 at Xuân phân (the March equinox), 90 at Hạ chí. */
export function sunLongitude(date: Date) {
  const T = (date.getTime() / 864e5 + 2440587.5 - 2451545) / 36525, T2 = T * T, dr = Math.PI / 180
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
  const DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) + (0.019993 - 0.000101 * T) * Math.sin(2 * dr * M) + 0.00029 * Math.sin(3 * dr * M)
  return (((L0 + DL) % 360) + 360) % 360
}
/** The solar term a moment falls in: its place in TIET_KHI, its name, and the sun's longitude. */
export function tietKhi(date: Date) {
  const longitude = sunLongitude(date), index = Math.floor(((longitude + 45) % 360) / 15)
  return { index, name: TIET_KHI[index], longitude }
}

// A point on the ring: Lập xuân starts at the top and the year runs clockwise.
const at = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}` }
const wedge = (a0: number, a1: number, r0: number, r1: number) => `M${at(a0, r1)}A${r1} ${r1} 0 0 1 ${at(a1, r1)}L${at(a1, r0)}A${r0} ${r0} 0 0 0 ${at(a0, r0)}Z`

export type SolarTermsProps = {
  /** The day to mark. Defaults to today. */
  date?: Date
  /** Diameter in px. */
  size?: number
  /** Four colours: spring, summer, autumn, winter. */
  colors?: [string, string, string, string]
  /** Colour of the names and the lines. Defaults to the text colour. */
  color?: string
  /** Write the 24 names on the ring. Turn it off below about 240 px, where they get too small to read. */
  names?: boolean
  className?: string
  style?: CSSProperties
}

export function SolarTerms({ date, size = 320, colors = ["#5aa85a", "#dd5438", "#dc9a2e", "#4a8bc2"], color = "currentColor", names = true, className, style }: SolarTermsProps) {
  const box = useRef<SVGSVGElement>(null)
  // "Today" is only known in the browser: until then the ring is drawn with nothing lit.
  const [now, setNow] = useState<Date | null>(date ?? null)
  const fixed = date?.getTime()
  useEffect(() => {
    if (fixed !== undefined) { setNow(new Date(fixed)); return }
    setNow(new Date())
    const el = box.current
    if (!el) return
    const read = () => setNow(new Date())
    return every(el, 60000, read, read)
  }, [fixed])

  const cur = now && tietKhi(now)
  const r0 = names ? 88 : 116, sun = r0 - 10
  return (
    <svg ref={box} className={className} width={size} height={size} viewBox="-160 -160 320 320" role="img" style={{ display: "block", flex: "none", color, fontFamily: "system-ui, sans-serif", ...style }}
      aria-label={cur ? `Tiết ${cur.name}, ngày ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}. Mặt trời ở ${cur.longitude.toFixed(1)} độ.` : "Hai mươi bốn tiết khí"}>
      <style href="sen-solar-terms" precedence="default">{"@media (prefers-reduced-motion: reduce) { .sen-solar-terms-move { transition: none !important; } }"}</style>
      {TIET_KHI.map((name, i) => {
        const on = cur?.index === i, mid = i * 15 + 7.5, right = mid < 180
        return (
          <g key={name}>
            <path d={wedge(i * 15 + 0.7, i * 15 + 14.3, r0, on ? 156 : 152)} fill={colors[Math.floor(i / 6)]} fillOpacity={on ? 1 : 0.24} className="sen-solar-terms-move" style={{ transition: "fill-opacity .6s" }} />
            {/* Written along the spoke, and turned on the left half so no name is upside down. */}
            {names && <text transform={`rotate(${right ? mid - 90 : mid + 90}) translate(${right ? r0 + 6 : -r0 - 6} 0)`} dy="0.35em" textAnchor={right ? "start" : "end"} fontSize="9.6" fontWeight={on ? 800 : 500} fill={on ? "#fff" : "currentColor"} fillOpacity={on ? 1 : 0.85}>{name}</text>}
          </g>
        )
      })}
      <circle r={sun} fill="none" stroke="currentColor" strokeOpacity="0.22" />
      {cur && (
        <g className="sen-solar-terms-move" style={{ transform: `rotate(${((cur.longitude + 45) % 360).toFixed(2)}deg)`, transition: "transform 1s cubic-bezier(.3, 1, .4, 1)" }}>
          <circle cy={-sun} r="5" fill="#f2b632" />
          <path d={[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `M${at(a, 7.5)}L${at(a, 10.5)}`).join("")} transform={`translate(0 ${-sun})`} stroke="#f2b632" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}
      <g textAnchor="middle" fill="currentColor">
        <text y={names ? -21 : -27} fontSize={names ? 9 : 12} fontWeight="600" letterSpacing="1.2" fillOpacity="0.6">{cur ? MUA[Math.floor(cur.index / 6)].toUpperCase() : ""}</text>
        <text y={names ? 3 : 4} fontSize={names ? 20 : 27} fontWeight="800" fill={cur ? colors[Math.floor(cur.index / 6)] : undefined}>{cur?.name}</text>
        <text y={names ? 22 : 29} fontSize={names ? 9.5 : 13} fillOpacity="0.65" style={{ fontVariantNumeric: "tabular-nums" }}>{cur ? `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()} · ${cur.longitude.toFixed(1).replace(".", ",")}°` : ""}</text>
      </g>
    </svg>
  )
}
