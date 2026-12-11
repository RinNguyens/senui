// Chat Bubbles: a chat thread whose bubbles group by sender and slide in as they arrive, and which keeps the newest message in view unless you have scrolled up to read.
// From SenUI (https://senui.app/components/chat-bubbles/). MIT.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-cb{display:flex;flex-direction:column;align-items:flex-start;margin-top:2px}
.sen-cb[data-first]{margin-top:14px}
.sen-cb[data-me]{align-items:flex-end}
.sen-cb-b{max-width:min(80%,34em);box-sizing:border-box;padding:.5em .85em;border-radius:var(--sen-cb-r,18px);background:color-mix(in oklab,currentColor 8%,transparent);line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;transform-origin:0 100%;animation:sen-cb-in .45s cubic-bezier(.2,.9,.3,1.2) both}
.sen-cb[data-me] .sen-cb-b{background:var(--sen-cb-color,#2f6feb);color:var(--sen-cb-ink,#fff);transform-origin:100% 100%}
.sen-cb:not([data-me]):not([data-first]) .sen-cb-b{border-top-left-radius:5px}
.sen-cb:not([data-me]):not([data-last]) .sen-cb-b{border-bottom-left-radius:5px}
.sen-cb[data-me]:not([data-first]) .sen-cb-b{border-top-right-radius:5px}
.sen-cb[data-me]:not([data-last]) .sen-cb-b{border-bottom-right-radius:5px}
.sen-cb-name,.sen-cb-time{font-size:11.5px;opacity:.55;margin:0 .9em 3px}
.sen-cb-time{margin:4px .9em 0;font-variant-numeric:tabular-nums;animation:sen-cb-fade .4s .15s both}
.sen-cb-dots{display:flex;gap:4px;padding:.35em 0}
.sen-cb-dots i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.35;animation:sen-cb-dot 1.2s ease-in-out infinite}
.sen-cb-dots i:nth-child(2){animation-delay:.15s}
.sen-cb-dots i:nth-child(3){animation-delay:.3s}
.sen-ct{position:relative;display:flex;flex-direction:column;min-height:0}
.sen-ct-box{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 12px 12px;scrollbar-width:thin}
.sen-ct-box:focus-visible{outline:2px solid currentColor;outline-offset:-2px;border-radius:inherit}
.sen-ct-list>:first-child{margin-top:8px}
.sen-ct-pill{position:absolute;left:50%;bottom:12px;display:flex;align-items:center;gap:6px;padding:6px 10px 6px 14px;border:0;border-radius:999px;background:var(--sen-cb-color);color:var(--sen-cb-ink);font:inherit;font-size:13px;font-weight:500;box-shadow:0 6px 20px -6px rgba(0,0,0,.35);cursor:pointer;transform:translateX(-50%);animation:sen-ct-pop .35s cubic-bezier(.2,.9,.3,1.3) both}
.sen-ct-pill:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@keyframes sen-cb-in{from{opacity:0;transform:translateY(10px) scale(.92)}}
@keyframes sen-cb-fade{from{opacity:0}}
@keyframes sen-cb-dot{0%,60%,100%{opacity:.3;transform:none}30%{opacity:.8;transform:translateY(-3px)}}
@keyframes sen-ct-pop{from{opacity:0;transform:translate(-50%,10px) scale(.9)}}
@media (prefers-reduced-motion:reduce){.sen-cb *,.sen-ct-pill{animation:none!important}}
`

export type ChatMessage = {
  id: string | number
  /** "user" sits on the right in the accent colour; anything else sits on the left. */
  from: "user" | "assistant" | (string & {})
  text: ReactNode
  /** Shown under the last bubble of a group, as given ("9:41"). */
  time?: string
  /** Shown above the first bubble of a group. */
  name?: string
}

export type ChatBubbleProps = {
  /** Who sent it. "user" sits on the right. */
  from?: string
  /** The message. */
  children?: ReactNode
  /** First bubble of a run from one sender: rounder top corner, name shown. */
  first?: boolean
  /** Last bubble of a run: rounder bottom corner, time shown. */
  last?: boolean
  /** Shown under the bubble when it is the last of its group. */
  time?: string
  /** Shown above the bubble when it is the first of its group. */
  name?: string
  /** Three dots instead of text: the other side is writing. */
  typing?: boolean
  /** Colour of the user's bubbles. */
  color?: string
  /** Text colour inside the user's bubbles. */
  ink?: string
  className?: string
  style?: CSSProperties
}

export function ChatBubble({ from = "assistant", children, first = true, last = true, time, name, typing, color, ink, className, style }: ChatBubbleProps) {
  return (
    <div className={"sen-cb " + (className ?? "")} data-me={from === "user" || undefined} data-first={first || undefined} data-last={last || undefined}
      style={color || ink ? ({ "--sen-cb-color": color, "--sen-cb-ink": ink, ...style } as CSSProperties) : style}>
      <style href="sen-chat-bubbles" precedence="default">{css}</style>
      {first && name && <div className="sen-cb-name">{name}</div>}
      <div className="sen-cb-b">{typing ? <span className="sen-cb-dots" role="img" aria-label="Writing"><i /><i /><i /></span> : children}</div>
      {last && time && <div className="sen-cb-time">{time}</div>}
    </div>
  )
}

export type ChatThreadProps = {
  /** The conversation, oldest first. */
  messages: ChatMessage[]
  /** Show the three-dot bubble at the end: a reply is being written. */
  typing?: boolean
  /** Colour of the user's bubbles and of the "new messages" pill. */
  color?: string
  /** Text colour on that colour. */
  ink?: string
  /** Corner radius of a bubble in px. */
  radius?: number
  /** Text of the pill shown when messages arrive while you are scrolled up. */
  newLabel?: (count: number) => string
  /** What a screen reader calls the thread. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function ChatThread({ messages, typing = false, color = "#2f6feb", ink = "#fff", radius = 18, newLabel = (n) => (n === 1 ? "1 new message" : n + " new messages"), label = "Conversation", className, style }: ChatThreadProps) {
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  // Following the newest message, until the reader scrolls up.
  const stuck = useRef(true)
  const seen = useRef(messages.length)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    const added = messages.length - seen.current
    seen.current = messages.length
    if (added <= 0) return
    // The reader's own message always brings them back to the bottom.
    if (messages[messages.length - 1].from === "user" && box.current) { stuck.current = true; setUnread(0); box.current.scrollTop = box.current.scrollHeight }
    else if (!stuck.current) setUnread((u) => u + added)
  }, [messages])

  // Any growth (a new bubble, a streamed word, a picture loading) keeps the bottom in view while following.
  useEffect(() => {
    const el = box.current, inner = list.current
    if (!el || !inner) return
    const ro = new ResizeObserver(() => { if (stuck.current) el.scrollTop = el.scrollHeight })
    ro.observe(inner)
    return () => ro.disconnect()
  }, [])

  const scrolled = () => {
    const el = box.current!
    stuck.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
    if (stuck.current) setUnread(0)
  }
  const down = () => {
    const el = box.current!
    el.scrollTo({ top: el.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }

  const n = messages.length
  return (
    <div className={"sen-ct " + (className ?? "")} style={{ "--sen-cb-color": color, "--sen-cb-ink": ink, "--sen-cb-r": radius + "px", ...style } as CSSProperties}>
      <style href="sen-chat-bubbles" precedence="default">{css}</style>
      <div ref={box} className="sen-ct-box" role="log" aria-label={label} tabIndex={0} onScroll={scrolled}>
        <div ref={list} className="sen-ct-list">
          {messages.map((m, i) => {
            const next = i < n - 1 ? messages[i + 1].from : typing ? "assistant" : null
            return <ChatBubble key={m.id} from={m.from} first={i === 0 || messages[i - 1].from !== m.from} last={next !== m.from} time={m.time} name={m.name}>{m.text}</ChatBubble>
          })}
          {typing && <ChatBubble key="sen-typing" from="assistant" typing first={!n || messages[n - 1].from !== "assistant"} />}
        </div>
      </div>
      {unread > 0 && (
        <button type="button" className="sen-ct-pill" onClick={down}>
          {newLabel(unread)}
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2.5v9M3 7.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
    </div>
  )
}
