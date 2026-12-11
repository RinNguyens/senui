// CallResponse: call and response, as in quan họ. Two voices' lines alternate left and right, each joined to the next by a curve, and they appear in turn as if being sung.
// From SenUI (https://senui.app/components/call-response/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-hat-doi-line { opacity: 0; }
.sen-hat-doi-link { stroke-dasharray: 1; stroke-dashoffset: 1; }
.sen-hat-doi[data-on] .sen-hat-doi-line { animation: sen-hat-doi-in .7s cubic-bezier(.2, .7, .3, 1) both; }
.sen-hat-doi[data-on] .sen-hat-doi-link { animation: sen-hat-doi-draw .6s ease-in-out both; }
@keyframes sen-hat-doi-in { from { opacity: 0; transform: translateX(var(--sen-from)); } to { opacity: 1; transform: none; } }
@keyframes sen-hat-doi-draw { to { stroke-dashoffset: 0; } }
@media (prefers-reduced-motion: reduce) {
  .sen-hat-doi .sen-hat-doi-line, .sen-hat-doi[data-on] .sen-hat-doi-line { opacity: 1; animation: none; }
  .sen-hat-doi .sen-hat-doi-link, .sen-hat-doi[data-on] .sen-hat-doi-link { stroke-dashoffset: 0; animation: none; }
}
`

export type CallResponseProps = {
  /** The lines in order. The first voice sings the odd ones, the second answers with the even ones. */
  lines: ReactNode[]
  /** The names of the two voices, shown small above their first line. */
  voices?: [string, string]
  /** The colours of the two voices. */
  colors?: [string, string]
  /** Seconds between one line and the next. */
  pace?: number
  /** Height in px of the curve between two lines. */
  gap?: number
  /** Start when it scrolls into view (default) or straight away. */
  inView?: boolean
  className?: string
  style?: CSSProperties
}

export function CallResponse({ lines, voices = ["Liền anh", "Liền chị"], colors = ["#3f8f7a", "#c8432e"], pace = 1.1, gap = 30, inView = true, className, style }: CallResponseProps) {
  const id = `sen-hat-doi-${useId().replace(/[^a-z0-9]/gi, "")}`
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !inView) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [inView])
  return (
    <div ref={ref} className={`sen-hat-doi${className ? ` ${className}` : ""}`} data-on={on || undefined} style={{ display: "flex", flexDirection: "column", ...style }}>
      <style href="sen-hat-doi" precedence="default">{css}</style>
      {lines.map((line, i) => {
        const right = i % 2 === 1, c = colors[i % 2]
        return (
          <div key={i} style={{ display: "contents" }}>
            {i > 0 && (
              // The thread from the end of one voice's line to the start of the other's answer.
              <svg aria-hidden="true" viewBox={`0 0 100 ${gap}`} preserveAspectRatio="none" width="100%" height={gap} style={{ display: "block", flex: "none", overflow: "visible" }}>
                <defs>
                  <linearGradient id={`${id}-${i}`} x1={right ? 0 : 1} x2={right ? 1 : 0} y1="0" y2="0"><stop offset="0" stopColor={colors[(i + 1) % 2]} /><stop offset="1" stopColor={c} /></linearGradient>
                </defs>
                <path className="sen-hat-doi-link" pathLength={1} d={right ? `M14 1C14 ${gap * 0.75} 86 ${gap * 0.25} 86 ${gap - 1}` : `M86 1C86 ${gap * 0.75} 14 ${gap * 0.25} 14 ${gap - 1}`}
                  fill="none" stroke={`url(#${id}-${i})`} strokeWidth={1.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ animationDelay: `${((i - 0.45) * pace).toFixed(2)}s` }} />
              </svg>
            )}
            <p className="sen-hat-doi-line" style={{ alignSelf: right ? "flex-end" : "flex-start", maxWidth: "82%", margin: 0, textAlign: right ? "right" : "left", [right ? "borderRight" : "borderLeft"]: `2px solid ${c}`, [right ? "paddingRight" : "paddingLeft"]: "0.7em", animationDelay: `${(i * pace).toFixed(2)}s`, "--sen-from": right ? "14px" : "-14px" } as CSSProperties}>
              {i < 2 && <span style={{ display: "block", marginBottom: "0.2em", color: c, fontSize: "0.68em", fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase" }}>{voices[i]}</span>}
              {line}
            </p>
          </div>
        )
      })}
    </div>
  )
}
