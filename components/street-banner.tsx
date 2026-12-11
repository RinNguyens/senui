// StreetBanner: a street banner (băng rôn). Red cloth with yellow lettering, tied by its four corners between two points, sagging in the middle and rippling in the wind; the letters ride the cloth.
// From SenUI (https://senui.app/components/street-banner/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"

const N = 40
type Pt = [x: number, y: number]

// The two long edges of the cloth at time t (seconds). The ends are tied, so the ripple dies out towards them.
function edges(W: number, H: number, sag: number, wind: number, t: number) {
  const x0 = W * 0.06, x1 = W * 0.94, ch = Math.min(H * 0.5, (x1 - x0) * 0.26), y0 = H * 0.16, dip = sag * H * 0.2, amp = ch * 0.075 * wind
  const top: Pt[] = [], bot: Pt[] = []
  for (let i = 0; i <= N; i++) {
    const u = i / N, hold = Math.sin(Math.PI * u) ** 0.7, base = y0 + dip * 4 * u * (1 - u), x = x0 + (x1 - x0) * u
    const wave = (tt: number) => amp * hold * (0.6 * Math.sin(u * 9 - tt * 2.2) + 0.4 * Math.sin(u * 17 - tt * 3.4 + 1))
    top.push([x, base + wave(t)])
    // The bottom edge is free, so it swings wider and a moment later than the top.
    bot.push([x + amp * 0.5 * hold * Math.cos(u * 9 - t * 2.2), base + ch + wave(t - 0.3) * 1.3])
  }
  return { top, bot, ch, x0, x1, y0 }
}
const line = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("")
const cloth = (e: { top: Pt[]; bot: Pt[] }) => `${line(e.top)}${line([...e.bot].reverse()).replace("M", "L")}Z`
const middle = (e: { top: Pt[]; bot: Pt[] }) => line(e.top.map(([x, y], i): Pt => [(x + e.bot[i][0]) / 2, (y + e.bot[i][1]) / 2]))
const strip = (e: { top: Pt[]; bot: Pt[] }, i: number) => `${line([e.top[i], e.top[i + 1], e.bot[i + 1], e.bot[i]])}Z`
// A fold that turns away from the light is darker, one that turns towards it is lighter.
const slope = (e: { top: Pt[] }, i: number) => (e.top[i + 1][1] - e.top[i][1]) / (e.top[i + 1][0] - e.top[i][0])

export type StreetBannerProps = {
  /** The slogan. Banners are lettered in capitals. */
  children: string
  /** Height in px. The width follows the container. */
  height?: number
  /** 0 is a still day, 1 a breeze, 2 a gusty one. */
  wind?: number
  /** How far the middle hangs below the ends, 0 to 1. */
  sag?: number
  /** Colour of the cloth. */
  color?: string
  /** Colour of the lettering. */
  ink?: string
  /** Colour of the strings. Defaults to the text colour. */
  rope?: string
  /** Font of the lettering. */
  font?: string
  className?: string
  style?: CSSProperties
}

export function StreetBanner({ children, height = 170, wind = 1, sag = 0.5, color = "#d3201c", ink = "#ffe24a", rope = "currentColor", font = '"Arial Black", "Helvetica Neue", Arial, system-ui, sans-serif', className, style }: StreetBannerProps) {
  const id = `sen-bang-ron-${useId().replace(/[^a-z0-9]/gi, "")}`
  const svg = useRef<SVGSVGElement>(null)
  const [W, setW] = useState(640)
  const H = height

  useEffect(() => {
    const el = svg.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.max(200, Math.round(el.getBoundingClientRect().width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = svg.current
    if (!el || wind <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const sheet = el.querySelectorAll<SVGPathElement>("[data-cloth]"), mid = el.querySelector<SVGPathElement>("[data-mid]"), strips = [...el.querySelectorAll<SVGPathElement>("[data-strip]")]
    let raf = 0, seen = true
    const frame = (now: number) => {
      const e = edges(W, H, sag, wind, now / 1000), d = cloth(e)
      sheet.forEach((p) => p.setAttribute("d", d))
      mid?.setAttribute("d", middle(e))
      strips.forEach((p, i) => { const s = slope(e, i); p.setAttribute("d", strip(e, i)); p.setAttribute("fill", s > 0 ? "#000" : "#fff"); p.setAttribute("fill-opacity", Math.min(0.3, Math.abs(s) * 1.5).toFixed(3)) })
      if (seen) raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(frame) })
    io.observe(el)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [W, H, sag, wind])

  const e = edges(W, H, sag, wind, 0)
  const size = Math.min(e.ch * 0.56, ((e.x1 - e.x0) * 0.88) / (Math.max(1, children.length) * 0.66))
  const tie = H * 0.09
  return (
    <svg ref={svg} role="img" aria-label={children} className={className} width="100%" height={H} style={{ display: "block", overflow: "hidden", ...style }}>
      {/* The four strings: each corner is tied off to whatever stands at the side of the street. */}
      <path d={`M${e.x0} ${e.y0}L0 ${e.y0 - tie}M${e.x0} ${e.y0 + e.ch}L0 ${e.y0 + e.ch + tie * 0.6}M${e.x1} ${e.y0}L${W} ${e.y0 - tie}M${e.x1} ${e.y0 + e.ch}L${W} ${e.y0 + e.ch + tie * 0.6}`} stroke={rope} strokeWidth="1.2" fill="none" opacity=".7" />
      <path data-cloth="" d={cloth(e)} fill="rgb(0 0 0 / .22)" transform={`translate(${H * 0.02} ${H * 0.045})`} style={{ filter: "blur(4px)" }} />
      <path data-cloth="" d={cloth(e)} fill={color} />
      {Array.from({ length: N }, (_, i) => { const s = slope(e, i); return <path key={i} data-strip="" d={strip(e, i)} fill={s > 0 ? "#000" : "#fff"} fillOpacity={Math.min(0.3, Math.abs(s) * 1.5).toFixed(3)} /> })}
      {/* The hem, sewn a little darker along the edge. */}
      <path data-cloth="" d={cloth(e)} fill="none" stroke="rgb(0 0 0 / .22)" strokeWidth="1.5" strokeLinejoin="round" />
      <path data-mid="" id={id} d={middle(e)} fill="none" />
      <text aria-hidden="true" fill={ink} fontSize={size} fontWeight={900} fontFamily={font} letterSpacing={size * 0.04} dy=".36em" textAnchor="middle" style={{ paintOrder: "stroke", stroke: "rgb(0 0 0 / .18)", strokeWidth: size * 0.03 }}>
        <textPath href={`#${id}`} startOffset="50%">{children}</textPath>
      </text>
    </svg>
  )
}
