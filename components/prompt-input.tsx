// Prompt Input: a chat composer that grows with its text, takes files, sends on Enter and turns its send button into a stop button while a reply is coming.
// From SenUI (https://senui.app/components/prompt-input/). MIT.
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ClipboardEvent, type DragEvent, type KeyboardEvent } from "react"

const css = `
.sen-pi{--sen-pi-line:color-mix(in oklab,currentColor 15%,transparent);display:flex;flex-direction:column;gap:6px;padding:8px;box-sizing:border-box;border-radius:var(--sen-pi-radius,22px);border:1px solid var(--sen-pi-line);background:color-mix(in oklab,currentColor 4%,transparent);transition:border-color .2s,box-shadow .2s,opacity .2s}
.sen-pi:focus-within{border-color:color-mix(in oklab,currentColor 32%,transparent);box-shadow:0 0 0 4px color-mix(in oklab,currentColor 7%,transparent)}
.sen-pi[data-drag]{border-style:dashed;border-color:var(--sen-pi-accent)}
.sen-pi[data-off]{opacity:.5}
.sen-pi-ta{display:block;width:100%;box-sizing:border-box;margin:0;padding:6px 8px 2px;border:0;outline:0;background:none;color:inherit;font:inherit;line-height:1.5;resize:none;overflow-y:auto;scrollbar-width:thin}
.sen-pi-ta::placeholder{color:currentColor;opacity:.45}
.sen-pi-bar{display:flex;align-items:center;gap:4px}
.sen-pi-sp{flex:1}
.sen-pi-btn{position:relative;flex:none;display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer;transition:background .15s,opacity .2s,transform .2s cubic-bezier(.3,1.5,.5,1)}
.sen-pi-btn:hover:not(:disabled){background:color-mix(in oklab,currentColor 9%,transparent)}
.sen-pi-btn:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.sen-pi-btn:disabled{opacity:.3;cursor:default}
.sen-pi-go{color:var(--sen-pi-accent)}
.sen-pi-go:hover:not(:disabled){background:none;transform:scale(1.07)}
.sen-pi-go:active:not(:disabled){transform:scale(.94)}
.sen-pi-go svg{grid-area:1/1;transition:opacity .2s,transform .3s cubic-bezier(.3,1.4,.5,1)}
.sen-pi-go svg[data-hide]{opacity:0;transform:scale(.3) rotate(-90deg)}
.sen-pi-ring{position:absolute;inset:0;border-radius:50%;border:2px solid transparent;border-top-color:currentColor;animation:sen-pi-spin .9s linear infinite}
.sen-pi-count{font-size:12px;opacity:.55;font-variant-numeric:tabular-nums;padding:0 6px}
.sen-pi-count[data-over]{opacity:1;color:#e5484d}
.sen-pi-files{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:2px 2px 0;list-style:none}
.sen-pi-file{display:flex;align-items:center;gap:8px;max-width:220px;padding:4px 4px 4px 4px;border-radius:12px;background:color-mix(in oklab,currentColor 7%,transparent);font-size:12.5px;animation:sen-pi-in .3s cubic-bezier(.2,.9,.3,1.25) both}
.sen-pi-ext{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:color-mix(in oklab,currentColor 12%,transparent);font-size:9px;font-weight:700;letter-spacing:.04em}
.sen-pi-name{min-width:0;display:flex;flex-direction:column;line-height:1.25}
.sen-pi-name b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
.sen-pi-name span{opacity:.55;font-size:11px}
.sen-pi-file .sen-pi-btn{width:22px;height:22px;opacity:.6}
.sen-pi-file .sen-pi-btn:hover{opacity:1}
@keyframes sen-pi-spin{to{transform:rotate(1turn)}}
@keyframes sen-pi-in{from{opacity:0;transform:scale(.8)}}
@media (prefers-reduced-motion:reduce){.sen-pi *{animation:none!important;transition:none!important}}
`

