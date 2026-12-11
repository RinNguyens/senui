// Holo Sticker: a holographic foil sticker. A guilloché rosette, a rainbow sheen and a scatter of glitter catch the light as the pointer tilts it, the way an anti-counterfeit stamp does.
// From SenUI (https://senui.app/components/holo-sticker/). MIT.
import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react"

// The rosette of a security print, drawn once: ellipses turned around the centre, then a ring of circles.
const ROSETTE = (() => {
  let p = ""
  for (let i = 0; i < 36; i++) p += `<ellipse cx='50' cy='50' rx='47' ry='${15 + (i % 2) * 3}' transform='rotate(${i * 5} 50 50)'/>`
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; p += `<circle cx='${(50 + 21 * Math.cos(a)).toFixed(2)}' cy='${(50 + 21 * Math.sin(a)).toFixed(2)}' r='13'/>` }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' fill='none' stroke='#fff' stroke-width='.28'>${p}<circle cx='50' cy='50' r='48.5' stroke-width='.6'/></svg>`)}")`
})()

const css = `
@property --sen-holo-x{syntax:"<number>";inherits:true;initial-value:.5}
@property --sen-holo-y{syntax:"<number>";inherits:true;initial-value:.5}
.sen-holo{display:inline-block;perspective:900px;--sen-holo-g:repeating-linear-gradient(115deg,#ff6fa8 0,#ffc46b 7%,#e6ff8a 13%,#74ffd2 20%,#69c6ff 27%,#a98bff 34%,#ff6fa8 41%);transition:--sen-holo-x .8s cubic-bezier(.2,.7,.2,1),--sen-holo-y .8s cubic-bezier(.2,.7,.2,1)}
.sen-holo[data-live]{transition-duration:.12s}
.sen-holo[data-idle]:not([data-live]){animation:sen-holo-idle calc(10s/var(--sen-holo-v)) ease-in-out .8s infinite}
@keyframes sen-holo-idle{0%,100%{--sen-holo-x:.5;--sen-holo-y:.5}25%{--sen-holo-x:.82;--sen-holo-y:.3}50%{--sen-holo-x:.6;--sen-holo-y:.78}75%{--sen-holo-x:.18;--sen-holo-y:.42}}
.sen-holo-card{position:relative;box-sizing:border-box;padding:var(--sen-holo-e);border-radius:var(--sen-holo-r);background:var(--sen-holo-edge);transform:rotateX(calc((.5 - var(--sen-holo-y))*var(--sen-holo-t)*1deg)) rotateY(calc((var(--sen-holo-x) - .5)*var(--sen-holo-t)*1deg));box-shadow:calc((.5 - var(--sen-holo-x))*20px) calc(12px + (.5 - var(--sen-holo-y))*16px) 30px -10px rgb(0 0 0/.4),0 1px 2px rgb(0 0 0/.2)}
.sen-holo-face{position:relative;width:100%;height:100%;border-radius:calc(var(--sen-holo-r) - var(--sen-holo-e));overflow:hidden;isolation:isolate;background:linear-gradient(135deg,color-mix(in oklab,var(--sen-holo-c),#fff 50%),var(--sen-holo-c) 48%,color-mix(in oklab,var(--sen-holo-c),#000 20%))}
.sen-holo-l{position:absolute;inset:0;pointer-events:none}
.sen-holo-ros{-webkit-mask:var(--sen-holo-m) center/120% no-repeat;mask:var(--sen-holo-m) center/120% no-repeat;background:var(--sen-holo-g);background-size:300% 300%;background-position:calc(var(--sen-holo-x)*100%) calc(var(--sen-holo-y)*100%)}
.sen-holo-kid{position:relative;z-index:1;width:100%;height:100%}
.sen-holo-sheen{z-index:2;background:var(--sen-holo-g);background-size:260% 260%;background-position:calc(100% - var(--sen-holo-x)*80%) calc(100% - var(--sen-holo-y)*80%);mix-blend-mode:color-dodge;opacity:.34}
.sen-holo-glit{z-index:3;background:radial-gradient(circle,#fff 0 .7px,transparent 1.3px),radial-gradient(circle,#fff 0 1.1px,transparent 1.9px);background-size:19px 21px,43px 37px;background-position:calc(var(--sen-holo-x)*26px) calc(var(--sen-holo-y)*22px),calc(var(--sen-holo-x)*-34px) calc(var(--sen-holo-y)*-28px);-webkit-mask:radial-gradient(circle at calc(var(--sen-holo-x)*100%) calc(var(--sen-holo-y)*100%),#000,transparent 45%);mask:radial-gradient(circle at calc(var(--sen-holo-x)*100%) calc(var(--sen-holo-y)*100%),#000,transparent 45%);mix-blend-mode:screen}
.sen-holo-glare{z-index:4;background:radial-gradient(farthest-corner circle at calc(var(--sen-holo-x)*100%) calc(var(--sen-holo-y)*100%),rgb(255 255 255/.65),rgb(255 255 255/.12) 34%,rgb(0 0 0/.24) 95%);mix-blend-mode:overlay}
@media (prefers-reduced-motion:reduce){.sen-holo{animation:none!important;transition:none}.sen-holo-card{transform:none}}
`

