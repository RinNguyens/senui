// Thinking Indicator: a shimmering "Thinking" line for an AI reply that streams its reasoning underneath, folds into "Thought for 12s" when it ends, and opens again to show it.
// From SenUI (https://senui.app/components/thinking-indicator/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-th{--sen-th-dim:color-mix(in oklab,currentColor 48%,transparent)}
.sen-th-head{display:inline-flex;align-items:center;gap:8px;margin:0 0 0 -6px;padding:4px 8px 4px 6px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background .15s}
div.sen-th-head{cursor:default}
button.sen-th-head:hover{background:color-mix(in oklab,currentColor 6%,transparent)}
.sen-th-head:focus-visible{outline:2px solid currentColor;outline-offset:1px}
.sen-th-label{font-weight:500;color:var(--sen-th-dim);animation:sen-th-pop .35s cubic-bezier(.2,.8,.3,1) both}
.sen-th[data-live] .sen-th-label{color:inherit;-webkit-text-fill-color:transparent;background:linear-gradient(90deg,var(--sen-th-dim) 0 34%,var(--sen-th-color) 46% 54%,var(--sen-th-dim) 66% 100%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;animation:sen-th-shine var(--sen-th-t) linear infinite}
.sen-th-mark{position:relative;flex:none;display:grid;place-items:center;width:18px;height:18px;color:var(--sen-th-color);animation:sen-th-pop .35s cubic-bezier(.3,1.5,.5,1) both}
.sen-th-mark:not([data-live]){color:var(--sen-th-dim)}
.sen-th-mark[data-live]:has(svg)::before{content:"";position:absolute;inset:-5px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in oklab,var(--sen-th-color) 28%,transparent),transparent);animation:sen-th-glow var(--sen-th-t) ease-in-out infinite}
.sen-th-mark svg{position:relative;overflow:visible}
.sen-th-mark path{transform-box:fill-box;transform-origin:center}
.sen-th-mark[data-live] .sen-th-big{animation:sen-th-turn var(--sen-th-t) cubic-bezier(.65,0,.35,1) infinite}
.sen-th-mark[data-live] .sen-th-small{animation:sen-th-tw var(--sen-th-t) ease-in-out infinite}
.sen-th-dots{position:relative;display:flex;gap:3px}
.sen-th-dots i{width:4px;height:4px;border-radius:50%;background:currentColor;animation:sen-th-dot var(--sen-th-t) cubic-bezier(.45,0,.55,1) infinite}
.sen-th-dots i:nth-child(2){animation-delay:calc(var(--sen-th-t)*.14)}
.sen-th-dots i:nth-child(3){animation-delay:calc(var(--sen-th-t)*.28)}
.sen-th-pulse{position:relative;width:8px;height:8px;border-radius:50%;background:currentColor;animation:sen-th-beat var(--sen-th-t) ease-in-out infinite}
.sen-th-pulse::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;animation:sen-th-ring var(--sen-th-t) ease-out infinite}
.sen-th-chev{opacity:.5;transition:transform .25s cubic-bezier(.2,.8,.3,1)}
[aria-expanded=true] .sen-th-chev{transform:rotate(90deg)}
.sen-th-body{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .4s cubic-bezier(.2,.8,.3,1),opacity .3s}
.sen-th-body[data-open]{grid-template-rows:1fr;opacity:1}
.sen-th-clip{min-height:0;overflow:hidden}
.sen-th-text{position:relative;margin:6px 0 2px 2px;padding:2px 0 2px 16px;color:color-mix(in oklab,currentColor 70%,transparent);font-size:.92em;line-height:1.6;white-space:pre-wrap}
.sen-th-text::before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;border-radius:2px;background:color-mix(in oklab,currentColor 13%,transparent)}
.sen-th[data-live] .sen-th-text{display:flex;flex-direction:column;justify-content:flex-end;max-height:calc(var(--sen-th-rows,5)*1.6em);overflow:hidden;-webkit-mask:linear-gradient(transparent,#000 2.6em) bottom/100% calc(var(--sen-th-rows,5)*1.6em + 4px) no-repeat;mask:linear-gradient(transparent,#000 2.6em) bottom/100% calc(var(--sen-th-rows,5)*1.6em + 4px) no-repeat}
.sen-th[data-live] .sen-th-text::before{background:linear-gradient(transparent 30%,var(--sen-th-color) 50%,transparent 70%) 0 0/100% 300% no-repeat,color-mix(in oklab,currentColor 13%,transparent);animation:sen-th-flow calc(var(--sen-th-t)*1.3) linear infinite}
.sen-th-caret{display:inline-block;width:.42em;height:.42em;margin-left:.35em;border-radius:50%;background:var(--sen-th-color);vertical-align:.08em;animation:sen-th-beat calc(var(--sen-th-t)*.6) ease-in-out infinite}
@keyframes sen-th-shine{from{background-position:100% 0}to{background-position:0 0}}
@keyframes sen-th-pop{from{opacity:0;transform:translateY(3px) scale(.92)}}
@keyframes sen-th-dot{0%,64%,100%{opacity:.28;transform:scale(.75)}32%{opacity:1;transform:translateY(-3px)}}
@keyframes sen-th-beat{50%{transform:scale(.7);opacity:.6}}
@keyframes sen-th-ring{from{transform:scale(.5);opacity:.8}to{transform:scale(1.35);opacity:0}}
@keyframes sen-th-turn{0%{transform:rotate(0) scale(1)}50%{transform:rotate(45deg) scale(.68)}100%{transform:rotate(90deg) scale(1)}}
@keyframes sen-th-tw{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.15;transform:scale(.3) rotate(45deg)}}
@keyframes sen-th-glow{50%{opacity:.4;transform:scale(.8)}}
@keyframes sen-th-flow{from{background-position:0 100%,0 0}to{background-position:0 0,0 0}}
@media (prefers-reduced-motion:reduce){.sen-th *,.sen-th *::before,.sen-th *::after{animation:none!important;transition:none!important}.sen-th[data-live] .sen-th-label{-webkit-text-fill-color:var(--sen-th-dim);background:none}}
`

const SPARK = "M8 0c.6 4.2 3.8 7.4 8 8-4.2.6-7.4 3.8-8 8-.6-4.2-3.8-7.4-8-8 4.2-.6 7.4-3.8 8-8z"
const time = (s: number) => (s < 60 ? s + "s" : Math.floor(s / 60) + "m " + (s % 60) + "s")

export type ThinkingIndicatorProps = {
  /** The model is thinking now. Set it to false when the answer starts. */
  thinking?: boolean
  /** Seconds it thought for. Left out, the indicator times it from thinking turning true to false. */
  seconds?: number
  /** Shown while thinking. */
  label?: string
  /** The line shown once it is done, given the seconds. */
  doneLabel?: (seconds?: number) => string
  /** The reasoning text, shown when opened. While thinking it scrolls up as it grows. */
  children?: ReactNode
  /** Shape beside the label while thinking. */
  variant?: "dots" | "pulse" | "spark"
  /** Open when you hold the state yourself. */
  open?: boolean
  /** Open at the start, when the indicator holds the state. */
  defaultOpen?: boolean
  /** Called when the reader opens or closes it. */
  onOpenChange?: (open: boolean) => void
  /** Colour of the shimmer and the shape. */
  color?: string
  /** Speed of the shimmer and the shape. */
  speed?: number
  /** Lines of reasoning left in view while it streams; older lines fade out above them. */
  rows?: number
  className?: string
  style?: CSSProperties
}

export function ThinkingIndicator({ thinking = true, seconds, label = "Thinking", doneLabel = (s) => (s === undefined ? "Thought" : "Thought for " + time(s)), children, variant = "spark", open, defaultOpen = false, onOpenChange, color = "currentColor", speed = 1, rows = 5, className, style }: ThinkingIndicatorProps) {
  const [inner, setInner] = useState(defaultOpen)
  const [took, setTook] = useState<number>()
  const start = useRef(0)
  const id = "sen-th" + useId()
  const shown = open ?? inner
  const can = children !== undefined && children !== null && children !== ""

  useEffect(() => {
    if (thinking) { start.current = performance.now(); return }
    if (!start.current) return
    // Done: keep how long it took, and fold the reasoning away.
    setTook(Math.max(1, Math.round((performance.now() - start.current) / 1000)))
    start.current = 0
    setInner(false)
  }, [thinking])

  const toggle = () => { setInner(!shown); onOpenChange?.(!shown) }
  const s = seconds ?? took
  // The spark: a large star that turns and breathes, and a small one that twinkles against it. Once done it rests, dimmed.
  const spark = <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><g transform="translate(.5 2.5) scale(.82)"><path className="sen-th-big" d={SPARK} /></g><g transform="translate(10.4 .2) scale(.36)"><path className="sen-th-small" d={SPARK} /></g></svg>
  const mark = !thinking || variant === "spark" ? spark
    : variant === "dots" ? <span className="sen-th-dots"><i /><i /><i /></span>
    : <span className="sen-th-pulse" />
  const head = (
    <>
      <span key={thinking ? "a" : "b"} className="sen-th-mark" data-live={thinking || undefined} aria-hidden="true">{mark}</span>
      <span key={thinking ? "c" : "d"} className="sen-th-label" aria-live="polite">{thinking ? label : doneLabel(s)}</span>
      {can && <svg className="sen-th-chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </>
  )
  return (
    <div className={"sen-th " + (className ?? "")} data-live={thinking || undefined} style={{ "--sen-th-color": color, "--sen-th-t": 1.8 / speed + "s", "--sen-th-rows": rows, ...style } as CSSProperties}>
      <style href="sen-thinking-indicator" precedence="default">{css}</style>
      {can ? <button type="button" className="sen-th-head" aria-expanded={shown} aria-controls={id} onClick={toggle}>{head}</button> : <div className="sen-th-head">{head}</div>}
      {can && (
        <div id={id} className="sen-th-body" data-open={shown || undefined} inert={!shown}>
          <div className="sen-th-clip"><div className="sen-th-text"><div>{children}{thinking && <i className="sen-th-caret" aria-hidden="true" />}</div></div></div>
        </div>
      )}
    </div>
  )
}
