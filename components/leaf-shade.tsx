// Leaf Shade: afternoon sun through the leaves of an almond tree on a limewashed wall. Two layers of leaf shadows sway in the wind, the far one softer than the near.
// From SenUI (https://senui.app/components/leaf-shade/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type LeafShadeProps = {
  /** Colour of the sunlit wall. */
  color?: string
  /** Colour the shadows lean towards. */
  shade?: string
  /** How much of the wall the leaves cover, 0.1 to 1. */
  density?: number
  /** How soft the shadow edges are, 0 (crisp) to 1 (blurred). */
  blur?: number
  /** How hard the wind sways the leaves, 0 to 1. */
  wind?: number
  /** Size of the leaves. 2 is twice as large. */
  scale?: number
  /** Multiplies the speed of the wind. 2 is twice as fast. */
  speed?: number
  /** Stops the leaves at the current frame. */
  paused?: boolean
  /** A different seed grows a different tree. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds in one cycle of the wind. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the wall. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

const VS = "#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}"

// One leaf per cell where the clump mask allows it, wider towards the tip like an almond leaf,
// turning a little on its own whole-number multiple of T, so the wind loops.
const FS = `#version 300 es
precision highp float;
uniform vec2 R,K;uniform float T,D,B,W,Z;uniform vec3 C[2];out vec4 o;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h3(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float canopy(vec2 p,float soft,float k){
p+=W*vec2(.07*sin(T+p.y*.35+k),.04*sin(2.*T+p.x*.3+k));
vec2 g=floor(p),f=fract(p);float s=0.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
vec2 e=vec2(x,y),id=g+e;vec3 r=h3(id+K+k*13.);
float m=.6*n(id*.21+K+k*5.)+.4*n(id*.5-K);
if(r.z>smoothstep(.9-D,1.25-D,m))continue;
float a=r.x*6.2832+W*.45*sin(T*floor(1.+r.y*3.)+r.z*6.2832);
vec2 c=f-(e+.5+(r.xy-.5)*.7);c=mat2(cos(a),-sin(a),sin(a),cos(a))*c;
float L=.5+.25*r.y,w=L*.4*(1.+.45*clamp(c.x/L,-1.,1.));
float d=(length(vec2(c.x/L,c.y/w))-1.)*min(L,w);
d=min(d,max(abs(c.y)-.015,abs(c.x+L+.1)-.12));
s=max(s,1.-smoothstep(-soft,soft,d));}
return s;}
void main(){
vec2 u=gl_FragCoord.xy/R,p=(gl_FragCoord.xy-.5*R)/R.y*6.5/Z;
float far=canopy(p*.7+vec2(3.1,1.7),.03+B*.2,1.),near=canopy(p,.01+B*.1,0.);
float sh=max(near,far*.55);
float wash=.5*n(p*2.3+K)+.5*n(p*9.-K);
vec3 wall=C[0]*(.94+.08*wash);
vec3 lit=wall*(1.04+.08*(u.x+u.y-1.));
vec3 dark=mix(wall*.92,C[1],.78);
vec3 c=mix(lit,dark,sh*.9);
c+=(h(gl_FragCoord.xy)-.5)*.03;
o=vec4(clamp(c,0.,1.),1);}`

export function LeafShade({ color = "#efc66b", shade = "#8a6544", density = 0.6, blur = 0.35, wind = 0.5, scale = 1, speed = 1, paused = false, seed = 1, time, loop = 10, children, className, style }: LeafShadeProps) {
  const host = useRef<HTMLDivElement>(null), fb = useRef<HTMLDivElement>(null)
  const now = { color, shade, density, blur, wind, scale, speed, paused, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const el = host.current!, back = fb.current!
    const cv = document.createElement("canvas")
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .8s"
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
    let raf = 0, last = 0, clock = 0, seen = false, lost = false, key = ""
    const rgb = (c: string) => {
      px.clearRect(0, 0, 1, 1); px.fillStyle = "#000"; px.fillStyle = c; px.fillRect(0, 0, 1, 1)
      const d = px.getImageData(0, 0, 1, 1).data
      return [d[0] / 255, d[1] / 255, d[2] / 255]
    }
    const draw = () => {
      const o = opts.current
      if (o.color + o.shade !== key) { key = o.color + o.shade; gl.uniform3fv(U("C"), [...rgb(o.color), ...rgb(o.shade)]) }
      gl.uniform2f(U("R"), cv.width, cv.height)
      gl.uniform1f(U("T"), ((((o.time ?? clock) / Math.max(1, o.loop)) % 1) + 1) % 1 * 6.2831853)
      gl.uniform2f(U("K"), Math.floor(((o.seed * 0.618034) % 1) * 97), Math.floor(((o.seed * 0.754878) % 1) * 89))
      gl.uniform1f(U("D"), Math.max(0.1, Math.min(1, o.density)))
      gl.uniform1f(U("B"), o.blur)
      gl.uniform1f(U("W"), o.wind)
      gl.uniform1f(U("Z"), Math.max(0.2, o.scale))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      cv.style.opacity = "1"; back.style.opacity = "0"
    }
    const moving = () => { const o = opts.current; return !calm && !o.paused && o.time == null && o.wind > 0 }
    const frame = (ms: number) => {
      raf = 0
      if (lost) return
      if (last && moving()) clock += Math.min(0.1, (ms - last) / 1000) * opts.current.speed
      last = ms
      draw()
      if (seen && moving()) raf = requestAnimationFrame(frame)
      else last = 0
    }
    const go = () => {
      if (lost || !seen) return
      if (moving()) { if (!raf) raf = requestAnimationFrame(frame) }
      else { cancelAnimationFrame(raf); raf = 0; draw() }
    }
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth, hh = el.clientHeight
      const d = Math.min(2, devicePixelRatio || 1, Math.sqrt(5e6 / Math.max(1, w * hh)))
      cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(hh * d))
      gl.viewport(0, 0, cv.width, cv.height)
      if (!lost) draw()
    })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() })
    const onLost = () => { lost = true; cv.style.opacity = "0"; back.style.opacity = "1" }
    cv.addEventListener("webglcontextlost", onLost)
    ro.observe(el); io.observe(el)
    kick.current = go
    return () => { kick.current = undefined; lost = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); cv.removeEventListener("webglcontextlost", onLost); lose(); cv.remove() }
  }, [])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={fb} aria-hidden="true" style={{ position: "absolute", inset: 0, background: `radial-gradient(40% 30% at 30% 35%, ${shade}66, transparent), radial-gradient(35% 25% at 72% 70%, ${shade}55, transparent), ${color}`, transition: "opacity .8s" }} />
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
