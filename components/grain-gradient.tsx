// Grain Gradient: a smooth gradient that turns slowly under a fine layer of moving film grain, drawn by a small, cheap WebGL shader.
// From SenUI (https://senui.app/components/grain-gradient/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type GrainGradientProps = {
  /** The colours of the gradient, in order, 2 to 6. */
  colors?: string[]
  /** "linear" sweeps across, "radial" spreads from a moving centre, "wave" bends in soft waves. */
  shape?: "linear" | "radial" | "wave"
  /** Strength of the grain, 0 (none) to 1. */
  grain?: number
  /** Multiplies the speed of the motion. 2 is twice as fast. The grain always runs at 24 frames a second. */
  speed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** A different seed starts the gradient at a different angle. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds in one cycle of the motion. A recording this long loops with no seam, grain included. */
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

// The grain is a new pattern every 24th of a second, counted within the loop, so it repeats too.
const FS = `#version 300 es
precision highp float;
uniform vec2 R,K;uniform float T,G,F;uniform int S;uniform vec3 C[6];uniform int N;out vec4 o;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 pal(float x){float y=clamp(x,0.,1.)*float(N-1);int i=min(int(y),N-2);return mix(C[i],C[i+1],y-float(i));}
void main(){
vec2 u=gl_FragCoord.xy/R;float a=R.x/R.y,x;vec2 p=vec2((u.x-.5)*a,u.y-.5);
if(S==1){vec2 c=vec2(.22*a*cos(T+K.x),.18*sin(T+K.y));x=length(p-c)/(.6*length(vec2(a,1.)));}
else if(S==2){x=.05+.9*(u.y+.1*sin(p.x*3.+T+K.x)+.05*sin(p.x*5.3-2.*T+K.y));}
else{float g=.8+.3*sin(T)+K.x;vec2 d=vec2(cos(g),sin(g));x=dot(p,d)/(abs(d.x)*a+abs(d.y))+.5;}
x+=.04*sin(p.x*4.+p.y*3.+2.*T+K.y);
vec3 v=pow(pal(x),vec3(.4545));
float f=floor(T/6.2831853*F);vec2 q=gl_FragCoord.xy+vec2(f*13.7,f*7.3);
float l=dot(v,vec3(.3,.59,.11));
v+=G*(h(q)+h(q+71.3)-1.)*.2*(1.-.6*abs(l-.5)*2.)+(h(gl_FragCoord.xy+f)-.5)/255.;
o=vec4(clamp(v,0.,1.),1.);}`

const GRAIN = ["#1d2b64", "#7b5ea7", "#f8a46b", "#fde2c4"]
const SHAPES = { linear: 0, radial: 1, wave: 2 }

export function GrainGradient({ colors = GRAIN, shape = "linear", grain = 0.35, speed = 1, paused = false, seed = 1, time, loop = 12, children, className, style }: GrainGradientProps) {
  const host = useRef<HTMLDivElement>(null), fb = useRef<HTMLDivElement>(null)
  const now = { colors, shape, grain, speed, paused, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const r = run(host.current!, fb.current!, FS, () => opts.current, (gl, u) => {
      const o = opts.current
      gl.uniform1i(u("S"), SHAPES[o.shape] ?? 0)
      gl.uniform1f(u("G"), o.grain)
      gl.uniform1f(u("F"), Math.max(1, Math.round(o.loop * 24)))
    })
    if (!r) return
    kick.current = r.kick
    return () => { kick.current = undefined; r.stop() }
  }, [])
  const list = colors.join(", ")
  const css = shape === "radial" ? `radial-gradient(circle at 50% 50%, ${list})` : `linear-gradient(${shape === "wave" ? 0 : 135}deg, ${list})`
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={fb} aria-hidden="true" style={{ position: "absolute", inset: 0, background: css, transition: "opacity .8s" }} />
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
