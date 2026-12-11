// Doc Scan: a beam sweeps down an invoice, each field it passes is boxed, flies over as a chip and rolls into a small table beside the page, and a tick lands when all are read.
// From SenUI (https://senui.app/components/doc-scan/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react"

export type ScanField = { label: string; value: string }

export type DocScanProps = {
  /** Four fields: the vendor, the date issued, the total and the date due, in that order. */
  fields?: ScanField[]
  /** Colour of the beam, the boxes and the tick. Also --sen-dsc-a. */
  accent?: string
  /** Width in px; the height is two thirds of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops on the finished frame. */
  paused?: boolean
  /** Name of the picture for screen readers. */
  label?: string
  /** Words, for other languages. */
  labels?: Partial<Record<"title" | "doc", string>>
  className?: string
  style?: CSSProperties
}

const FIELDS: ScanField[] = [{ label: "Vendor", value: "Lotus Print Co." }, { label: "Issued", value: "12 Mar 2027" }, { label: "Total", value: "$1,284.00" }, { label: "Due", value: "26 Mar 2027" }]
/** Where each field sits on the page: box x, y, width, height. */
const SLOT = [[24, 42, 108, 14], [24, 74, 108, 12], [24, 149, 154, 16], [24, 176, 108, 12]]
const bar = (x: number, y: number, w: number, o = 0.12) => <rect x={x} y={y} width={w} height={3.5} rx={1.75} fill="currentColor" fillOpacity={o} />

