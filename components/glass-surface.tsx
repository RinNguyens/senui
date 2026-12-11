// Glass Surface: a frosted glass panel that bends what lies behind it at its edges, with a thin light along the rim.
// From SenUI (https://senui.app/components/glass-surface/). MIT.
import { Fragment, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-glass { position: relative; isolation: isolate; border-radius: var(--sen-glass-r); background: var(--sen-glass-tint);
  -webkit-backdrop-filter: blur(var(--sen-glass-frost)) saturate(1.6); backdrop-filter: blur(var(--sen-glass-frost)) saturate(1.6);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.45), inset 0 -1px 0 rgba(255,255,255,.1), 0 12px 32px -12px rgba(0,0,0,.4); }
.sen-glass::before { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none; padding: 1px;
  background: linear-gradient(135deg, rgba(255,255,255,.7), rgba(255,255,255,.08) 38%, rgba(255,255,255,0) 60%, rgba(255,255,255,.3));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
.sen-glass::after { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none;
  background: radial-gradient(120% 70% at 20% -10%, rgba(255,255,255,.22), rgba(255,255,255,0) 55%); }
`

// A displacement map for the box: red runs left to right, blue top to bottom, and a soft grey
// middle that moves nothing. Only the band near the edge bends the light.
function lensMap(w: number, h: number, r: number, edge: number) {
  const e = Math.min(edge, w / 2 - 1, h / 2 - 1)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="x"><stop stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop stop-color="#000"/><stop offset="1" stop-color="#00f"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="${(e / 2.5).toFixed(1)}"/></filter></defs><rect width="${w}" height="${h}" fill="url(#x)"/><rect width="${w}" height="${h}" fill="url(#y)" style="mix-blend-mode:screen"/><rect x="${e}" y="${e}" width="${w - 2 * e}" height="${h - 2 * e}" rx="${Math.max(0, r - e)}" fill="#808080" filter="url(#b)"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const ONLY = ["1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0", "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0", "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0"]

export type GlassSurfaceProps = {
  /** What stands on the glass. */
  children?: ReactNode
  /** Corner radius in px. */
  radius?: number
  /** Blur of what shows through, in px. */
  frost?: number
  /** How strongly the edge bends what is behind it, in px. 0 is flat glass. */
  refraction?: number
  /** Width of the bending band along the edge, in px. */
  edge?: number
  /** How far red, green and blue split apart at the edge, 0 to 1. */
  dispersion?: number
  /** Colour laid over the glass. Keep it mostly transparent. */
  tint?: string
  className?: string
  style?: CSSProperties
}

export function GlassSurface({ children, radius = 24, frost = 6, refraction = 50, edge = 22, dispersion = 0.5, tint = "rgba(255,255,255,.08)", className, style }: GlassSurfaceProps) {
  const ref = useRef<HTMLDivElement>(null)
  const id = "sen-glass-" + useId().replace(/[^\w-]/g, "")
  const [box, setBox] = useState<{ w: number; h: number; svg: boolean } | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Only Chromium can use an SVG filter as a backdrop filter. Safari and Firefox keep the plain frost.
    const ua = navigator.userAgent
    const svg = /Chrome\/|Chromium|Edg\//.test(ua) && !/Firefox/.test(ua) && typeof CSS !== "undefined" && CSS.supports("backdrop-filter", "url(#a)")
    const ro = new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight)
      setBox((b) => (b && b.w === w && b.h === h ? b : { w, h, svg }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const map = useMemo(() => (box?.svg && refraction > 0 ? lensMap(box.w, box.h, radius, edge) : ""), [box, radius, edge, refraction])
  const vars = { "--sen-glass-r": `${radius}px`, "--sen-glass-frost": `${frost}px`, "--sen-glass-tint": tint } as CSSProperties
  const bent = map ? { backdropFilter: `url(#${id}) saturate(1.6)`, WebkitBackdropFilter: `url(#${id}) saturate(1.6)` } : null
  return (
    <div ref={ref} className={`sen-glass${className ? " " + className : ""}`} style={{ ...vars, ...bent, ...style }}>
      <style href="sen-glass-surface" precedence="default">{css}</style>
      {map && box && (
        <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }}>
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href={map} x="0" y="0" width={box.w} height={box.h} preserveAspectRatio="none" result="m" />
            {ONLY.map((m, i) => (
              <Fragment key={i}>
                <feDisplacementMap in="SourceGraphic" in2="m" scale={-refraction * (1 + i * dispersion * 0.12)} xChannelSelector="R" yChannelSelector="B" result={`d${i}`} />
                <feColorMatrix in={`d${i}`} type="matrix" values={m} result={`c${i}`} />
              </Fragment>
            ))}
            <feBlend in="c0" in2="c1" mode="screen" result="rg" />
            <feBlend in="rg" in2="c2" mode="screen" result="rgb" />
            <feGaussianBlur in="rgb" stdDeviation={frost} />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
}
