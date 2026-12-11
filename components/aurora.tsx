// Aurora: soft bands of coloured light that drift and shimmer across the page, drawn by a small WebGL shader.
// From SenUI (https://senui.app/components/aurora/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type AuroraProps = {
  /** Colours of the light, from the lowest band to the highest. Up to 6. */
  colors?: string[]
  /** How many bands of light, 1 to 5. */
  bands?: number
  /** Brightness of the light. 1 is the default glow. */
  intensity?: number
  /** Multiplies the speed of the drift. 2 is twice as fast. */
  speed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** A different seed gives a different sky. */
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

// Light only: the page shows through. The time dependence is all sin/cos of T, so it loops.
const FS = `#version 300 es
precision highp float;
uniform vec2 R,K;uniform float T,B,I;uniform vec3 C[6];uniform int N;out vec4 o;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec3 pal(float x){float y=clamp(x,0.,1.)*float(N-1);int i=min(int(y),N-2);return mix(C[i],C[i+1],y-float(i));}
void main(){
vec2 u=gl_FragCoord.xy/R,w=vec2(cos(T),sin(T));float x=u.x*R.x/R.y;vec3 L=vec3(0);
for(int k=0;k<5;k++){
float f=float(k);if(f>=B)break;
float s=f*1.7+K.x,t=B>1.?f/(B-1.):.5;
float c=.24+.38*t+.09*sin(x*1.2+T+s)+.05*sin(x*2.7-2.*T+s*1.9)+.14*(n(vec2(x*.9+s,f*4.)+w*.6)-.5);
float d=u.y-c;
float e=d<0.?exp(-d*d*600.):exp(-d*(4.5+3.*t));
float r=.3+.7*n(vec2(x*24.+s*9.+1.3*w.x,f*7.+1.3*w.y));
float m=smoothstep(.15,.85,n(vec2(x*.8-s,f*3.+K.y)+w*.45));
L+=pal(t*.75+max(d,0.)*1.3)*e*r*m*(.6+.4*t);}
L*=I*smoothstep(0.,.2,u.y)*(1.-smoothstep(.75,1.,u.y));
vec3 s=pow(clamp(L,0.,1.),vec3(.4545));
s=clamp(s+(h(gl_FragCoord.xy+T*61.)-.5)/255.,0.,1.);
o=vec4(s,max(s.r,max(s.g,s.b)));}`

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

const AURORA = ["#3cf0a0", "#1fb8c9", "#6b4dff", "#d94cff"]

export function Aurora({ colors = AURORA, bands = 3, intensity = 1, speed = 1, paused = false, seed = 1, time, loop = 12, children, className, style }: AuroraProps) {
  const host = useRef<HTMLDivElement>(null), fb = useRef<HTMLDivElement>(null)
  const now = { colors, bands, intensity, speed, paused, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const r = run(host.current!, fb.current!, FS, () => opts.current, (gl, u) => {
      gl.uniform1f(u("B"), Math.max(1, Math.min(5, Math.round(opts.current.bands))))
      gl.uniform1f(u("I"), opts.current.intensity)
    })
    if (!r) return
    kick.current = r.kick
    return () => { kick.current = undefined; r.stop() }
  }, [])
  const glow = colors.slice(0, 3).map((c, i) => `radial-gradient(60% 40% at ${25 + i * 25}% ${62 - i * 8}%, color-mix(in srgb, ${c} 38%, transparent), transparent)`).join(",")
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={fb} aria-hidden="true" style={{ position: "absolute", inset: 0, background: glow, transition: "opacity .8s" }} />
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
