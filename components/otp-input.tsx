// OTP Input: a one-time code field drawn as separate boxes, with one caret that glides from box to box, a wave when the code is right and a shake when it is wrong.
// From SenUI (https://senui.app/components/otp-input/). MIT.
import { useLayoutEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type SyntheticEvent } from "react"

const css = `
.sen-otp{position:relative;display:inline-flex;align-items:center;gap:var(--sen-otp-gap);--sen-otp-ok:#1f9d63;--sen-otp-bad:#e5484d}
.sen-otp-in{position:absolute;inset:0;z-index:1;width:100%;height:100%;margin:0;padding:0;border:0;outline:0;background:transparent;color:transparent;-webkit-text-fill-color:transparent;caret-color:transparent;font:16px monospace;cursor:text;appearance:none}
.sen-otp-in::selection{background:transparent}
.sen-otp-in:disabled{cursor:not-allowed}
.sen-otp[data-off]{opacity:.5}
.sen-otp-box{position:relative;display:grid;place-items:center;width:calc(var(--sen-otp-s)*.84);height:var(--sen-otp-s);border-radius:calc(var(--sen-otp-s)*.24);font-size:calc(var(--sen-otp-s)*.46);font-weight:600;line-height:1;font-variant-numeric:tabular-nums;background:color-mix(in oklab,currentColor 5%,transparent);box-shadow:inset 0 0 0 1px color-mix(in oklab,currentColor 18%,transparent);transition:box-shadow .2s,background-color .2s}
.sen-otp-box[data-full]{box-shadow:inset 0 0 0 1px color-mix(in oklab,currentColor 34%,transparent)}
.sen-otp-box[data-on]{box-shadow:inset 0 0 0 1.5px var(--sen-otp-c),0 0 0 4px color-mix(in oklab,var(--sen-otp-c) 24%,transparent)}
.sen-otp-ch{display:block;animation:sen-otp-in calc(.28s*var(--sen-otp-t)) cubic-bezier(.2,.9,.3,1.25)}
.sen-otp-dot{width:.32em;height:.32em;border-radius:50%;background:currentColor}
@keyframes sen-otp-in{from{opacity:0;transform:translateY(40%) scale(.6);filter:blur(3px)}}
.sen-otp-caret{position:absolute;left:0;top:50%;width:2px;height:calc(var(--sen-otp-s)*.44);margin-top:calc(var(--sen-otp-s)*-.22);border-radius:2px;background:var(--sen-otp-c);opacity:0;pointer-events:none;transition:transform calc(.24s*var(--sen-otp-t)) cubic-bezier(.3,.9,.25,1),opacity .15s}
.sen-otp-caret[data-on]{opacity:1;animation:sen-otp-blink 1.1s 1s infinite}
@keyframes sen-otp-blink{50%{opacity:1}60%,90%{opacity:.08}}
.sen-otp-sep{width:calc(var(--sen-otp-s)*.2);height:2px;border-radius:2px;background:color-mix(in oklab,currentColor 30%,transparent)}
.sen-otp[data-state=error]{animation:sen-otp-shake calc(.45s*var(--sen-otp-t)) cubic-bezier(.36,.07,.19,.97)}
.sen-otp[data-state=error] .sen-otp-box{box-shadow:inset 0 0 0 1.5px var(--sen-otp-bad);background:color-mix(in oklab,var(--sen-otp-bad) 9%,transparent)}
@keyframes sen-otp-shake{15%{transform:translateX(-8px)}35%{transform:translateX(7px)}55%{transform:translateX(-5px)}75%{transform:translateX(3px)}90%{transform:translateX(-1px)}}
.sen-otp[data-state=success] .sen-otp-box{box-shadow:inset 0 0 0 1.5px var(--sen-otp-ok);background:color-mix(in oklab,var(--sen-otp-ok) 11%,transparent);animation:sen-otp-wave calc(.5s*var(--sen-otp-t)) cubic-bezier(.3,.7,.3,1) calc(var(--sen-otp-i)*55ms*var(--sen-otp-t)) both}
@keyframes sen-otp-wave{40%{transform:translateY(-20%)}}
@media (prefers-reduced-motion:reduce){.sen-otp,.sen-otp *{animation:none!important;transition:none!important}.sen-otp-caret[data-on]{opacity:1}}
`