const size = (n: number) => (n < 1024 ? n + " B" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB")
const ext = (name: string) => (name.includes(".") ? name.split(".").pop()!.slice(0, 4).toUpperCase() : "FILE")

export type PromptInputProps = {
  /** The text, when you hold it yourself. */
  value?: string
  /** The text at the start, when the input holds it. */
  defaultValue?: string
  /** Called with the new text on every change. */
  onChange?: (value: string) => void
  /** Called on Enter or the send button with the text and the attached files. The input then clears. */
  onSubmit?: (value: string, files: File[]) => void
  /** Called when the stop button is pressed while busy. */
  onStop?: () => void
  /** Called with the full list of attached files whenever it changes. */
  onFiles?: (files: File[]) => void
  /** A reply is coming: the send button becomes a stop button. */
  busy?: boolean
  /** Turns the whole input off. */
  disabled?: boolean
  /** Shown while the input is empty. */
  placeholder?: string
  /** Character limit. Past it the count turns red and sending is blocked. 0 for none. */
  maxLength?: number
  /** Rows the text grows to before it scrolls. */
  maxRows?: number
  /** Show the attach button. Files can also be dropped or pasted in. */
  attach?: boolean
  /** File types the attach button offers, as for an input's accept. */
  accept?: string
  /** Colour of the send button. */
  color?: string
  /** What a screen reader calls the text box. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function PromptInput({ value, defaultValue = "", onChange, onSubmit, onStop, onFiles, busy = false, disabled = false, placeholder = "Ask anything", maxLength = 0, maxRows = 8, attach = true, accept, color = "currentColor", label = "Message", className, style }: PromptInputProps) {
  const [inner, setInner] = useState(defaultValue)
  const [files, setFiles] = useState<File[]>([])
  const [drag, setDrag] = useState(false)
  const ta = useRef<HTMLTextAreaElement>(null)
  const pick = useRef<HTMLInputElement>(null)
  // Stable keys for the chips, so removing one does not replay the others' entrance.
  const keys = useRef({ map: new WeakMap<File, number>(), n: 0 })
  const keyOf = (f: File) => { const r = keys.current; let k = r.map.get(f); if (k === undefined) r.map.set(f, (k = ++r.n)); return k }
  const id = "sen-pi" + useId()
  const text = value ?? inner
  const over = maxLength > 0 && text.length > maxLength
  const ready = !disabled && !over && (text.trim().length > 0 || files.length > 0)

  // Grow with the text up to maxRows, then scroll.
  useLayoutEffect(() => {
    const t = ta.current
    if (!t) return
    t.style.height = "auto"
    const lh = parseFloat(getComputedStyle(t).lineHeight) || 24
    t.style.height = Math.min(t.scrollHeight, lh * maxRows + 8) + "px"
  }, [text, maxRows])

  const set = (s: string) => { if (value === undefined) setInner(s); onChange?.(s) }
  const keep = (next: File[]) => { setFiles(next); onFiles?.(next) }
  const add = (list?: FileList | null) => { if (list?.length && !disabled) keep(files.concat(Array.from(list))) }
  const send = () => {
    if (busy) return onStop?.()
    if (!ready) return
    onSubmit?.(text, files)
    set("")
    if (files.length) keep([])
    ta.current?.focus()
  }
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // isComposing: Enter that confirms a word in an input method (Telex, pinyin, kana) does not send.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!busy) send() }
  }
  const paste = (e: ClipboardEvent) => { if (e.clipboardData.files.length) { e.preventDefault(); add(e.clipboardData.files) } }
  const dragOver = (e: DragEvent) => { if (attach && e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDrag(true) } }
  const drop = (e: DragEvent) => { if (!attach) return; e.preventDefault(); setDrag(false); add(e.dataTransfer.files) }

  return (
    <div className={"sen-pi " + (className ?? "")} data-off={disabled || undefined} data-drag={drag || undefined}
      style={{ "--sen-pi-accent": color, ...style } as CSSProperties} onDragOver={dragOver} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false) }} onDrop={drop}>
      <style href="sen-prompt-input" precedence="default">{css}</style>
      {files.length > 0 && (
        <ul className="sen-pi-files" aria-label="Attached files">
          {files.map((f, i) => (
            <li key={keyOf(f)} className="sen-pi-file">
              <span className="sen-pi-ext" aria-hidden="true">{ext(f.name)}</span>
              <span className="sen-pi-name"><b>{f.name}</b><span>{size(f.size)}</span></span>
              <button type="button" className="sen-pi-btn" aria-label={"Remove " + f.name} onClick={() => keep(files.filter((_, j) => j !== i))} disabled={disabled}>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      <textarea ref={ta} className="sen-pi-ta" rows={1} value={text} placeholder={placeholder} disabled={disabled} aria-label={label}
        aria-describedby={maxLength ? id : undefined} aria-invalid={over || undefined}
        onChange={(e) => set(e.target.value)} onKeyDown={key} onPaste={attach ? paste : undefined} />
      <div className="sen-pi-bar">
        {attach && (
          <>
            <button type="button" className="sen-pi-btn" aria-label="Attach files" title="Attach files" onClick={() => pick.current?.click()} disabled={disabled}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M20 11.5l-7.8 7.8a5 5 0 01-7.1-7.1l8.2-8.2a3.3 3.3 0 014.7 4.7l-8.2 8.2a1.7 1.7 0 01-2.4-2.4l7.6-7.6" /></svg>
            </button>
            <input ref={pick} type="file" multiple accept={accept} hidden tabIndex={-1} onChange={(e) => { add(e.target.files); e.target.value = "" }} />
          </>
        )}
        <span className="sen-pi-sp" />
        {maxLength > 0 && <span id={id} className="sen-pi-count" data-over={over || undefined}>{text.length} / {maxLength}</span>}
        <button type="button" className="sen-pi-btn sen-pi-go" onClick={send} disabled={disabled || (!busy && !ready)} aria-label={busy ? "Stop" : "Send"} title={busy ? "Stop" : "Send"}>
          {busy && <span className="sen-pi-ring" aria-hidden="true" />}
          {/* The arrow and the square are holes cut in a filled disc, so they show whatever is behind. */}
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" data-hide={busy || undefined}><path fillRule="evenodd" fill="currentColor" d="M16 0a16 16 0 110 32 16 16 0 110-32zM16 8.5l-7 7 1.5 1.5 4.4-4.4V24h2.2V12.6l4.4 4.4 1.5-1.5z" /></svg>
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" data-hide={!busy || undefined}><path fillRule="evenodd" fill="currentColor" d="M16 2a14 14 0 110 28 14 14 0 110-28zM12 12h8v8h-8z" /></svg>
        </button>
      </div>
    </div>
  )
}
