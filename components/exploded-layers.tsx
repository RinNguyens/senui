// ExplodedLayers: an exploded view. A stack of labelled layers (bread, pâté, chả lụa, pickles, coriander, chili, bread) that pulls apart on hover, on click or by `open`, each layer showing its name.
// From SenUI (https://senui.app/components/exploded-layers/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties } from "react"

export type ExplodedLayersLayer = {
  /** The name shown beside the layer when the stack is open. */
  label: string
  color: string
  /** How it is drawn: a loaf half, a solid slab, shredded strips, frilly leaves or separate slices. */
  look?: "bread" | "slab" | "shreds" | "leaves" | "bits"
  /** Thickness as a share of the width. */
  thick?: number
}

/** What goes into an ordinary bánh mì, top to bottom. */
export const BANH_MI: ExplodedLayersLayer[] = [
  { label: "Vỏ bánh", color: "#d99a48", look: "bread" },
  { label: "Ớt", color: "#d3301f", look: "bits" },
  { label: "Rau mùi", color: "#4f9a3c", look: "leaves" },
  { label: "Đồ chua", color: "#f08a2c", look: "shreds" },
  { label: "Chả lụa", color: "#f0dcc8", look: "slab" },
  { label: "Pa-tê", color: "#8b5a45", look: "slab" },
  { label: "Vỏ bánh", color: "#d99a48", look: "bread" },
]

const THICK = { bread: 0.2, slab: 0.075, shreds: 0.06, leaves: 0.07, bits: 0.05 }

// How one layer is painted. The first bread is the domed top with its slashes, the last one the flat base.
function paint(l: ExplodedLayersLayer, at: "top" | "mid" | "bottom", w: number): CSSProperties {
  const c = l.color, look = l.look ?? "slab"
  const shade = `linear-gradient(rgb(255 255 255 / .2), rgb(255 255 255 / 0) 45%, rgb(0 0 0 / .14))`
  if (look === "bread") {
    const crumb = `color-mix(in srgb, ${c} 22%, #fff3d6)`
    if (at === "top") return { left: 0, right: 0, borderRadius: `${w * 0.5}px ${w * 0.5}px ${w * 0.03}px ${w * 0.03}px / ${w * 0.17}px ${w * 0.17}px ${w * 0.03}px ${w * 0.03}px`, background: `repeating-linear-gradient(112deg, transparent 0 21%, rgb(255 236 190 / .7) 21% 24.5%, transparent 24.5% 31%), linear-gradient(color-mix(in srgb, ${c} 86%, #fff), ${c} 55%, color-mix(in srgb, ${c} 78%, #7a3d10))`, boxShadow: `inset 0 ${-w * 0.035}px 0 ${crumb}` }
    return { left: 0, right: 0, borderRadius: at === "bottom" ? `${w * 0.03}px ${w * 0.03}px ${w * 0.3}px ${w * 0.3}px / ${w * 0.03}px ${w * 0.03}px ${w * 0.1}px ${w * 0.1}px` : w * 0.03, background: `linear-gradient(${c}, color-mix(in srgb, ${c} 76%, #7a3d10))`, boxShadow: at === "bottom" ? `inset 0 ${w * 0.035}px 0 ${crumb}` : undefined }
  }
  if (look === "shreds") return { left: "5%", right: "5%", borderRadius: w * 0.02, background: `${shade}, repeating-linear-gradient(103deg, ${c} 0 ${w * 0.03}px, #f6f1e2 ${w * 0.03}px ${w * 0.052}px)` }
  if (look === "leaves") return { left: "-2%", right: "-2%", background: `radial-gradient(circle at 50% 78%, ${c} 58%, transparent 61%) 0 0 / ${w * 0.085}px 100% repeat-x, radial-gradient(circle at 50% 30%, color-mix(in srgb, ${c} 75%, #000) 50%, transparent 53%) ${w * 0.042}px 0 / ${w * 0.085}px 100% repeat-x` }
  if (look === "bits") return { left: "9%", right: "9%", background: `radial-gradient(ellipse at 50% 50%, #f6d98a 16%, ${c} 20% 62%, transparent 66%) 0 0 / ${w * 0.137}px 100% repeat-x` }
  return { left: "4%", right: "4%", borderRadius: w * 0.04, background: `${shade}, ${c}` }
}

export type ExplodedLayersProps = {
  /** The layers, top to bottom. Defaults to a bánh mì. */
  layers?: ExplodedLayersLayer[]
  /** Width of the stack in px. The labels need about 90 px more on the right. */
  width?: number
  /** Space between layers when open, in px. */
  gap?: number
  /** Controlled state. Leave it out and it opens on hover and stays open after a click. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** What a screen reader calls the button. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function ExplodedLayers({ layers = BANH_MI, width = 180, gap = 14, open, onOpenChange, ariaLabel = "Bên trong ổ bánh mì", className, style }: ExplodedLayersProps) {
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const isOpen = open ?? (hover || pinned)
  const n = layers.length
  const thick = layers.map((l) => (l.thick ?? THICK[l.look ?? "slab"]) * width)
  // Closed, the fillings tuck into each other a little; open, each one gets its own air.
  const tuck = width * 0.012
  const closedH = thick.reduce((a, b) => a + b, 0) - tuck * (n - 1)
  const openH = closedH + (gap + tuck) * (n - 1)
  let y = (openH - closedH) / 2
  const font = Math.max(10, width * 0.068)
  return (
    <button type="button" className={className} aria-expanded={isOpen} aria-label={ariaLabel}
      onClick={() => { setPinned(!isOpen); onOpenChange?.(!isOpen) }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(true) }} onPointerLeave={() => setHover(false)}
      style={{ position: "relative", display: "block", width: width + font * 6.5, height: openH, padding: 0, border: 0, background: "none", color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer", ...style }}>
      <style href="sen-banh-mi" precedence="default">{`@media (prefers-reduced-motion: reduce) { .sen-banhmi-move { transition: none !important; } }`}</style>
      {layers.map((l, i) => {
        const closed = y
        y += thick[i] - tuck
        const top = isOpen ? closed + (i - (n - 1) / 2) * (gap + tuck) : closed
        // Outer layers leave first when opening and arrive last when closing, like lifting the lid off.
        const delay = Math.abs(i - (n - 1) / 2) * (isOpen ? 22 : 12)
        return (
          <span key={i} className="sen-banhmi-move" style={{ position: "absolute", left: 0, top: 0, width, height: thick[i], zIndex: n - i, transform: `translateY(${top.toFixed(1)}px)`, transition: `transform .55s cubic-bezier(.3, 1.45, .45, 1) ${delay}ms` }}>
            <span aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, ...paint(l, i === 0 ? "top" : i === n - 1 ? "bottom" : "mid", width) }} />
            <span className="sen-banhmi-move" style={{ position: "absolute", left: "100%", top: "50%", display: "flex", alignItems: "center", gap: font * 0.4, paddingLeft: font * 0.5, whiteSpace: "nowrap", fontSize: font, lineHeight: 1, fontWeight: 600, opacity: isOpen ? 1 : 0, transform: `translate(${isOpen ? 0 : -font}px, -50%)`, transition: `opacity .3s ${isOpen ? delay + 120 : 0}ms, transform .4s ${isOpen ? delay + 120 : 0}ms` }}>
              <span aria-hidden="true" style={{ width: font * 1.1, height: 1, background: "currentColor", opacity: 0.45 }} />
              {l.label}
            </span>
          </span>
        )
      })}
    </button>
  )
}
