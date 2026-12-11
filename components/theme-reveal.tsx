// Theme Reveal: a light and dark switch whose new theme spreads over the page as a circle growing out of the button, while the sun inside turns into a moon.
// From SenUI (https://senui.app/components/theme-reveal/). MIT.
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react"

type Theme = "light" | "dark"
type Doc = Document & { startViewTransition?: (update: () => Promise<void>) => { ready: Promise<void>; finished: Promise<void> } }

const css = `
html.sen-reveal-run::view-transition-old(root),html.sen-reveal-run::view-transition-new(root){animation:none;mix-blend-mode:normal}
.sen-reveal{display:inline-grid;place-items:center;padding:9px;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer;transition:background-color .2s,scale .2s}
.sen-reveal:hover{background:color-mix(in srgb,currentColor 8%,transparent)}
.sen-reveal:active{scale:.9}
.sen-reveal:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.sen-reveal *{transform-box:fill-box;transform-origin:center;transition:transform var(--sen-reveal-t) cubic-bezier(.4,1.4,.5,1),opacity calc(var(--sen-reveal-t)*.6)}
.sen-reveal-core{transform:scale(.55)}
.sen-reveal-bite{transform:translate(9px,-9px)}
.sen-reveal[aria-pressed=true] .sen-reveal-core{transform:none}
.sen-reveal[aria-pressed=true] .sen-reveal-bite{transform:none}
.sen-reveal[aria-pressed=true] .sen-reveal-rays{transform:rotate(-60deg) scale(.4);opacity:0}
@media (prefers-reduced-motion:reduce){.sen-reveal,.sen-reveal *{transition:none}}
`

export type ThemeRevealProps = {
  /** The theme, when you hold the state. */
  theme?: Theme
  /** The theme at the start, when the button holds its own state. */
  defaultTheme?: Theme
  /** Called with the new theme, inside the transition, so state you set here is in the new picture. */
  onChange?: (theme: Theme) => void
  /** An element to write the theme on: "root" for <html>, or a ref. Left out, only onChange runs. */
  target?: "root" | RefObject<HTMLElement | null>
  /** The attribute written on the target. */
  attribute?: string
  /** Size of the icon in px. */
  size?: number
  /** Multiplies the speed of the circle and the icon. */
  speed?: number
  /** What a screen reader calls the switch; it reads as pressed when dark. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function ThemeReveal({ theme, defaultTheme = "light", onChange, target, attribute = "data-theme", size = 20, speed = 1, label = "Dark theme", className, style }: ThemeRevealProps) {
  const [own, setOwn] = useState<Theme>(defaultTheme)
  const now = theme ?? own, dark = now === "dark"
  const btn = useRef<HTMLButtonElement>(null), done = useRef<() => void>(undefined)
  const mask = `sen-reveal-${useId().replace(/[^\w-]/g, "")}`

  // Write the theme, then let the transition take its new picture.
  useLayoutEffect(() => {
    const el = target === "root" ? document.documentElement : target?.current
    el?.setAttribute(attribute, now)
    done.current?.()
    done.current = undefined
  }, [now, target, attribute])

  const flip = () => {
    const next: Theme = dark ? "light" : "dark"
    const apply = () => { if (theme === undefined) setOwn(next); onChange?.(next) }
    const doc = document as Doc
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply()
    const r = btn.current!.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const root = document.documentElement
    root.classList.add("sen-reveal-run")
    const run = doc.startViewTransition(() => new Promise<void>((res) => { done.current = res; apply(); window.setTimeout(res, 300) }))
    run.ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 560 / speed, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" })
    }, () => {})
    run.finished.finally(() => root.classList.remove("sen-reveal-run"))
  }

  return (
    <button ref={btn} type="button" className={`sen-reveal ${className ?? ""}`} aria-label={label} aria-pressed={dark} title={label} onClick={flip}
      style={{ "--sen-reveal-t": `${520 / speed}ms`, ...style } as CSSProperties}>
      <style href="sen-theme-reveal" precedence="default">{css}</style>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <mask id={mask}><rect width="24" height="24" fill="#fff" /><circle className="sen-reveal-bite" cx="18.5" cy="5.5" r="7" fill="#000" /></mask>
        <circle className="sen-reveal-core" cx="12" cy="12" r="8.5" fill="currentColor" stroke="none" mask={`url(#${mask})`} />
        <path className="sen-reveal-rays" d="M12 1.8v2M12 20.2v2M4.8 4.8l1.4 1.4M17.8 17.8l1.4 1.4M1.8 12h2M20.2 12h2M4.8 19.2l1.4-1.4M17.8 6.2l1.4-1.4" />
      </svg>
    </button>
  )
}