export type HoloStickerProps = {
  /** What is printed on the sticker, over the foil. */
  children?: ReactNode
  /** Width in px, including the white edge. */
  width?: number
  /** Height in px, including the white edge. */
  height?: number
  /** Corner radius in px. */
  radius?: number
  /** Width of the die-cut edge around the foil in px. 0 for none. */
  edge?: number
  /** Colour of the edge. */
  edgeColor?: string
  /** Colour of the bare foil. */
  color?: string
  /** Draw the guilloché rosette in the foil. */
  rosette?: boolean
  /** How far it tilts towards the pointer, in degrees. 0 keeps it flat. */
  tilt?: number
  /** Let the light drift slowly while nobody is pointing at it. */
  idle?: boolean
  /** Follow the tilt of a phone too. On iPhone this asks for permission on the first tap. */
  gyro?: boolean
  /** Multiplies the speed of the idle drift. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function HoloSticker({ children, width = 240, height = 320, radius = 22, edge = 8, edgeColor = "#fff", color = "#c9ced8", rosette = true, tilt = 14, idle = true, gyro = false, speed = 1, className, style }: HoloStickerProps) {
  const root = useRef<HTMLDivElement>(null)

  // Light position as two numbers from 0 to 1. CSS turns them into tilt, sheen, glitter and glare.
  const aim = (x: number, y: number) => {
    const el = root.current
    if (!el) return
    el.dataset.live = ""
    el.style.setProperty("--sen-holo-x", Math.min(1, Math.max(0, x)).toFixed(3))
    el.style.setProperty("--sen-holo-y", Math.min(1, Math.max(0, y)).toFixed(3))
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    aim((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
  }
  const leave = () => {
    const el = root.current
    if (!el) return
    delete el.dataset.live
    el.style.removeProperty("--sen-holo-x")
    el.style.removeProperty("--sen-holo-y")
  }

  useEffect(() => {
    const el = root.current
    if (!gyro || !el || typeof DeviceOrientationEvent === "undefined") return
    const turn = (e: DeviceOrientationEvent) => { if (e.beta !== null && e.gamma !== null) aim(0.5 + e.gamma / 70, 0.5 + (e.beta - 40) / 70) }
    const listen = () => addEventListener("deviceorientation", turn)
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
    // iOS only hands out the angles after a tap and a yes.
    const ask = () => { D.requestPermission?.().then((r) => r === "granted" && listen()).catch(() => {}) }
    if (typeof D.requestPermission === "function") el.addEventListener("click", ask, { once: true })
    else listen()
    return () => { removeEventListener("deviceorientation", turn); el.removeEventListener("click", ask) }
  }, [gyro])

  return (
    <div ref={root} className={className ? `sen-holo ${className}` : "sen-holo"} data-idle={idle ? "" : undefined} onPointerMove={move} onPointerLeave={leave}
      style={{ "--sen-holo-t": tilt, "--sen-holo-v": speed || 1, "--sen-holo-r": `${radius}px`, "--sen-holo-e": `${edge}px`, "--sen-holo-edge": edgeColor, "--sen-holo-c": `var(--sen-holo-color, ${color})`, "--sen-holo-m": ROSETTE, ...style } as CSSProperties}>
      <style href="sen-holo-sticker" precedence="default">{css}</style>
      <div className="sen-holo-card" style={{ width, height }}>
        <div className="sen-holo-face">
          {rosette && <div className="sen-holo-l sen-holo-ros" aria-hidden="true" />}
          <div className="sen-holo-kid">{children}</div>
          <div className="sen-holo-l sen-holo-sheen" aria-hidden="true" />
          <div className="sen-holo-l sen-holo-glit" aria-hidden="true" />
          <div className="sen-holo-l sen-holo-glare" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}
