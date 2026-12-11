// Shiny Text: a band of light sweeps across the text, again and again.
// From SenUI (https://senui.app/components/shiny-text/). MIT.
import type { CSSProperties, ElementType, ReactNode } from "react"

// The padding lets the background reach stacked marks (Ấ, Ệ) and tall scripts above the line;
// the negative margin gives the space back, so the text sits where it would without the effect.
const css = `
.sen-shiny { display: inline-block; padding: .25em .08em; margin: -.25em -.08em;
  background: linear-gradient(var(--sen-shiny-a), var(--sen-shiny-base) calc(50% - var(--sen-shiny-w)), var(--sen-shiny-light) 50%, var(--sen-shiny-base) calc(50% + var(--sen-shiny-w))) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
  animation: sen-shiny var(--sen-shiny-t) linear infinite; }
@keyframes sen-shiny { 0% { background-position: 100% 0; } 65%, 100% { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { .sen-shiny { animation: none; } }
`

export type ShinyTextProps = {
  /** The text that shines. */
  children: ReactNode
  /** Colour of the text between sweeps. Defaults to the text colour at 55%, so it works on light and dark pages. */
  color?: string
  /** Colour of the band of light. Defaults to the text colour at full strength. */
  shine?: string
  /** Direction of the band in degrees: 90 stands it upright, 110 leans it. */
  angle?: number
  /** Width of the band, as a share of the text width. */
  spread?: number
  /** Seconds for one sweep and the rest after it. */
  duration?: number
  /** Multiplies every duration: 2 is twice as fast. */
  speed?: number
  /** Stops the light where it is. */
  paused?: boolean
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function ShinyText({ children, color = "color-mix(in srgb, currentColor 55%, transparent)", shine = "currentColor", angle = 110, spread = 0.4, duration = 3, speed = 1, paused, as: Tag = "span", className, style }: ShinyTextProps) {
  return (
    <Tag className={className ? `sen-shiny ${className}` : "sen-shiny"}
      style={{
        "--sen-shiny-a": `${angle}deg`, "--sen-shiny-w": `${(Math.min(1, Math.max(0.05, spread)) * 100) / 6}%`, "--sen-shiny-t": `${duration / speed}s`,
        "--sen-shiny-base": `var(--sen-shiny-color, ${color})`, "--sen-shiny-light": `var(--sen-shiny-shine, ${shine})`,
        animationPlayState: paused ? "paused" : undefined, ...style,
      } as CSSProperties}>
      <style href="sen-shiny-text" precedence="default">{css}</style>
      {children}
    </Tag>
  )
}