export type OtpInputProps = {
  /** How many characters the code has. */
  length?: number
  /** Controlled value. Leave it out and the field keeps its own. */
  value?: string
  /** Starting value when uncontrolled. */
  defaultValue?: string
  /** Called with the new value on every change. */
  onChange?: (value: string) => void
  /** Called once the last box is filled. */
  onComplete?: (code: string) => void
  /** "success" ripples the boxes green, "error" shakes them red. Set it back to "idle" when the user types again. */
  state?: "idle" | "success" | "error"
  /** Digits only, or letters and digits (shown in capitals). */
  type?: "numeric" | "alphanumeric"
  /** Put a dash after every this many boxes, e.g. 3 gives 123-456. 0 for none. */
  group?: number
  /** Show dots instead of the characters. */
  mask?: boolean
  /** Height of a box in px. */
  size?: number
  /** Colour of the caret and the focus ring. */
  color?: string
  autoFocus?: boolean
  disabled?: boolean
  /** Name of the field in a form. */
  name?: string
  /** What a screen reader calls the field. */
  ariaLabel?: string
  /** Multiplies the speed of every animation. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function OtpInput({ length = 6, value, defaultValue = "", onChange, onComplete, state = "idle", type = "numeric", group = 0, mask = false, size = 52, color = "#5b6cff", autoFocus, disabled, name, ariaLabel = "One-time code", speed = 1, className, style }: OtpInputProps) {
  const [own, setOwn] = useState(defaultValue)
  const [focus, setFocus] = useState(false)
  const boxes = useRef<(HTMLDivElement | null)[]>([])
  const caret = useRef<HTMLSpanElement>(null)
  const val = (value ?? own).slice(0, length)
  const at = Math.min(val.length, length - 1)
  const clean = (s: string) => (type === "numeric" ? s.replace(/\D/g, "") : s.replace(/[^a-z0-9]/gi, "").toUpperCase()).slice(0, length)

  const set = (raw: string) => {
    const next = clean(raw)
    if (next === val) return
    setOwn(next)
    onChange?.(next)
    if (next.length === length) onComplete?.(next)
  }
  // Paste replaces the whole code when it is long enough, so "Your code is 482 913" just works.
  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const got = clean(e.clipboardData.getData("text"))
    set(got.length >= length ? got : val + got)
  }
  // The caret always sits after the last character: typing fills forward, Backspace walks back.
  const toEnd = (e: SyntheticEvent<HTMLInputElement>) => {
    const el = e.currentTarget, n = el.value.length
    if (el.selectionStart !== n || el.selectionEnd !== n) el.setSelectionRange(n, n)
  }

  // One caret for the whole field, moved to the active box, so it glides instead of jumping.
  useLayoutEffect(() => {
    const b = boxes.current[at], c = caret.current
    if (!b || !c) return
    c.style.transform = `translateX(${b.offsetLeft + b.offsetWidth / 2 - 1}px)`
    c.style.animation = "none"
    void c.offsetWidth
    c.style.animation = ""
  })

  const cells = []
  for (let i = 0; i < length; i++) {
    if (group > 0 && i && i % group === 0) cells.push(<span key={"s" + i} className="sen-otp-sep" aria-hidden="true" />)
    const ch = val.charAt(i)
    cells.push(
      <div key={i} ref={(el) => { boxes.current[i] = el }} className="sen-otp-box" aria-hidden="true" data-full={ch ? "" : undefined} data-on={focus && i === at && state === "idle" ? "" : undefined} style={{ "--sen-otp-i": i } as CSSProperties}>
        {ch && <span key={ch} className={mask ? "sen-otp-ch sen-otp-dot" : "sen-otp-ch"}>{mask ? null : ch}</span>}
      </div>,
    )
  }

  return (
    <div className={className ? `sen-otp ${className}` : "sen-otp"} data-state={state} data-off={disabled ? "" : undefined}
      style={{ "--sen-otp-s": `${size}px`, "--sen-otp-gap": `${Math.round(size * 0.16)}px`, "--sen-otp-c": `var(--sen-otp-color, ${color})`, "--sen-otp-t": 1 / (speed || 1), ...style } as CSSProperties}>
      <style href="sen-otp-input" precedence="default">{css}</style>
      {cells}
      <span ref={caret} className="sen-otp-caret" aria-hidden="true" data-on={focus && val.length < length && state === "idle" ? "" : undefined} />
      <input className="sen-otp-in" value={val} name={name} disabled={disabled} autoFocus={autoFocus} aria-label={ariaLabel} aria-invalid={state === "error" || undefined}
        autoComplete="one-time-code" inputMode={type === "numeric" ? "numeric" : "text"} pattern={type === "numeric" ? "[0-9]*" : undefined} autoCapitalize="characters" autoCorrect="off" spellCheck={false}
        onChange={(e) => set(e.target.value)} onPaste={paste} onSelect={toEnd} onFocus={(e) => { setFocus(true); toEnd(e) }} onBlur={() => setFocus(false)} />
    </div>
  )
}
