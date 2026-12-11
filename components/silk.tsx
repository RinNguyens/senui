// Silk: glossy silk that folds and flows slowly, lit from above, drawn by a small WebGL shader.
// From SenUI (https://senui.app/components/silk/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type SilkProps = {
  /** The cloth from its deepest shadow to its brightest highlight, 2 to 6 colours. */
  colors?: string[]
  /** How many folds. 1 is a few broad ones; 2 is twice as many. */
  folds?: number
  /** Strength of the gloss, 0 (matte) to 1.5. */
  sheen?: number
  /** Multiplies the speed of the flow. 2 is twice as fast. */
  speed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** A different seed lays the folds differently. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds in one cycle of the motion. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the silk. */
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

// A height field of warped ridges; its slope gives a normal, the normal gives light and gloss.
const FS = `#version 300 es
precision highp float;
uniform vec2 R,K;uniform float T,Z,L;uniform vec3 C[6];uniform int N;out vec4 o;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 pal(float x){float y=clamp(x,0.,1.)*float(N-1);int i=min(int(y),N-2);return mix(C[i],C[i+1],y-float(i));}
float H(vec2 p){
float w=1.2*sin(p.y*.7+T+K.x)+.6*sin(p.x*.8-p.y*.45-T+K.y)+.3*sin(p.y*1.7+p.x*.5+2.*T);
float f=p.x*1.3+p.y*.5+w;
return sin(f)+.25*sin(2.*f+.7*sin(p.y*.9-T));}
void main(){
vec2 u=gl_FragCoord.xy/R,p=(gl_FragCoord.xy-.5*R)/R.y*3.5*Z;
float e=.015,a=H(p);
vec3 n=normalize(vec3(-(H(p+vec2(e,0))-a)/e,-(H(p+vec2(0,e))-a)/e,1.8));
vec3 l=normalize(vec3(-.5,.6,.65)),m=normalize(l+vec3(0,0,1));
float d=max(dot(n,l),0.)*.82+.18*(.5+.5*a);
float s=pow(max(dot(n,m),0.),26.)*L,g=pow(max(1.-n.z,0.),1.4)*L*.5;
vec3 c=pal(pow(d,1.25))+(s+g)*mix(C[N-1],vec3(1),.5);
c*=1.-.35*dot(u-.5,u-.5);
vec3 v=pow(clamp(c,0.,1.),vec3(.4545))+(h(gl_FragCoord.xy+T*59.)-.5)/255.;
o=vec4(clamp(v,0.,1.),1.);}`

const SILK = ["#2a0710", "#8e1530", "#d9485c", "#f6c9b0"]

export function Silk({ colors = SILK, folds = 1, sheen = 1, speed = 1, paused = false, seed = 1, time, loop = 12, children, className, style }: SilkProps) {
  const host = useRef<HTMLDivElement>(null), fb = useRef<HTMLDivElement>(null)
  const now = { colors, folds, sheen, speed, paused, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const r = run(host.current!, fb.current!, FS, () => opts.current, (gl, u) => {
      gl.uniform1f(u("Z"), Math.max(0.2, opts.current.folds))
      gl.uniform1f(u("L"), opts.current.sheen)
    })
    if (!r) return
    kick.current = r.kick
    return () => { kick.current = undefined; r.stop() }
  }, [])
  const [a = "#000", b = a, c = b] = colors
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={fb} aria-hidden="true" style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(115deg, ${a}, ${b} 9%, ${c} 13%, ${b} 18%, ${a} 26%)`, transition: "opacity .8s" }} />
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
