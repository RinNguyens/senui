// Mesh Gradient: four to six colour points that wander slowly and blend into each other, with optional film grain, drawn by a small WebGL shader.
// From SenUI (https://senui.app/components/mesh-gradient/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type MeshGradientProps = {
  /** One colour per point, 2 to 6. Four to six look best. */
  colors?: string[]
  /** Film grain over the colours, 0 (none) to 1. */
  grain?: number
  /** How much the blend bends and swirls, 0 (round blobs) to 1. */
  warp?: number
  /** Multiplies the speed of the drift. 2 is twice as fast. */
  speed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** A different seed places the points differently. */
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

type Base = { colors: string[]; speed: number; paused: boolean; seed: number; time?: number; loop: number }
type Uni = (name: string) => WebGLUniformLocation | null

const VS = "#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}"

/** Runs a fragment shader over a canvas in `host`. Returns null when WebGL2 is missing, so the CSS fallback stays. */
function run(host: HTMLElement, fb: HTMLElement, frag: string, get: () => Base, set: (gl: WebGL2RenderingContext, u: Uni) => void, busy = () => false) {
  const cv = document.createElement("canvas")
  cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .8s"
  const gl = cv.getContext("webgl2", { antialias: false, premultipliedAlpha: true, powerPreference: "low-power", preserveDrawingBuffer: get().time != null })
  if (!gl) return null
  const lose = () => gl.getExtension("WEBGL_lose_context")?.loseContext()
  const p = gl.createProgram()!
  for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, frag]] as const) {
    const sh = gl.createShader(k)!
    gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(sh))
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { lose(); return null }
  gl.useProgram(p)
  host.appendChild(cv)
  const loc = new Map<string, WebGLUniformLocation | null>()
  const u: Uni = (n) => { if (!loc.has(n)) loc.set(n, gl.getUniformLocation(p, n)); return loc.get(n)! }
  const px = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
  if (calm) cv.style.transition = fb.style.transition = "none"
  let raf = 0, last = 0, clock = 0, seen = false, lost = false, key = ""
  const draw = () => {
    const o = get()
    if (o.colors.join() !== key) {
      key = o.colors.join()
      const list = o.colors.length > 1 ? o.colors.slice(0, 6) : [o.colors[0] ?? "#888", o.colors[0] ?? "#888"]
      const a = new Float32Array(18)
      list.forEach((c, i) => {
        px.clearRect(0, 0, 1, 1); px.fillStyle = "#000"; px.fillStyle = c; px.fillRect(0, 0, 1, 1)
        const d = px.getImageData(0, 0, 1, 1).data
        for (let j = 0; j < 3; j++) a[i * 3 + j] = (d[j] / 255) ** 2.2
      })
      gl.uniform3fv(u("C"), a); gl.uniform1i(u("N"), list.length)
    }
    gl.uniform2f(u("R"), cv.width, cv.height)
    gl.uniform1f(u("T"), ((((o.time ?? clock) / Math.max(0.5, o.loop)) % 1) + 1) % 1 * 6.2831853)
    gl.uniform2f(u("K"), ((o.seed * 0.618034) % 1) * 61, ((o.seed * 0.754878) % 1) * 47)
    set(gl, u)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    cv.style.opacity = "1"; fb.style.opacity = "0"
  }
  const moving = () => { const o = get(); return !calm && !o.paused && o.time == null }
  const frame = (ms: number) => {
    raf = 0
    if (lost) return
    if (last && moving()) clock += Math.min(0.1, (ms - last) / 1000) * get().speed
    last = ms
    draw()
    if (seen && (moving() || busy())) raf = requestAnimationFrame(frame)
    else last = 0
  }
  // Not animating (a set time, paused, reduced motion): draw now, so a recorder can copy the frame at once.
  const kick = () => {
    if (lost) return
    if (moving() || busy()) { if (!raf) raf = requestAnimationFrame(frame) }
    else { cancelAnimationFrame(raf); raf = 0; draw() }
  }
  const ro = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight
    const d = Math.min(2, devicePixelRatio || 1, Math.sqrt(6e6 / Math.max(1, w * h)))
    cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d))
    gl.viewport(0, 0, cv.width, cv.height)
    if (!lost) draw()
  })
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick() })
  const onLost = () => { lost = true; cv.style.opacity = "0"; fb.style.opacity = "1" }
  cv.addEventListener("webglcontextlost", onLost)
  ro.observe(host); io.observe(host)
  return {
    kick,
    stop() { lost = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); cv.removeEventListener("webglcontextlost", onLost); lose(); cv.remove() },
  }
}

// Each point circles its own home on whole-number multiples of T, so the motion loops.
const FS = `#version 300 es
precision highp float;
uniform vec2 R,K;uniform float T,G,W;uniform vec3 C[6];uniform int N;out vec4 o;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
vec2 u=gl_FragCoord.xy/R;float a=R.x/R.y;vec2 p=vec2((u.x-.5)*a,u.y-.5);
p+=W*vec2(.11*sin(p.y*3.1+T+K.x)+.04*sin(p.y*6.3-2.*T),.11*sin(p.x*2.7-T+K.y)+.04*cos(p.x*5.9+2.*T));
vec3 c=vec3(0);float s=0.;
for(int i=0;i<6;i++){if(i>=N)break;
float f=float(i),e=mod(f,2.),g=f/float(N)*6.2832+K.x;
vec2 q=vec2(cos(g)*a*.3,sin(g)*.28)+vec2(.18*a*cos(T*(1.+e)+h(vec2(f,K.y))*6.28),.14*sin(T*(2.-e)+h(vec2(K.y,f))*6.28));
float w=1./(pow(length(p-q),2.6)+.003);
c+=C[i]*w;s+=w;}
vec3 v=pow(c/s,vec3(.4545));
v+=G*(h(gl_FragCoord.xy*1.37+K)-.5)*.2+(h(gl_FragCoord.xy+T*53.)-.5)/255.;
o=vec4(clamp(v,0.,1.),1.);}`

const MESH = ["#f4c9a7", "#ef7a6a", "#b45fa8", "#5a6ad8", "#9fd3e0"]

export function MeshGradient({ colors = MESH, grain = 0.25, warp = 0.6, speed = 1, paused = false, seed = 1, time, loop = 12, children, className, style }: MeshGradientProps) {
  const host = useRef<HTMLDivElement>(null), fb = useRef<HTMLDivElement>(null)
  const now = { colors, grain, warp, speed, paused, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const r = run(host.current!, fb.current!, FS, () => opts.current, (gl, u) => {
      gl.uniform1f(u("G"), opts.current.grain)
      gl.uniform1f(u("W"), opts.current.warp)
    })
    if (!r) return
    kick.current = r.kick
    return () => { kick.current = undefined; r.stop() }
  }, [])
  const spots = colors.slice(0, 6).map((c, i, l) => {
    const g = (i / l.length) * 6.2832
    return `radial-gradient(circle at ${50 + 32 * Math.cos(g)}% ${50 - 30 * Math.sin(g)}%, ${c}, transparent 60%)`
  })
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={fb} aria-hidden="true" style={{ position: "absolute", inset: 0, background: `${spots.join(",")}, ${colors[0] ?? "#888"}`, transition: "opacity .8s" }} />
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
