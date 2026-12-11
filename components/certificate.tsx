// Certificate: a certificate of merit (giấy khen). Cream paper inside an ornamental gold border, a red title, a dotted line carrying the name, and a signature block with a place for the seal. The children are the citation.
// From SenUI (https://senui.app/components/certificate/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties, type ReactNode } from "react"

export type CertificateProps = {
  /** The citation: what the certificate is given for. */
  children?: ReactNode
  /** Who receives it. It is written on the dotted line. */
  name?: ReactNode
  /** The red title. */
  title?: string
  /** The words before the name. */
  lead?: string
  /** Who gives it, in small capitals at the top. */
  issuer?: ReactNode
  /** The place and date line above the signature. */
  dated?: ReactNode
  /** The signer's position, in capitals. */
  signer?: ReactNode
  /** The signer's name, under the seal. */
  signerName?: ReactNode
  /** The seal, laid over the signature block. Leave it out for a dashed circle that marks the place; pass null for nothing. */
  seal?: ReactNode
  /** Width: px or any CSS length. The sheet keeps the proportions of A4 on its side and all text scales with it. */
  width?: number | string
  /** Colour of the paper. */
  paper?: string
  /** Colour of the border. */
  gold?: string
  /** Colour of the title. */
  accent?: string
  /** Colour of the text. */
  ink?: string
  className?: string
  style?: CSSProperties
}

// One corner flourish, drawn for the top left and mirrored into the other three.
const CURL = "M0 20C0 8 8 0 20 0M0 13C0 6 6 0 13 0M3.5 20a3.5 3.5 0 1 0 0-7M20 3.5a3.5 3.5 0 1 1-7 0"
const RAYS = Array.from({ length: 32 }, (_, i) => { const a = (i * Math.PI) / 16, d = i % 2 ? 26 : 62; return `${(148.5 + Math.cos(a) * d).toFixed(1)},${(108 + Math.sin(a) * d).toFixed(1)}` }).join(" ")

export function Certificate({ children, name, title = "GIẤY KHEN", lead = "Tặng cho", issuer, dated, signer, signerName, seal, width = 560, paper = "#fbf0cf", gold = "#c2902a", accent = "#c8201a", ink = "#2c2118", className, style }: CertificateProps) {
  const id = `sen-giay-khen-${useId().replace(/[^a-z0-9]/gi, "")}`
  const serif = 'Georgia, "Times New Roman", serif'
  return (
    <div className={className} style={{ position: "relative", width, maxWidth: "100%", aspectRatio: "297 / 210", containerType: "inline-size", background: `radial-gradient(90% 80% at 50% 45%, rgb(255 255 255 / .55), transparent 70%), ${paper}`, color: ink, boxShadow: "0 1px 0 rgb(0 0 0 / .08), 0 16px 34px -20px rgb(0 0 0 / .55)", ...style }}>
      {/* The sheet is drawn in millimetres of A4, so the border keeps its rhythm at any size. */}
      <svg aria-hidden="true" viewBox="0 0 297 210" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} fill="none">
        <defs>
          <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="translate(12.5 13)">
            <path d="M4 .9 7.1 4 4 7.1.9 4Z" stroke={gold} strokeWidth=".7" />
            <circle cx="4" cy="4" r="1.05" fill={accent} />
            <circle cx="0" cy="0" r=".8" fill={gold} /><circle cx="8" cy="0" r=".8" fill={gold} /><circle cx="0" cy="8" r=".8" fill={gold} /><circle cx="8" cy="8" r=".8" fill={gold} />
          </pattern>
        </defs>
        <g opacity=".13" fill={gold}>
          <polygon points={RAYS} />
          <circle cx="148.5" cy="108" r="70" fill="none" stroke={gold} strokeWidth="1.5" />
          <circle cx="148.5" cy="108" r="76" fill="none" stroke={gold} strokeWidth=".6" />
        </g>
        <rect x="9" y="9.5" width="279" height="191" stroke={gold} strokeWidth="1.4" />
        <path fillRule="evenodd" fill={`url(#${id})`} d="M12.5 13h272v184h-272ZM20.5 21v168h256v-168Z" />
        <path d="M12.5 13h272v184h-272ZM20.5 21v168h256v-168Z" stroke={gold} strokeWidth=".5" />
        <rect x="23.5" y="24" width="250" height="162" stroke={accent} strokeWidth=".6" />
        {[[26.5, 27, 1, 1], [270.5, 27, -1, 1], [26.5, 183, 1, -1], [270.5, 183, -1, -1]].map(([x, y, sx, sy], i) => (
          <path key={i} d={CURL} transform={`translate(${x} ${y}) scale(${sx} ${sy})`} stroke={gold} strokeWidth="1" strokeLinecap="round" />
        ))}
      </svg>
      <div style={{ position: "absolute", inset: "14% 13% 13.5%", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", fontFamily: serif, fontSize: "2.15cqw", lineHeight: 1.45 }}>
        {issuer !== undefined && <div style={{ fontFamily: "system-ui, sans-serif", fontSize: ".95em", fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase" }}>{issuer}</div>}
        <div style={{ marginTop: ".1em", fontSize: "3.7em", fontWeight: 700, lineHeight: 1.15, letterSpacing: ".14em", marginRight: "-.14em", color: accent }}>{title}</div>
        <div style={{ fontStyle: "italic", fontSize: "1.1em" }}>{lead}</div>
        {/* The name sits on a dotted line, as if written in by hand. */}
        <div style={{ minWidth: "62%", minHeight: "1.3em", margin: ".05em 0 .35em", padding: "0 1em", borderBottom: `.12em dotted color-mix(in srgb, ${ink} 55%, transparent)`, fontSize: "2.1em", fontStyle: "italic", fontWeight: 700, lineHeight: 1.3, color: `color-mix(in srgb, ${ink} 80%, #1b3a8a)` }}>{name}</div>
        <div style={{ maxWidth: "88%", fontSize: "1.12em" }}>{children}</div>
        <div style={{ position: "relative", alignSelf: "flex-end", marginTop: "auto", minWidth: "38%", fontSize: ".95em", lineHeight: 1.4 }}>
          {dated !== undefined && <div style={{ fontStyle: "italic" }}>{dated}</div>}
          {signer !== undefined && <div style={{ fontFamily: "system-ui, sans-serif", fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase" }}>{signer}</div>}
          <div style={{ height: "3.6em" }} />
          {signerName !== undefined && <div style={{ fontWeight: 700 }}>{signerName}</div>}
          {seal !== null && (
            <div aria-hidden={seal === undefined || undefined} style={{ position: "absolute", left: "2%", bottom: ".4em", width: "6.4em", aspectRatio: "1", display: "grid", placeItems: "center", borderRadius: "50%", border: seal === undefined ? `.1em dashed color-mix(in srgb, ${accent} 50%, transparent)` : undefined }}>{seal}</div>
          )}
        </div>
      </div>
    </div>
  )
}
