// Tool Steps: the tool calls an agent makes, one row each, moving from waiting to running to done or failed, with how long each took and its details folded underneath.
// From SenUI (https://senui.app/components/tool-steps/). MIT.
import { useId, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-ts{margin:0;padding:0;list-style:none;--sen-ts-dim:color-mix(in oklab,currentColor 68%,transparent)}
.sen-ts-step{position:relative;display:flex;gap:10px;padding-bottom:var(--sen-ts-gap)}
.sen-ts-step:not(:last-child)::before,.sen-ts-step:not(:last-child)::after{content:"";position:absolute;left:9.25px;top:24px;bottom:2px;width:1.5px;border-radius:1px;background:color-mix(in oklab,currentColor 13%,transparent)}
.sen-ts-step:not(:last-child)::after{background:var(--sen-ts-color);transform:scaleY(0);transform-origin:top;transition:transform .6s cubic-bezier(.6,0,.2,1)}
.sen-ts-step[data-s=done]::after{transform:none}
.sen-ts-icon{flex:none;display:grid;place-items:center;width:20px;height:20px;margin-top:2px;color:var(--sen-ts-color);animation:sen-ts-pop .4s cubic-bezier(.3,1.6,.5,1) both}
.sen-ts-icon svg{display:block}
.sen-ts-wait{width:7px;height:7px;border-radius:50%;border:1.5px solid var(--sen-ts-dim);animation:none}
.sen-ts-spin{width:13px;height:13px;border-radius:50%;border:2px solid color-mix(in oklab,currentColor 18%,transparent);border-top-color:var(--sen-ts-color);animation:sen-ts-spin .8s linear infinite}
.sen-ts-check{stroke-dasharray:12;animation:sen-ts-draw .45s .1s cubic-bezier(.6,0,.3,1) both}
.sen-ts-step[data-s=error] .sen-ts-icon{color:#e5484d}
.sen-ts-main{flex:1;min-width:0}
.sen-ts-head{display:flex;align-items:baseline;gap:8px;width:100%;margin:0;padding:2px 6px;margin-left:-6px;border:0;border-radius:7px;background:none;color:inherit;font:inherit;text-align:left;line-height:1.45}
button.sen-ts-head{cursor:pointer;transition:background .15s}
button.sen-ts-head:hover{background:color-mix(in oklab,currentColor 6%,transparent)}
.sen-ts-head:focus-visible{outline:2px solid currentColor;outline-offset:0}
.sen-ts-title{min-width:0;transition:color .3s}
.sen-ts-step[data-s=pending] .sen-ts-title{color:var(--sen-ts-dim)}
.sen-ts-step[data-s=running] .sen-ts-title{color:transparent;background:linear-gradient(90deg,var(--sen-ts-dim) 0 38%,currentColor 50%,var(--sen-ts-dim) 62% 100%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;animation:sen-ts-shine 1.8s linear infinite}
.sen-ts-tool{font:11.5px ui-monospace,SFMono-Regular,Menlo,monospace;padding:1px 6px;border-radius:5px;background:color-mix(in oklab,currentColor 7%,transparent);color:var(--sen-ts-dim);white-space:nowrap}
.sen-ts-time{margin-left:auto;font-size:12px;color:var(--sen-ts-dim);font-variant-numeric:tabular-nums;white-space:nowrap;animation:sen-ts-fade .4s both}
.sen-ts-chev{flex:none;align-self:center;color:var(--sen-ts-dim);transition:transform .25s cubic-bezier(.2,.8,.3,1)}
[aria-expanded=true] .sen-ts-chev{transform:rotate(90deg)}
.sen-ts-body{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .35s cubic-bezier(.2,.8,.3,1),opacity .25s}
.sen-ts-body[data-open]{grid-template-rows:1fr;opacity:1}
.sen-ts-clip{min-height:0;overflow:hidden}
.sen-ts-detail{margin:6px 0 2px;padding:10px 12px;border-radius:10px;background:color-mix(in oklab,currentColor 5%,transparent);font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:16em;overflow:auto}
.sen-ts-step[data-s=error] .sen-ts-detail{background:color-mix(in oklab,#e5484d 9%,transparent)}
.sen-ts-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@keyframes sen-ts-pop{from{opacity:0;transform:scale(.4)}}
@keyframes sen-ts-spin{to{transform:rotate(1turn)}}
@keyframes sen-ts-draw{from{stroke-dashoffset:12}}
@keyframes sen-ts-fade{from{opacity:0;transform:translateX(4px)}}
@keyframes sen-ts-shine{from{background-position:100% 0}to{background-position:0 0}}
@media (prefers-reduced-motion:reduce){.sen-ts *,.sen-ts ::after{animation:none!important;transition:none!important}.sen-ts-step[data-s=running] .sen-ts-title{color:inherit;background:none}}
`

export type ToolStatus = "pending" | "running" | "done" | "error"
export type ToolStep = {
  id: string | number
  /** What the step does, in words: "Search the web". */
  title: ReactNode
  status: ToolStatus
  /** Name of the tool, shown small beside the title: "web_search". */
  tool?: string
  /** Milliseconds it took. Shown once known. */
  duration?: number
  /** Input, output or error, shown when the row is opened. */
  detail?: ReactNode
}

const ms = (t: number) => (t < 1000 ? Math.round(t) + "ms" : t < 60000 ? (t / 1000).toFixed(1) + "s" : Math.floor(t / 60000) + "m " + Math.round((t % 60000) / 1000) + "s")

export type ToolStepsProps = {
  /** The calls, in the order they were made. */
  steps: ToolStep[]
  /** Colour of the spinner, the ticks and the line between finished steps. */
  color?: string
  /** Less room between rows. */
  dense?: boolean
  /** Ids of the rows open at the start. */
  defaultOpen?: (string | number)[]
  /** Words a screen reader hears for each status. */
  statusText?: Record<ToolStatus, string>
  /** What a screen reader calls the list. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function ToolSteps({ steps, color = "currentColor", dense = false, defaultOpen = [], statusText = { pending: "Waiting", running: "Running", done: "Done", error: "Failed" }, label = "Steps", className, style }: ToolStepsProps) {
  const [open, setOpen] = useState(() => new Set(defaultOpen))
  const uid = "sen-ts" + useId()
  const flip = (id: string | number) => setOpen((o) => { const n = new Set(o); if (!n.delete(id)) n.add(id); return n })
  return (
    <ol className={"sen-ts " + (className ?? "")} aria-label={label} aria-live="polite" style={{ "--sen-ts-color": color, "--sen-ts-gap": dense ? "4px" : "12px", ...style } as CSSProperties}>
      <style href="sen-tool-steps" precedence="default">{css}</style>
      {steps.map((s, i) => {
        const can = s.detail !== undefined && s.detail !== null
        const shown = can && open.has(s.id)
        const id = uid + i
        const head = (
          <>
            <span className="sen-ts-title">{s.title}</span>
            <span className="sen-ts-sr">{statusText[s.status]}</span>
            {s.tool && <code className="sen-ts-tool">{s.tool}</code>}
            {s.duration !== undefined && s.status !== "running" && s.status !== "pending" && <span key={s.status} className="sen-ts-time">{ms(s.duration)}</span>}
            {can && <svg className="sen-ts-chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          </>
        )
        return (
          <li key={s.id} className="sen-ts-step" data-s={s.status}>
            <span key={s.status} className="sen-ts-icon" aria-hidden="true">
              {s.status === "pending" ? <span className="sen-ts-wait" />
                : s.status === "running" ? <span className="sen-ts-spin" />
                : s.status === "done" ? <svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".14" /><path className="sen-ts-check" d="M6 10.3l2.7 2.7L14 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                : <svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".14" /><path d="M7 7l6 6M13 7l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>}
            </span>
            <div className="sen-ts-main">
              {can ? <button type="button" className="sen-ts-head" aria-expanded={shown} aria-controls={id} onClick={() => flip(s.id)}>{head}</button> : <div className="sen-ts-head">{head}</div>}
              {can && <div id={id} className="sen-ts-body" data-open={shown || undefined} inert={!shown}><div className="sen-ts-clip"><div className="sen-ts-detail">{s.detail}</div></div></div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
