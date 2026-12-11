// Pool Caustics: the net of light a rippling surface throws on the floor of a pool, over optional tiles, with a faint rainbow at its edges.
// From SenUI (https://senui.app/components/pool-caustics/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type PoolCausticsProps = {
  /** Three colours: deep water, shallow water, and the light. */
  colors?: string[]
  /** Size of the light cells. 2 is twice as large. */
  scale?: number
  /** Rainbow fringes at the edges of the light, 0 (none) to 1. */
  dispersion?: number
  /** Draws pool tiles under the water. */
  tiles?: boolean
  /** Multiplies the speed of the ripples. 2 is twice as fast. */
  speed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** A different seed ripples differently. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds in one cycle of the ripples. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the water. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

const VS = "#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}"

// Two layers of moving cells; light gathers on the cell borders, brightest where the layers cross.
// Every point moves on whole turns of T, so the ripples loop.
const FS = `#version 300 es
precision highp float;
uniform vec2 R,K;uniform float T,Z,D,G;uniform vec3 C[3];out vec4 o;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float web(vec2 p,float t){vec2 g=floor(p),f=fract(p);float a=8.,b=8.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=vec2(x,y),r=h2(g+e+K);vec2 c=e+.5+.38*sin(t+6.2832*r)-f;float d=dot(c,c);if(d<a){b=a;a=d;}else if(d<b)b=d;}
return 1.-smoothstep(0.,.32,sqrt(b)-sqrt(a));}
float light(vec2 p){
p+=.22*vec2(sin(p.y*1.3+T),cos(p.x*1.1-T));
float l1=web(p,T),l2=web(p*1.37+vec2(4.1,1.7),2.*T+1.);
return pow(l1,2.2)*.7+pow(l2,2.2)*.5+pow(l1*l2,1.3)*1.4;}
void main(){
vec2 u=gl_FragCoord.xy/R;vec2 p=(gl_FragCoord.xy-.5*R)/R.y*4.2/Z;
vec2 w=p+.22*vec2(sin(p.y*1.3+T),cos(p.x*1.1-T));
vec3 base=mix(C[0],C[1],smoothstep(-.1,1.1,u.y));
if(G>.5){vec2 t=abs(fract(w*1.6)-.5);float e=smoothstep(.47,.5,max(t.x,t.y));base=mix(base,base*.7+C[0]*.15,e*.8);}
vec2 s=vec2(.012,.006)*D*Z;
vec3 L=vec3(light(p-s),light(p),light(p+s));
float sh=.75+.25*sin(p.x*.7+p.y*.5+T);
vec3 c=base+C[2]*L*sh*.55;
c+=(h(gl_FragCoord.xy+T*40.)-.5)/255.;
o=vec4(clamp(c,0.,1.),1);}`

const POOL = ["#06496b", "#1ba3c6", "#e8fbff"]

export function PoolCaustics({ colors = POOL, scale = 1, dispersion = 0.5, tiles = true, speed = 1, paused = false, seed = 1, time, loop = 10, children, className, style }: PoolCausticsProps) {
  const host = useRef<HTMLDivElement>(null), fb = useRef<HTMLDivElement>(null)
  const now = { colors, scale, dispersion, tiles, speed, paused, seed, time, loop }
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
    const draw = () => {
      const o = opts.current
      if (o.colors.join() !== key) {
        key = o.colors.join()
        const a = new Float32Array(9)
        for (let i = 0; i < 3; i++) {
          px.clearRect(0, 0, 1, 1); px.fillStyle = "#000"; px.fillStyle = o.colors[i] ?? POOL[i]; px.fillRect(0, 0, 1, 1)
          const d = px.getImageData(0, 0, 1, 1).data
          for (let j = 0; j < 3; j++) a[i * 3 + j] = d[j] / 255
        }
        gl.uniform3fv(U("C"), a)
      }
      gl.uniform2f(U("R"), cv.width, cv.height)
      gl.uniform1f(U("T"), ((((o.time ?? clock) / Math.max(1, o.loop)) % 1) + 1) % 1 * 6.2831853)
      gl.uniform2f(U("K"), Math.floor(((o.seed * 0.618034) % 1) * 97), Math.floor(((o.seed * 0.754878) % 1) * 89))
      gl.uniform1f(U("Z"), Math.max(0.2, o.scale))
      gl.uniform1f(U("D"), o.dispersion)
      gl.uniform1f(U("G"), o.tiles ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      cv.style.opacity = "1"; back.style.opacity = "0"
    }
    const moving = () => { const o = opts.current; return !calm && !o.paused && o.time == null }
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
      const d = Math.min(2, devicePixelRatio || 1, Math.sqrt(4e6 / Math.max(1, w * hh)))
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
  const [deep, shallow, glow] = [colors[0] ?? POOL[0], colors[1] ?? POOL[1], colors[2] ?? POOL[2]]
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={fb} aria-hidden="true" style={{ position: "absolute", inset: 0, background: `radial-gradient(60% 50% at 50% 20%, ${glow}55, transparent), linear-gradient(0deg, ${deep}, ${shallow})`, transition: "opacity .8s" }} />
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
