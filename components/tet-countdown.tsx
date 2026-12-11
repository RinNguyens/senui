// TetCountdown: a countdown to the next Tết. The first day of the lunar year is worked out with the Vietnamese calendar itself, so it never needs a date typed in, and it names the year that is coming (Đinh Mùi, Mậu Thân).
// From SenUI (https://senui.app/components/tet-countdown/), first published in vnlogos Studio. MIT.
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


// ---- The Vietnamese lunar calendar (Hồ Ngọc Đức's algorithm, GMT+7).
const jdn = (d: number, m: number, y: number) => {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045
}
function newMoon(k: number) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180
  const jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr)
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3
  const Mp = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
  const C = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M) - 0.4068 * Math.sin(Mp * dr) + 0.0161 * Math.sin(2 * dr * Mp) - 0.0004 * Math.sin(3 * dr * Mp)
    + 0.0104 * Math.sin(2 * dr * F) - 0.0051 * Math.sin(dr * (M + Mp)) - 0.0074 * Math.sin(dr * (M - Mp)) + 0.0004 * Math.sin(dr * (2 * F + M))
    - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mp)) + 0.001 * Math.sin(dr * (2 * F - Mp)) + 0.0005 * Math.sin(dr * (2 * Mp + M))
  const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2
  return jd + C - dt
}
const TZ = 7
const moonDay = (k: number) => Math.floor(newMoon(k) + 0.5 + TZ / 24)
function sunArc(day: number) {
  const T = (day - 2451545.5 - TZ / 24) / 36525, T2 = T * T, dr = Math.PI / 180
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
  const DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) + (0.019993 - 0.000101 * T) * Math.sin(2 * dr * M) + 0.00029 * Math.sin(3 * dr * M)
  let L = (L0 + DL) * dr
  L -= Math.PI * 2 * Math.floor(L / (Math.PI * 2))
  return Math.floor((L / Math.PI) * 6)
}
function month11(y: number) {
  const k = Math.floor((jdn(31, 12, y) - 2415021) / 29.530588853)
  const nm = moonDay(k)
  return sunArc(nm) >= 9 ? moonDay(k - 1) : nm
}
function leapOffset(a11: number) {
  const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5)
  let last = 0, i = 1, arc = sunArc(moonDay(k + i))
  do { last = arc; i++; arc = sunArc(moonDay(k + i)) } while (arc !== last && i < 14)
  return i - 1
}

export type LunarDate = { day: number; month: number; year: number; leap: boolean; jd: number }

/** The lunar date of a solar day in Vietnam. */
export function toLunar(date: Date): LunarDate {
  const y = date.getFullYear(), day = jdn(date.getDate(), date.getMonth() + 1, y)
  const k = Math.floor((day - 2415021.076998695) / 29.530588853)
  let start = moonDay(k + 1)
  if (start > day) start = moonDay(k)
  let a11 = month11(y), b11 = a11, year: number
  if (a11 >= start) { year = y; a11 = month11(y - 1) } else { year = y + 1; b11 = month11(y + 1) }
  const diff = Math.floor((start - a11) / 29)
  let month = diff + 11, leap = false
  if (b11 - a11 > 365) {
    const at = leapOffset(a11)
    if (diff >= at) { month = diff + 10; leap = diff === at }
  }
  if (month > 12) month -= 12
  if (month >= 11 && diff < 4) year -= 1
  return { day: day - start + 1, month, year, leap, jd: day }
}

const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"]
const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"]
/** The can chi name of a lunar year: 2026 is Bính Ngọ. */
export const canChiYear = (year: number) => `${CAN[(year + 6) % 10]} ${CHI[(year + 8) % 12]}`

/** The solar day Tết (lunar 1/1) falls on in a solar year. */
export function tetOf(year: number): Date {
  // Tết never comes before 21 January or after 20 February.
  for (let i = 0; i < 33; i++) {
    const d = new Date(year, 0, 20 + i), l = toLunar(d)
    if (l.day === 1 && l.month === 1 && !l.leap) return d
  }
  return new Date(year, 1, 1)
}
/** The next Tết after a moment: its day, the instant it begins in Vietnam (midnight, GMT+7) and the can chi name of the year it opens. */
export function nextTet(from: Date) {
  const tet = (y: number) => { const date = tetOf(y); return { date, at: Date.UTC(y, date.getMonth(), date.getDate()) - TZ * 3600e3, year: y, name: canChiYear(y) } }
  const first = tet(new Date(from.getTime() + TZ * 3600e3).getUTCFullYear())
  return first.at > from.getTime() ? first : tet(first.year + 1)
}

