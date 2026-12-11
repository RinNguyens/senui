// BrickLcd: the screen of a brick-game handheld (máy điện tử). Text or a number in dark block pixels on an olive LCD, with the faint ghost of every unlit pixel behind. Long text scrolls a column at a time.
// From SenUI (https://senui.app/components/brick-lcd/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react"

/** Calls `tick` every `ms` while `el` is on screen and the page is visible. `wake` runs each time it starts again. */
function every(el: Element, ms: number, tick: () => void, wake?: () => void) {
  let id = 0, seen = false
  const go = () => {
    const on = seen && !document.hidden
    if (on && !id) { wake?.(); id = window.setInterval(tick, ms) }
    else if (!on && id) { clearInterval(id); id = 0 }
  }
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() })
  io.observe(el)
  document.addEventListener("visibilitychange", go)
  return () => { clearInterval(id); io.disconnect(); document.removeEventListener("visibilitychange", go) }
}


// A 5 × 7 font. Each glyph is seven rows, top to bottom; a row is five pixels written as one base-32 digit.
const FONT: Record<string, string> = {
  "0": "ehjlphe", "1": "4c4444e", "2": "eh1248v", "3": "v2421he", "4": "26aiv22", "5": "vgu11he", "6": "68guhhe", "7": "v124888", "8": "ehhehhe", "9": "ehhf12c",
  A: "ehhhvhh", B: "uhhuhhu", C: "ehggghe", D: "sihhhis", E: "vgguggv", F: "vgguggg", G: "ehgnhhf", H: "hhhvhhh", I: "e44444e", J: "72222ic", K: "hikokih", L: "ggggggv", M: "hrllhhh",
  N: "hhpljhh", O: "ehhhhhe", P: "uhhuggg", Q: "ehhhlid", R: "uhhukih", S: "fgge11u", T: "v444444", U: "hhhhhhe", V: "hhhhha4", W: "hhhllla", X: "hha4ahh", Y: "hhha444", Z: "v1248gv",
  "-": "000v000", ".": "00000cc", ":": "0cc0cc0", "!": "4444404", "?": "eh12404", "/": "01248g0", "+": "044v440", ",": "0000c48",
}

/** The columns of a text, left to right, one blank column between letters. In each number, bit r is row r from the top. Accents are dropped (Đ becomes D) and letters upper-cased. */
export function lcdColumns(text: string): number[] {
  const plain = text.toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/Đ/g, "D")
  const cols: number[] = []
  for (const ch of plain) {
    const rows = [...(FONT[ch] ?? "0000000")].map((d) => parseInt(d, 32))
    if (cols.length) cols.push(0)
    for (let c = 0; c < 5; c++) cols.push(rows.reduce((bits, row, r) => bits | (((row >> (4 - c)) & 1) << r), 0))
  }
  return cols
}

// One pixel of the screen, on a 10-unit pitch: a square frame with a block in the middle.
const cell = (x: number, y: number) => `M${x} ${y}h9v9h-9zM${x + 1.6} ${y + 1.6}v5.8h5.8v-5.8zM${x + 3} ${y + 3}h3v3h-3z`

export type BrickLcdProps = {
  /** What the screen shows. */
  text?: string
  /** Width of the screen in pixels of the LCD. Left out, it fits the text. */
  columns?: number
  /** Where shorter text sits on a wider screen. */
  align?: "left" | "center" | "right"
  /** Scroll text that is wider than the screen. */
  scroll?: boolean
  /** Columns per second when it scrolls. */
  speed?: number
  /** Size of one LCD pixel in px at most. The screen shrinks to fit its container. */
  pixel?: number
  /** Colour of the lit pixels. */
  ink?: string
  /** Colour of the screen. */
  screen?: string
  /** How visible the unlit pixels are, from 0 to 1. */
  ghost?: number
  className?: string
  style?: CSSProperties
}

export function BrickLcd({ text = "HI-SCORE 9999", columns, align = "left", scroll = true, speed = 9, pixel = 6, ink = "#1b2414", screen = "#9fae86", ghost = 0.1, className, style }: BrickLcdProps) {
  const box = useRef<HTMLDivElement>(null)
  const id = `sen-dien-tu-${useId().replace(/[^a-z0-9]/gi, "")}`
  const cols = useMemo(() => lcdColumns(text), [text])
  const wide = Math.max(1, Math.round(columns ?? cols.length + 2))
  const runs = scroll && cols.length > wide
  const [shift, setShift] = useState(0)
  useEffect(() => {
    if (!runs || speed <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // The text goes round with a screen's width of blank after it.
    const loop = cols.length + wide
    const el = box.current
    if (!el) return
    const stop = every(el, 1000 / speed, () => setShift((s) => (s + 1) % loop))
    return () => { stop(); setShift(0) }
  }, [runs, speed, cols.length, wide])

  const start = runs ? -shift : align === "left" ? 1 : align === "right" ? wide - cols.length - 1 : Math.floor((wide - cols.length) / 2)
  let lit = ""
  for (let x = 0; x < wide; x++) {
    const i = runs ? (x - start) % (cols.length + wide) : x - start
    const bits = i >= 0 && i < cols.length ? cols[i] : 0
    for (let r = 0; r < 7; r++) if ((bits >> r) & 1) lit += cell(x * 10, r * 10)
  }
  const W = wide * 10 - 1
  return (
    <div ref={box} role="img" aria-label={text} className={className}
      style={{ boxSizing: "border-box", width: "100%", maxWidth: wide * pixel + 2 * pixel + 8, padding: pixel + 4, borderRadius: 5, background: screen, boxShadow: "inset 0 2px 7px rgb(0 0 0 / .4), inset 0 0 0 1px rgb(0 0 0 / .35), 0 1px 0 rgb(255 255 255 / .12)", ...style }}>
      <svg aria-hidden="true" viewBox={`0 0 ${W} 69`} width="100%" style={{ display: "block" }} fill={ink} fillRule="evenodd" shapeRendering="crispEdges">
        <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse"><path d={cell(0, 0)} /></pattern>
        <rect width={W} height="69" fill={`url(#${id})`} opacity={ghost} />
        <path d={lit} />
      </svg>
    </div>
  )
}
