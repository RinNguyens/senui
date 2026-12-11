// Sticky Stack: cards pin to the top one after another as you scroll, each landing on the one before, which sinks back a little.
// From SenUI (https://senui.app/components/sticky-stack/). MIT.
import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-stack { display: flex; flex-direction: column; gap: var(--sen-stack-gap); }
.sen-stack-item { position: sticky; top: calc(var(--sen-stack-top) + var(--sen-stack-i) * var(--sen-stack-offset)); transform-origin: 50% 0; }
.sen-stack[data-dim] .sen-stack-item { filter: brightness(calc(1 - var(--sen-stack-depth, 0) * var(--sen-stack-dim))); }
`

export type StickyStackProps = {
  /** The cards. Each direct child is one card. */
  children?: ReactNode
  /** Distance from the top of the scrolling area where the first card pins, in px. */
  top?: number
  /** How much lower each card pins than the one before, in px, so the edges of the stack show. */
  offset?: number
  /** How much a card shrinks for each card that lands on it. 0.05 is 5%. */
  scale?: number
  /** How much a card darkens for each card on it, 0 to 1. */
  dim?: number
  /** Space between the cards while they scroll up, in px. */
  gap?: number
  className?: string
  style?: CSSProperties
}

export function StickyStack({ children, top = 24, offset = 12, scale = 0.05, dim = 0, gap = 24, className, style }: StickyStackProps) {
  const ref = useRef<HTMLDivElement>(null)
  const cards = Children.toArray(children)
  useEffect(() => {
    const el = ref.current
    // Reduced motion: the cards still pin and stack, they just do not shrink.
    if (!el || (!scale && !dim) || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // Cards pin to the nearest scrolling box, or to the window.
    let box: HTMLElement | null = el.parentElement
    while (box && !/(auto|scroll|overlay)/.test(getComputedStyle(box).overflowY)) box = box.parentElement
    let raf = 0
    const update = () => {
      raf = 0
      const items = Array.from(el.children).filter((c): c is HTMLElement => c.classList.contains("sen-stack-item"))
      const edge = box ? box.getBoundingClientRect().top + box.clientTop : 0
      const rects = items.map((c) => c.getBoundingClientRect())
      items.forEach((c, i) => {
        const pin = edge + top + i * offset, h = c.offsetHeight || 1
        // Each later card counts from the moment it reaches this card's bottom edge to the moment it pins.
        let depth = 0
        for (let j = i + 1; j < items.length; j++) depth += Math.max(0, Math.min(1, (pin + h - rects[j].top) / h))
        c.style.transform = depth ? `scale(${(1 - Math.min(0.9, scale * depth)).toFixed(4)})` : ""
        c.style.setProperty("--sen-stack-depth", depth.toFixed(3))
      })
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(update) }
    addEventListener("scroll", on, { capture: true, passive: true })
    addEventListener("resize", on)
    update()
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener("scroll", on, { capture: true })
      removeEventListener("resize", on)
    }
  }, [top, offset, scale, dim, cards.length])
  return (
    <div ref={ref} className={`sen-stack${className ? " " + className : ""}`} data-dim={dim > 0 || undefined}
      style={{ "--sen-stack-top": `${top}px`, "--sen-stack-offset": `${offset}px`, "--sen-stack-gap": `${gap}px`, "--sen-stack-dim": dim, ...style } as CSSProperties}>
      <style href="sen-sticky-stack" precedence="default">{css}</style>
      {cards.map((card, i) => (
        <div key={i} className="sen-stack-item" style={{ "--sen-stack-i": i } as CSSProperties}>{card}</div>
      ))}
    </div>
  )
}