const WORDS = {
  vi: { units: ["ngày", "giờ", "phút", "giây"], to: "Đếm ngược đến Tết", day: "Mùng 1 Tết", week: ["Chủ nhật", "thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy"] },
  en: { units: ["days", "hours", "min", "sec"], to: "Counting down to Tết", day: "First day", week: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] },
}
const css = `
.sen-dem-tet-n { display: block; animation: sen-dem-tet-in .34s cubic-bezier(.2, .8, .3, 1); }
@keyframes sen-dem-tet-in { from { transform: translateY(-36%); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sen-dem-tet-n { animation: none; } }
`

export type TetCountdownProps = {
  /** Freeze the clock at this moment. Leave it out and it runs live. */
  now?: Date
  /** Called with the new lunar year at the moment Tết arrives. */
  onTet?: (year: number) => void
  /** The widest it grows, in px. It shrinks with its container and the type scales with it. */
  width?: number
  /** Language of the labels. */
  locale?: "vi" | "en"
  /** Colour of the four tiles: lì xì red by default. */
  color?: string
  /** Colour of the numbers and the hairline inside each tile. */
  gold?: string
  /** Show the line with the weekday and the date Tết falls on. */
  showDate?: boolean
  className?: string
  style?: CSSProperties
}

export function TetCountdown({ now, onTet, width = 320, locale = "vi", color = "#c8201a", gold = "#f6cf7a", showDate = true, className, style }: TetCountdownProps) {
  const box = useRef<HTMLDivElement>(null)
  // The time is only known in the browser, so the first paint shows dashes.
  const [t, setT] = useState<number | null>(now ? now.getTime() : null)
  const at = now?.getTime()
  useEffect(() => {
    if (at !== undefined) { setT(at); return }
    setT(Date.now())
    const el = box.current
    if (!el) return
    // Off screen the count rests; it shows the right time again the moment it is seen.
    const read = () => setT(Date.now())
    return every(el, 1000, read, read)
  }, [at])

  const tet = t === null ? null : nextTet(new Date(t))
  // When the target jumps a year ahead, the Tết we were counting to has just begun.
  const year = tet?.year, aim = useRef<number | undefined>(undefined), tell = useRef(onTet)
  useEffect(() => { tell.current = onTet })
  useEffect(() => {
    if (year !== undefined && aim.current !== undefined && year === aim.current + 1) tell.current?.(aim.current)
    aim.current = year
  }, [year])

  const w = WORDS[locale], left = tet && t !== null ? Math.max(0, tet.at - t) : null
  const parts = left === null ? ["––", "––", "––", "––"] : [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1000) % 60].map((n, i) => (i ? String(n).padStart(2, "0") : String(n)))
  const title = `${w.to} ${tet ? `${tet.name} ${tet.year}` : "…"}`
  const cap: CSSProperties = { fontSize: "max(9px, 3.5cqw)", letterSpacing: ".1em", textTransform: "uppercase", fontWeight: 600, lineHeight: 1.3 }
  return (
    <div ref={box} className={className} role="timer" aria-label={left === null ? title : `${title}: ${parts[0]} ${w.units[0]}, ${Number(parts[1])} ${w.units[1]}, ${Number(parts[2])} ${w.units[2]}`}
      style={{ width: "100%", maxWidth: width, containerType: "inline-size", textAlign: "center", fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-dem-tet" precedence="default">{css}</style>
      <div style={{ ...cap, marginBottom: "3cqw" }}>{title}</div>
      <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "2.4cqw" }}>
        {parts.map((p, i) => (
          <div key={i} style={{ position: "relative", aspectRatio: "1 / 1.06", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden", borderRadius: "2.6cqw", color: gold, background: `linear-gradient(170deg, color-mix(in srgb, ${color} 90%, #fff), ${color} 45%, color-mix(in srgb, ${color} 84%, #000))`, boxShadow: `inset 0 0 0 1cqw ${color}, inset 0 0 0 calc(1cqw + 1px) color-mix(in srgb, ${gold} 70%, transparent), 0 1.6cqw 3cqw -1.6cqw rgb(0 0 0 / .5)` }}>
            {/* Keyed by its value, so each new number drops in from above. */}
            <span key={p} className="sen-dem-tet-n" style={{ fontSize: "10.5cqw", fontWeight: 800, lineHeight: 1.05, letterSpacing: "-.03em", fontVariantNumeric: "tabular-nums" }}>{p}</span>
            <span style={{ ...cap, fontSize: "max(7px, 3cqw)", opacity: 0.85 }}>{w.units[i]}</span>
          </div>
        ))}
      </div>
      {showDate && (
        <div style={{ marginTop: "3cqw", fontSize: "max(10px, 3.9cqw)", lineHeight: 1.3, opacity: 0.7 }}>
          {tet ? `${w.day}: ${w.week[tet.date.getDay()]}, ${tet.date.getDate()}/${tet.date.getMonth() + 1}/${tet.year}` : " "}
        </div>
      )}
    </div>
  )
}
