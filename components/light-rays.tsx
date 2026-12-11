// Light Rays: shafts of light falling from the top or a top corner through drifting haze, swaying slowly, drawn by a WebGL shader.
// From SenUI (https://senui.app/components/light-rays/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type LightRaysProps = {
  /** Colour of the light, from where it enters to where it fades, 2 to 6. */
  colors?: string[]
  /** Where the light comes from. */
  origin?: "top" | "top-left" | "top-right"
  /** Brightness of the light. 1 is the default. */
  intensity?: number
  /** How much drifting haze the light passes through, 0 (clear air) to 1. */
  haze?: number
  /** Multiplies the speed of the sway. 2 is twice as fast. */
  speed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** A different seed gives a different set of rays. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds in one cycle of the motion. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the light. */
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

// Rays are noise read along the angle from the source; the sway moves that angle back and forth.
const FS = `#version 300 es
precision highp float;
uniform vec2 R,K,O;uniform float T,I,Z;uniform vec3 C[6];uniform int N;out vec4 o;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*n(p);p=p*2.07+vec2(3.1,7.7);a*=.5;}return s/.875;}
vec3 pal(float x){float y=clamp(x,0.,1.)*float(N-1);int i=min(int(y),N-2);return mix(C[i],C[i+1],y-float(i));}
void main(){
vec2 u=gl_FragCoord.xy/R,w=vec2(cos(T),sin(T));float a=R.x/R.y;
vec2 d=vec2((u.x-O.x)*a,u.y-O.y),c=vec2((.5-O.x)*a,.35-O.y);
float r=length(d),t=atan(d.x,-d.y),m=atan(c.x,-c.y);
float s=t+.035*sin(T+K.x)+.015*sin(2.*T+r*3.);
float y=pow(n(vec2(s*13.+K.y,.6*w.x))*.65+n(vec2(s*29.+K.x,.6*w.y+3.))*.35,2.5)*2.4;
float k=1.-smoothstep(.45,1.35,abs(t-m)),f=1./(1.+r*r*1.6),z=fb(u*vec2(a,1.)*2.5+w*.5+K);
vec3 L=pal(r*.7)*I*k*(f*y*mix(1.,.3+1.4*z,Z)+exp(-r*2.2)*.45+Z*.12*z*f);
vec3 v=pow(clamp(L,0.,1.),vec3(.4545));
v=clamp(v+(h(gl_FragCoord.xy+T*61.)-.5)/255.,0.,1.);
o=vec4(v,max(v.r,max(v.g,v.b)));}`

const RAYS = ["#fff6e0", "#ffd9a0", "#ff9f6e"]
const FROM = { top: [0.5, 1.22], "top-left": [-0.06, 1.16], "top-right": [1.06, 1.16] }

export function LightRays({ colors = RAYS, origin = "top", intensity = 1, haze = 0.5, speed = 1, paused = false, seed = 1, time, loop = 14, children, className, style }: LightRaysProps) {
  const host = useRef<HTMLDivElement>(null), fb = useRef<HTMLDivElement>(null)
  const now = { colors, origin, intensity, haze, speed, paused, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const r = run(host.current!, fb.current!, FS, () => opts.current, (gl, u) => {
      const o = opts.current, [x, y] = FROM[o.origin] ?? FROM.top
      gl.uniform2f(u("O"), x, y)
      gl.uniform1f(u("I"), o.intensity)
      gl.uniform1f(u("Z"), o.haze)
    })
    if (!r) return
    kick.current = r.kick
    return () => { kick.current = undefined; r.stop() }
  }, [])
  const [x] = FROM[origin] ?? FROM.top
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={fb} aria-hidden="true" style={{ position: "absolute", inset: 0, background: `radial-gradient(80% 90% at ${x * 100}% 0%, color-mix(in srgb, ${colors[0] ?? "#fff"} 35%, transparent), transparent)`, transition: "opacity .8s" }} />
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
