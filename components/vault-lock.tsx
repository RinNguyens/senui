// Vault Lock: a round vault door whose dial, engraved like the face of a bronze drum, spins and settles, then the bolts shoot out one by one and a SECURED seal is stamped on; it holds, unlocks gently and starts again.
// From SenUI (https://senui.app/components/vault-lock/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react"

export type VaultLockProps = {
  /** The word round the seal. */
  seal?: string
  /** How many bolts round the rim, 4 to 12. */
  bolts?: number
  /** Colour of the bolts, the star and the seal. Also --sen-vlk-a. */
  accent?: string
  /** Width in px; the height is a little less. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops where it is. */
  paused?: boolean
  /** Name of the picture for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

const P = (r: number, a: number) => `${(r * Math.sin(a)).toFixed(1)},${(-r * Math.cos(a)).toFixed(1)}`
/** The sun at the heart of a Đông Sơn drum: fourteen rays. */
const STAR = "M" + Array.from({ length: 28 }, (_, i) => P(i % 2 ? 6.5 : 15, (i * Math.PI) / 14)).join("L") + "Z"
const ZIG = "M" + Array.from({ length: 49 }, (_, i) => P(i % 2 ? 21 : 27, (i * Math.PI) / 24)).join("L")
const TICKS = Array.from({ length: 36 }, (_, i) => `M${P(37, (i * Math.PI) / 18)}L${P(43, (i * Math.PI) / 18)}`).join("")
/** open, spin, bolts, sealed, unlock: how long each lasts, in seconds at speed 1. */
const LONG = [0.8, 1.3, 1.1, 2.6, 1.2]

export function VaultLock({ seal = "SECURED", bolts = 8, accent = "#c2255c", size = 260, speed = 1, paused = false, label = "A vault door locking itself", className, style }: VaultLockProps) {
  const ref = useRef<HTMLDivElement>(null)
  const uid = "sen-vlk" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const [phase, setPhase] = useState(0)
  const live = near && !paused && !reduce
  useEffect(() => {
    if (!live) return
    const t = setTimeout(() => setPhase((p) => (p + 1) % 5), (LONG[phase] * 1000) / speed)
    return () => clearTimeout(t)
  }, [live, phase, speed])

  const ph = reduce ? 3 : phase
  const shut = ph === 2 || ph === 3
  const nb = Math.max(4, Math.min(12, bolts))
  const still = reduce ? { duration: 0 } : null
  const ring = `M0,-22.5A22.5,22.5 0 1 1 0,22.5A22.5,22.5 0 1 1 0,-22.5`

  return (
    <div ref={ref} role="img" aria-label={label} className={["sen-vlk", className].filter(Boolean).join(" ")} style={{ "--sen-vlk-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <svg viewBox="0 0 240 226" width="100%" style={{ display: "block", overflow: "visible" }} aria-hidden="true">
        <defs>
          <filter id={uid + "s"} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000" floodOpacity={0.14} /></filter>
          <clipPath id={uid + "c"}><circle r={78} /></clipPath>
          <linearGradient id={uid + "g"} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity={0} /><stop offset=".5" stopColor="#fff" stopOpacity={0.55} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient>
          <path id={uid + "t"} d={ring} />
        </defs>
        <rect x={20} y={10} width={200} height={200} rx={38} fill="var(--sen-vlk-bg,Canvas)" stroke="currentColor" strokeOpacity={0.1} filter={`url(#${uid}s)`} />
        <g transform="translate(120 110)">
          <circle r={96} fill="currentColor" fillOpacity={0.035} />
          {Array.from({ length: nb }, (_, i) => (
            <g key={i} transform={`rotate(${(i * 360) / nb})`}>
              <rect x={-5.5} y={-98} width={11} height={20} rx={3} fill="none" stroke="currentColor" strokeOpacity={0.12} />
              <motion.rect x={-4.5} y={-78} width={9} height={17} rx={2.5} fill={accent} initial={false} animate={{ y: shut ? -14 : 0 }}
                transition={still ?? { type: "spring", stiffness: 520, damping: 22, delay: shut ? i * 0.08 : (nb - 1 - i) * 0.04 }} />
            </g>
          ))}
          <motion.g initial={false} animate={ph === 3 && !reduce ? { scale: [1, 0.975, 1] } : { scale: 1 }} transition={{ duration: 0.35, delay: 0.18 }}>
            <circle r={78} fill="var(--sen-vlk-bg,Canvas)" stroke="currentColor" strokeOpacity={0.24} strokeWidth={2.5} />
            <circle r={78} fill={accent} fillOpacity={0.04} />
            <circle r={70} fill="none" stroke="currentColor" strokeOpacity={0.1} />
            {Array.from({ length: 16 }, (_, i) => <circle key={i} r={1.6} transform={`rotate(${i * 22.5}) translate(0 -74)`} fill="currentColor" fillOpacity={0.22} />)}
            <motion.g initial={false} animate={{ rotate: ph >= 1 && ph <= 3 ? 300 : 0 }}
              transition={still ?? (ph === 1 ? { type: "spring", stiffness: 38, damping: 7 } : { type: "spring", stiffness: 55, damping: 14 })}>
              <circle r={68} fill="none" />
              <g stroke="currentColor" strokeOpacity={0.5} strokeWidth={4.5} strokeLinecap="round">
                {[0, 120, 240].map((a) => <path key={a} d="M0,0V-58" transform={`rotate(${a})`} />)}
              </g>
              {[0, 120, 240].map((a) => <circle key={a} r={6} transform={`rotate(${a}) translate(0 -60)`} fill="var(--sen-vlk-bg,Canvas)" stroke="currentColor" strokeOpacity={0.5} strokeWidth={2.5} />)}
              <circle r={45} fill="var(--sen-vlk-bg,Canvas)" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} />
              <g fill="none" stroke="currentColor" strokeOpacity={0.32} strokeWidth={1}>
                <circle r={36} /><circle r={28} /><path d={TICKS} /><path d={ZIG} strokeLinejoin="round" />
              </g>
              <path d={STAR} fill={accent} />
              <circle r={2.6} fill="var(--sen-vlk-bg,Canvas)" />
            </motion.g>
            <path d="M-5,-53L5,-53L0,-46Z" fill={accent} />
            {ph === 3 && !reduce && <g clipPath={`url(#${uid}c)`}>
              <motion.rect y={-110} width={42} height={220} fill={`url(#${uid}g)`} transform="rotate(24)" initial={{ x: -150 }} animate={{ x: 110 }} transition={{ duration: 1.1 / speed, delay: 0.5, ease: "easeInOut" }} />
            </g>}
          </motion.g>
        </g>
        <AnimatePresence>
          {ph === 3 && (
            <motion.g key="seal" exit={{ opacity: 0, transition: { duration: 0.3 } }}>
              <g transform="translate(186 176)">
                <motion.g initial={reduce ? false : { scale: 2.1, opacity: 0, rotate: -44 }} animate={{ scale: 1, opacity: 1, rotate: -14 }} transition={{ type: "spring", stiffness: 520, damping: 16, delay: 0.1 }}>
                  <circle r={27} fill="var(--sen-vlk-bg,Canvas)" stroke={accent} strokeWidth={1.8} />
                  <circle r={18} fill={accent} fillOpacity={0.1} stroke={accent} strokeWidth={0.8} strokeDasharray="1.6 1.6" />
                  <text fontSize={6.2} fontWeight={800} fill={accent} letterSpacing=".06em"><textPath href={`#${uid}t`} textLength={138} lengthAdjust="spacing">{`${seal} · ${seal} · `}</textPath></text>
                  <path d="M-6,0l4,4 8,-8.5" fill="none" stroke={accent} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
                </motion.g>
              </g>
            </motion.g>
          )}
        </AnimatePresence>
      </svg>
    </div>
  )
}
