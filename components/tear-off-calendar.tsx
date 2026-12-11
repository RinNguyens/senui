// TearOffCalendar: the tear-off wall calendar (lịch bloc) of every Vietnamese house. One day per page with the lunar date and the can chi names worked out for it. Tap the page and it rips off, showing tomorrow.
// From SenUI (https://senui.app/components/tear-off-calendar/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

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
/** The can chi names of a lunar date: day, month and year. */
export const canChi = (l: LunarDate) => ({
  day: `${CAN[(l.jd + 9) % 10]} ${CHI[(l.jd + 1) % 12]}`,
  month: `${CAN[(l.year * 12 + l.month + 3) % 10]} ${CHI[(l.month + 1) % 12]}`,
  year: `${CAN[(l.year + 6) % 10]} ${CHI[(l.year + 8) % 12]}`,
})

const WORDS = {
  vi: { month: (m: number) => `Tháng ${m}`, days: ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"], lunar: "Âm lịch", leap: "nhuận", d: "Ngày", m: "Tháng", y: "Năm", tear: "Xé tờ lịch" },
  en: { month: (m: number) => ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1], days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], lunar: "Lunar", leap: "leap", d: "Day", m: "Month", y: "Year", tear: "Tear off the page" },
}

// The ragged edge a page keeps when it is ripped from the glue.
const TORN = `polygon(${Array.from({ length: 25 }, (_, i) => `${(i / 24) * 100}% ${i % 2 ? 2.2 : (i * 37) % 3}%`).join(", ")}, 100% 100%, 0 100%)`

export type TearOffCalendarProps = {
  /** The day on top. Defaults to today. */
  date?: Date
  /** Called with the new top day after a page is torn off. */
  onTear?: (date: Date) => void
  /** Width in px. */
  width?: number
  locale?: "vi" | "en"
  /** Colour of Sundays and of the header. */
  accent?: string
  paper?: string
  ink?: string
  className?: string
  style?: CSSProperties
}

export function TearOffCalendar({ date, onTear, width = 230, locale = "vi", accent = "#c0261c", paper = "#fffdf6", ink = "#1f1a15", className, style }: TearOffCalendarProps) {
  // "Today" is only known in the browser, so the first paint waits for it.
  const [top, setTop] = useState<Date | null>(date ?? null)
  const page = useRef<HTMLButtonElement>(null)
  const busy = useRef(false)
  const side = useRef(1)
  useEffect(() => { setTop(date ?? new Date()) }, [date])

  const w = WORDS[locale]
  const tear = () => {
    const el = page.current
    if (!el || !top || busy.current) return
    const next = new Date(top.getFullYear(), top.getMonth(), top.getDate() + 1)
    const done = () => { busy.current = false; setTop(next); onTear?.(next) }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return done()
    busy.current = true
    side.current = -side.current
    const s = side.current
    el.style.clipPath = TORN
    el.animate([
      { transform: "none" },
      { transform: `translateY(5px) rotate(${-2 * s}deg)`, offset: 0.18 },
      { transform: `translate(${28 * s}px, 60%) rotate(${9 * s}deg)`, opacity: 1, offset: 0.7 },
      { transform: `translate(${46 * s}px, 125%) rotate(${17 * s}deg)`, opacity: 0 },
    ], { duration: 680, easing: "cubic-bezier(.5, 0, .8, .4)" }).finished.then(done, done)
  }

  const face = (d: Date) => {
    const l = toLunar(d), cc = canChi(l), red = d.getDay() === 0
    const small: CSSProperties = { fontSize: width * 0.052, letterSpacing: ".06em", textTransform: "uppercase", fontWeight: 600 }
    return (
      <>
        <span style={{ display: "flex", justifyContent: "space-between", padding: "5% 8% 3%", color: accent, borderBottom: `1px solid color-mix(in srgb, ${accent} 35%, transparent)`, ...small }}>
          <span>{w.month(d.getMonth() + 1)}</span><span>{d.getFullYear()}</span>
        </span>
        <span style={{ display: "block", textAlign: "center", fontSize: width * 0.5, fontWeight: 800, lineHeight: 1.02, letterSpacing: "-.04em", fontVariantNumeric: "tabular-nums", color: red ? accent : ink }}>{d.getDate()}</span>
        <span style={{ display: "block", textAlign: "center", color: red ? accent : ink, ...small, fontSize: width * 0.062 }}>{w.days[d.getDay()]}</span>
        <span style={{ display: "grid", gridTemplateColumns: "auto 1fr", alignItems: "center", gap: "7%", margin: "5% 8% 0", paddingTop: "4%", borderTop: `1px solid color-mix(in srgb, ${ink} 16%, transparent)`, textAlign: "left" }}>
          <span style={{ textAlign: "center" }}>
            <span style={{ display: "block", fontSize: width * 0.15, fontWeight: 700, lineHeight: 1 }}>{l.day}</span>
            <span style={{ display: "block", marginTop: 3, opacity: 0.6, ...small, fontSize: width * 0.04 }}>{w.lunar} · {l.month}{l.leap ? ` ${w.leap}` : ""}</span>
          </span>
          <span style={{ fontSize: width * 0.05, lineHeight: 1.5, opacity: 0.78 }}>
            {w.d} {cc.day}<br />{w.m} {cc.month}<br />{w.y} {cc.year}
          </span>
        </span>
      </>
    )
  }

  const sheet: CSSProperties = { position: "absolute", inset: 0, display: "block", width: "100%", padding: 0, border: 0, background: paper, color: ink, font: "inherit", textAlign: "inherit", transformOrigin: "50% 0" }
  const next = top && new Date(top.getFullYear(), top.getMonth(), top.getDate() + 1)
  return (
    <div className={className} style={{ position: "relative", width, paddingTop: width * 0.085, fontFamily: "system-ui, sans-serif", ...style }}>
      {/* The cardboard header with its two eyelets. */}
      <div aria-hidden="true" style={{ position: "absolute", top: 0, left: -3, right: -3, height: width * 0.11, zIndex: 3, borderRadius: 4, background: "#3b2a1f", boxShadow: "0 2px 4px rgb(0 0 0 / .3)", display: "flex", justifyContent: "space-around", alignItems: "center", padding: "0 22%" }}>
        {[0, 1].map((i) => <span key={i} style={{ width: width * 0.04, height: width * 0.04, borderRadius: "50%", background: "#d9c9a8", boxShadow: "inset 0 1px 2px rgb(0 0 0 / .5)" }} />)}
      </div>
      <div style={{ position: "relative", aspectRatio: "0.74", boxShadow: "0 2px 0 #ece4d2, 0 4px 0 #ddd4bf, 0 6px 0 #cdc3ac, 0 18px 28px -14px rgb(0 0 0 / .45)" }}>
        {next && <div key={+next} aria-hidden="true" style={{ ...sheet, zIndex: 1 }}>{face(next)}</div>}
        {top && (
          <button key={+top} ref={page} type="button" onClick={tear} style={{ ...sheet, zIndex: 2, cursor: "pointer" }}
            aria-label={`${top.toLocaleDateString(locale === "vi" ? "vi-VN" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}. ${w.tear}`}>
            {face(top)}
          </button>
        )}
      </div>
    </div>
  )
}