export function DocScan({ fields = FIELDS, accent = "#c2255c", size = 360, speed = 1, paused = false, label = "A document being read and its fields filled into a table", labels, className, style }: DocScanProps) {
  const ref = useRef<HTMLDivElement>(null)
  const uid = "sen-dsc" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const [run, setRun] = useState(0)
  const [started, setStarted] = useState(false)
  const fin = !!reduce || paused
  const D = 2.6 / speed
  useEffect(() => {
    if (!near || fin) return
    if (!started) { setStarted(true); return }
    const t = setTimeout(() => setRun((r) => r + 1), (D + 3.8) * 1000)
    return () => clearTimeout(t)
  }, [near, fin, started, run, D])

  const f = fields.slice(0, 4)
  const dim = { fill: "currentColor", fillOpacity: 0.5 }
  const sh = `url(#${uid}s)`

  return (
    <div ref={ref} role="img" aria-label={label} className={["sen-dsc", className].filter(Boolean).join(" ")} style={{ "--sen-dsc-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <svg viewBox="0 0 360 240" width="100%" style={{ display: "block", overflow: "visible" }} aria-hidden="true">
        <defs>
          <filter id={uid + "s"} x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="7" floodColor="#000" floodOpacity={0.13} /></filter>
          <clipPath id={uid + "p"}><rect x={16} y={14} width={170} height={212} rx={10} /></clipPath>
          <linearGradient id={uid + "g"} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={accent} stopOpacity={0} /><stop offset="1" stopColor={accent} stopOpacity={0.22} /></linearGradient>
          {f.map((_, i) => <clipPath key={i} id={`${uid}r${i}`}><rect x={208} y={73 + i * 34} width={132} height={14} /></clipPath>)}
        </defs>
        <rect x={16} y={14} width={170} height={212} rx={10} fill="var(--sen-dsc-bg,Canvas)" stroke="currentColor" strokeOpacity={0.1} filter={sh} />
        <rect x={28} y={24} width={10} height={10} rx={2.5} fill={accent} fillOpacity={0.85} />
        <text x={174} y={32} textAnchor="end" fontSize={8} fontWeight={800} letterSpacing=".14em" {...dim}>{labels?.doc ?? "INVOICE"}</text>
        <text x={28} y={52.5} fontSize={8.5} fontWeight={700} fill="currentColor">{f[0]?.value}</text>
        {bar(28, 58, 72)}{bar(28, 64, 54)}
        <text x={28} y={82.5} fontSize={6.5} {...dim}>{f[1]?.label}</text>
        <text x={62} y={82.5} fontSize={7} fontWeight={600} fill="currentColor">{f[1]?.value}</text>
        <path d="M28 97H174M28 142H174" stroke="currentColor" strokeOpacity={0.12} />
        {[106, 118, 130].map((y, i) => <g key={y}>{bar(28, y, [78, 62, 90][i])}{bar(150, y, 24, 0.18)}</g>)}
        <text x={28} y={160.5} fontSize={8} fontWeight={700} fill="currentColor">{f[2]?.label}</text>
        <text x={174} y={161} textAnchor="end" fontSize={9} fontWeight={800} fill="currentColor">{f[2]?.value}</text>
        <text x={28} y={184.5} fontSize={6.5} {...dim}>{f[3]?.label}</text>
        <text x={62} y={184.5} fontSize={7} fontWeight={600} fill="currentColor">{f[3]?.value}</text>
        {bar(28, 202, 120, 0.08)}{bar(28, 208, 86, 0.08)}

        <rect x={200} y={30} width={146} height={180} rx={12} fill="var(--sen-dsc-bg,Canvas)" stroke="currentColor" strokeOpacity={0.1} filter={sh} />
        <text x={212} y={51} fontSize={8} fontWeight={700} fill="currentColor">{labels?.title ?? "Extracted"}</text>
        {f.map((x, i) => <g key={i}>
          <path d={`M212 ${60 + i * 34}H334`} stroke="currentColor" strokeOpacity={0.08} />
          <text x={212} y={70 + i * 34} fontSize={6.5} {...dim}>{x.label}</text>
          {!fin && !started && <rect x={212} y={77 + i * 34} width={60} height={5} rx={2.5} fill="currentColor" fillOpacity={0.07} />}
        </g>)}

        <AnimatePresence mode="wait">
          {(fin || started) && (
            <motion.g key={fin ? "fin" : run} exit={{ opacity: 0, transition: { duration: 0.35 } }}>
              {!fin && <motion.g clipPath={`url(#${uid}p)`} initial={{ opacity: 1 }} animate={{ opacity: [1, 1, 0] }} transition={{ duration: D + 0.3, times: [0, 0.9, 1] }}>
                <motion.g initial={{ y: 0 }} animate={{ y: 212 }} transition={{ duration: D, ease: "linear" }}>
                  <rect x={16} y={-8} width={170} height={22} fill={`url(#${uid}g)`} />
                  <path d="M16 14H186" stroke={accent} strokeWidth={1.6} />
                </motion.g>
              </motion.g>}
              {f.map((x, i) => {
                const [bx, by, bw, bh] = SLOT[i], d = ((by + bh / 2 - 14) / 212) * D, ty = 74 + i * 34, cw = Math.min(120, x.value.length * 4.4 + 14)
                return <g key={i}>
                  <motion.rect x={bx} y={by} width={bw} height={bh} rx={3} fill={accent} fillOpacity={0.1} stroke={accent} strokeWidth={1}
                    initial={fin ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: d, duration: 0.25 }} />
                  {!fin && <motion.g initial={{ x: bx + 4, y: by - 1, opacity: 0, scale: 0.8 }} animate={{ x: 208, y: ty - 1, opacity: [0, 1, 1, 0], scale: 1 }}
                    transition={{ delay: d + 0.15, duration: 0.7, ease: [0.5, 0, 0.2, 1], opacity: { delay: d + 0.15, duration: 0.7, times: [0, 0.15, 0.85, 1] } }}>
                    <rect width={cw} height={14} rx={7} fill="var(--sen-dsc-bg,Canvas)" stroke={accent} strokeWidth={1} filter={sh} />
                    <text x={cw / 2} y={9.6} textAnchor="middle" fontSize={7} fontWeight={600} fill={accent}>{x.value}</text>
                  </motion.g>}
                  <g clipPath={`url(#${uid}r${i})`}>
                    <motion.text x={212} y={84 + i * 34} fontSize={8.5} fontWeight={700} fill="currentColor"
                      initial={fin ? false : { y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: d + 0.8, type: "spring", stiffness: 380, damping: 24 }}>{x.value}</motion.text>
                  </g>
                </g>
              })}
              <g transform="translate(333 47)">
                <motion.g initial={fin ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: D + 0.9, type: "spring", stiffness: 480, damping: 15 }}>
                  <circle r={7.5} fill={accent} />
                  <path d="M-3.3 0l2.3 2.3 4.4-4.6" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                </motion.g>
              </g>
            </motion.g>
          )}
        </AnimatePresence>
      </svg>
    </div>
  )
}
