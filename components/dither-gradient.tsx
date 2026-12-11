// Dither Gradient: a slow gradient of waves, an orb or clouds, printed in two to four flat colours with an ordered dither, like an old screen or a riso zine, and lit up under the pointer.
// From SenUI (https://senui.app/components/dither-gradient/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type DitherGradientProps = {
  /** Two to four colours, darkest first. Every pixel is one of them. */
  colors?: string[]
  /** What the gradient draws: rolling waves, a glowing orb, or drifting clouds. */
  shape?: "waves" | "orb" | "clouds"
  /** Size of one dither pixel, in CSS pixels. */
  pixel?: number
  /** A soft light follows the pointer. */
  interactive?: boolean
  /** Multiplies the speed of the drift. 2 is twice as fast. */
  speed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** A different seed shapes the waves and clouds differently. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds in one cycle of the motion. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the gradient. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

const VS = "#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}"

// The field is sampled once per dither pixel; an 8×8 Bayer matrix decides which colour each pixel takes.
const FS = `#version 300 es
precision highp float;
uniform vec2 R,K,P;uniform float T,S,A;uniform vec3 C[4];uniform int N,M;out vec4 o;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return .55*n(p)+.3*n(p*2.03+7.1)+.15*n(p*4.1+3.3);}
float bayer(ivec2 q){float b=0.;for(int i=0;i<3;i++){int x=(q.x>>i)&1,y=(q.y>>i)&1;b+=float(2*(x^y)+y)*pow(4.,float(2-i));}return(b+.5)/64.;}
void main(){
vec2 q=floor(gl_FragCoord.xy/S),c=(q+.5)*S;float a=R.x/R.y;vec2 u=c/R,p=vec2((u.x-.5)*a,u.y-.5);
vec2 w=vec2(cos(T),sin(T));
float f=(fb(p*1.6+w*.6+K)+fb(p*2.2-w.yx*.5+K.yx))*.5,g;
if(M==1){vec2 m=vec2(.22*a*cos(T+K.x),.12*sin(2.*T));g=1.15-length(p-m)*1.9+.35*(f-.5);}
else if(M==2){g=smoothstep(.25,.75,f)*1.1-.05+.15*(u.y-.5);}
else{g=.5+.32*sin(p.x*2.4+p.y*1.2+(f-.5)*7.+T)+.55*(u.y-.5);}
vec2 d=(c-P)/R.y;g+=A*.55*exp(-dot(d,d)*14.);
float v=clamp(g,0.,1.)*float(N-1)+bayer(ivec2(q)&7)-.5;
o=vec4(C[int(clamp(floor(v+.5),0.,float(N-1)))],1);}`

const DITHER = ["#14102a", "#4b2fd1", "#ff6fa5", "#ffe7c2"]
const SHAPES = { waves: 0, orb: 1, clouds: 2 }

export function DitherGradient({ colors = DITHER, shape = "waves", pixel = 3, interactive = true, speed = 1, paused = false, seed = 1, time, loop = 14, children, className, style }: DitherGradientProps) {
  const host = useRef<HTMLDivElement>(null), fb = useRef<HTMLDivElement>(null)
  const now = { colors, shape, pixel, interactive, speed, paused, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const el = host.current!, back = fb.current!
    const cv = document.createElement("canvas")
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .8s;image-rendering:pixelated"
    const gl = cv.getContext("webgl2", { antialias: false, powerPreference: "low-power", preserveDrawingBuffer: opts.current.time != null })
    if (!gl) return
    const lose = () => gl.getExtension("WEBGL_lose_context")?.loseContext()
    const pg = gl.createProgram()!
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
      const sh = gl.createShader(k)!
      gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(pg, sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(sh))
    }
    gl.linkProgram(pg)
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { lose(); return }
    gl.useProgram(pg)
    el.appendChild(cv)
    const U = (n: string) => gl.getUniformLocation(pg, n)
    const px = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    if (calm) cv.style.transition = back.style.transition = "none"
    let raf = 0, last = 0, clock = 0, seen = false, lost = false, key = "", dpr = 1
    const ptr = { x: -1e4, y: -1e4, a: 0, to: 0 }
    const draw = () => {
      const o = opts.current
      if (o.colors.join() !== key) {
        key = o.colors.join()
        const list = o.colors.slice(0, 4), a = new Float32Array(12)
        if (list.length < 2) list.push("#fff")
        list.forEach((c, i) => {
          px.clearRect(0, 0, 1, 1); px.fillStyle = "#000"; px.fillStyle = c; px.fillRect(0, 0, 1, 1)
          const d = px.getImageData(0, 0, 1, 1).data
          for (let j = 0; j < 3; j++) a[i * 3 + j] = d[j] / 255
        })
        gl.uniform3fv(U("C"), a); gl.uniform1i(U("N"), list.length)
      }
      gl.uniform2f(U("R"), cv.width, cv.height)
      gl.uniform1f(U("T"), ((((o.time ?? clock) / Math.max(1, o.loop)) % 1) + 1) % 1 * 6.2831853)
      gl.uniform2f(U("K"), ((o.seed * 0.618034) % 1) * 61, ((o.seed * 0.754878) % 1) * 47)
      gl.uniform1f(U("S"), Math.max(1, Math.round(o.pixel * dpr)))
      gl.uniform1i(U("M"), SHAPES[o.shape] ?? 0)
      gl.uniform2f(U("P"), ptr.x, cv.height - ptr.y)
      gl.uniform1f(U("A"), ptr.a)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      cv.style.opacity = "1"; back.style.opacity = "0"
    }
    const moving = () => { const o = opts.current; return !calm && !o.paused && o.time == null }
    const busy = () => Math.abs(ptr.a - ptr.to) > 0.002
    const frame = (ms: number) => {
      raf = 0
      if (lost) return
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0
      last = ms
      if (moving()) clock += dt * opts.current.speed
      ptr.a += (ptr.to - ptr.a) * Math.min(1, dt * 5)
      draw()
      if (seen && (moving() || busy())) raf = requestAnimationFrame(frame)
      else last = 0
    }
    const go = () => {
      if (lost || !seen) return
      if (moving() || busy()) { if (!raf) raf = requestAnimationFrame(frame) }
      else { cancelAnimationFrame(raf); raf = 0; draw() }
    }
    const onMove = (e: PointerEvent) => {
      if (calm || !opts.current.interactive) return
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height
      ptr.to = inside ? 1 : 0
      if (inside) { ptr.x = x * dpr; ptr.y = y * dpr }
      go()
    }
    const ro = new ResizeObserver(() => {
      dpr = Math.min(2, devicePixelRatio || 1)
      cv.width = Math.max(1, Math.round(el.clientWidth * dpr)); cv.height = Math.max(1, Math.round(el.clientHeight * dpr))
      gl.viewport(0, 0, cv.width, cv.height)
      if (!lost) draw()
    })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() })
    const onLost = () => { lost = true; cv.style.opacity = "0"; back.style.opacity = "1" }
    cv.addEventListener("webglcontextlost", onLost)
    ro.observe(el); io.observe(el)
    addEventListener("pointermove", onMove, { passive: true })
    kick.current = go
    return () => {
      kick.current = undefined; lost = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      removeEventListener("pointermove", onMove); cv.removeEventListener("webglcontextlost", onLost); lose(); cv.remove()
    }
  }, [])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={fb} aria-hidden="true" style={{ position: "absolute", inset: 0, background: `linear-gradient(0deg, ${colors.join(", ")})`, transition: "opacity .8s" }} />
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
