// Mod Slot: a robot and a shelf of mod cartridges; each round the last cartridge pops back out, the next one flies off the shelf and clicks into the robot's side, and the robot gains what the mod brings: glasses, a headset or a beret, with the new skill named above its head.
// From SenUI (https://senui.app/components/mod-slot/). MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

export type SlotKind = "research" | "support" | "design"
export type SlotMod = {
  /** The skill, on the cartridge and over the robot's head. Keep it under about 9 characters. */
  label: string
  /** What the robot puts on: research is glasses, support a headset, design a beret. */
  kind?: SlotKind
  color?: string
}

export type ModSlotProps = {
  /** The cartridges on the shelf, up to three. */
  mods?: SlotMod[]
  /** Colour of the robot. Also --sen-msl-c. */
  color?: string
  /** Colour of the lotus bud. Also --sen-msl-a. */
  accent?: string
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops after the round on screen. */
  paused?: boolean
  /** Name of the picture for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

const MODS: SlotMod[] = [{ label: "Research", kind: "research", color: "#f08c00" }, { label: "Support", kind: "support", color: "#0c8599" }, { label: "Design", kind: "design", color: "#c2255c" }]
const ICON: Record<SlotKind, string> = {
  research: "M3 13.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M13 13.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M11 13h2M3.5 12l2-5.5M20.5 12l-2-5.5",
  support: "M5 14v-2a7 7 0 0 1 14 0v2M5 13.5h2.5v5H5zM16.5 13.5H19v5h-2.5zM19 18.5c0 1.5-2 2.5-5 2.5",
  design: "M14.5 4.5l5 5L11 18H6v-5zM12.5 6.5l5 5",
}
const KINDS: SlotKind[] = ["research", "support", "design"]
const ROW = [78, 140, 202], BX = 114, BY = 138, SX = 290
const EASE = [0.5, 0, 0.2, 1] as const
const css = `.sen-msl-blink{transform-box:fill-box;transform-origin:center;animation:sen-msl-blink 3.4s infinite}.sen-msl[data-still] *{animation-play-state:paused}@keyframes sen-msl-blink{0%,90%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}@media (prefers-reduced-motion:reduce){.sen-msl *{animation:none!important}}`

/** What a mod puts on the robot, drawn around a head centred on 0,0. */
function Wear({ kind, color }: { kind: SlotKind; color: string }) {
  if (kind === "research") return <g fill={color} fillOpacity={0.16} stroke={color} strokeWidth={2.8}><rect x={-27} y={-10} width={23} height={23} rx={9} /><rect x={4} y={-10} width={23} height={23} rx={9} /><path d="M-4 0h8" /></g>
  if (kind === "support") return <g><path d="M-50-4C-50-60 50-60 50-4" fill="none" stroke="#212529" strokeWidth={5} strokeLinecap="round" /><rect x={-58} y={-12} width={14} height={27} rx={7} fill={color} /><rect x={44} y={-12} width={14} height={27} rx={7} fill={color} /><path d="M-51 15q-1 21 19 23" fill="none" stroke="#212529" strokeWidth={3} strokeLinecap="round" /><circle cx={-30} cy={38} r={4.5} fill={color} /></g>
  return <g transform="rotate(-12)"><ellipse cx={-8} cy={-38} rx={37} ry={12.5} fill={color} /><path d="M-40-36q32 9 64 0" fill="none" stroke="#000" strokeOpacity={0.18} strokeWidth={3} /><path d="M-8-50l3-8" stroke={color} strokeWidth={3.5} strokeLinecap="round" /></g>
}

export function ModSlot({ mods = MODS, color = "#4c6ef5", accent = "#e64980", size = 360, speed = 1, paused = false, label = "A robot plugging in mod cartridges, one skill at a time", className, style }: ModSlotProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [run, setRun] = useState(0)
  const list = mods.slice(0, 3), n = Math.max(1, list.length)
  const cur = Math.max(0, run - 1) % n, prev = run > 1 && n > 1 ? (run - 2) % n : -1
  const still = reduce || run === 0
  const s = (t: number) => t / speed
  const fly = 0.55, plug = fly + 0.9, end = plug + 2.9

  useEffect(() => { if (live) setRun((r) => r + 1) }, [live])
  useEffect(() => {
    if (!live || !run) return
    const t = setTimeout(() => setRun((r) => r + 1), s(end) * 1000)
    return () => clearTimeout(t)
  }, [run, live])

  const at = (t: number, more: object = {}) => ({ delay: s(t), ...more })
  const ini = still ? false : undefined
  const C = "var(--sen-msl-c)", A = "var(--sen-msl-a)"
  const kindOf = (i: number) => list[i]?.kind ?? KINDS[i % 3]
  const hueOf = (i: number) => list[i]?.color ?? accent
  // Where a cartridge sits once it is in: behind the body, with its grip left showing.
  const dock = (i: number) => ({ x: BX + 18 - SX, y: BY + 62 - ROW[i], scale: 0.62 })

  return (
    <div ref={ref} role="img" aria-label={label} data-still={live ? undefined : ""} className={["sen-msl", className].filter(Boolean).join(" ")} style={{ "--sen-msl-c": color, "--sen-msl-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        <rect x={SX - 58} y={40} width={116} height={200} rx={20} fill="currentColor" opacity={0.045} />
        {list.map((_, i) => <rect key={i} x={SX - 46} y={ROW[i] - 23} width={92} height={46} rx={12} fill="none" stroke="currentColor" strokeOpacity={0.2} strokeDasharray="4 4" />)}
        <g key={run}>
          {list.map((m, i) => {
            const c = hueOf(i), d = dock(i)
            const move = i === cur ? { initial: ini ?? { x: 0, y: 0, scale: 1 }, animate: still ? d : { x: [0, d.x + 62, d.x], y: [0, d.y, d.y], scale: [1, 0.62, 0.62] }, transition: at(fly, { duration: s(0.9), times: [0, 0.62, 1], ease: EASE }) }
              : i === prev ? { initial: d, animate: { x: [d.x, d.x + 62, 0], y: [d.y, d.y, 0], scale: [0.62, 0.62, 1] }, transition: { duration: s(0.6), times: [0, 0.3, 1], ease: EASE } } : {}
            // What is printed on a cartridge hides while it is in, so only the grip shows beside the body.
            const fade = i === cur ? { initial: ini ?? { opacity: 1 }, animate: { opacity: 0 }, transition: at(fly + 0.5, { duration: s(0.25) }) } : i === prev ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: at(0.2, { duration: s(0.25) }) } : {}
            return (
              <g key={i} transform={`translate(${SX} ${ROW[i]})`}>
                <motion.g {...move}>
                  <rect x={-46} y={-23} width={92} height={46} rx={12} fill="var(--sen-msl-bg,Canvas)" stroke={c} strokeOpacity={0.55} strokeWidth={1.5} />
                  <rect x={-46} y={-23} width={92} height={46} rx={12} fill={c} fillOpacity={0.1} />
                  <motion.g {...fade}>
                    <path d={ICON[kindOf(i)]} transform="translate(-41 -11) scale(.92)" fill="none" stroke={c} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
                    <text x={-15} y={-1} fontSize={10.5} fontWeight={650} fill="currentColor">{m.label}</text>
                    {[0, 1, 2, 3].map((k) => <rect key={k} x={-15 + k * 7} y={7} width={4} height={8} rx={1.5} fill={c} opacity={0.75} />)}
                  </motion.g>
                  <path d="M36-9v18M40-9v18" stroke={c} strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />
                </motion.g>
              </g>
            )
          })}
        </g>
        <ellipse cx={BX} cy={250} rx={42} ry={6} fill="currentColor" opacity={0.12} />
        <g transform={`translate(${BX} ${BY})`}>
          <g>
            <motion.g key={run} initial={ini} animate={{ x: still ? 0 : [0, -8, 3, 0] }} transition={at(plug - 0.06, { duration: s(0.45), ease: "easeOut" })}>
              <path d="M-27 56q-16 7-14 25M27 52q19-3 21-25" fill="none" stroke={C} strokeWidth={9} strokeLinecap="round" />
              <circle cx={48} cy={25} r={7.5} fill={C} />
              <rect x={-9} y={33} width={18} height={12} fill={C} /><rect x={-9} y={33} width={18} height={12} opacity={0.22} />
              <rect x={-28} y={42} width={56} height={40} rx={16} fill={C} />
              <rect x={20} y={50} width={5} height={24} rx={2.5} fill="#16161d" opacity={0.55} />
              <circle cx={-6} cy={62} r={6.5} fill="#fff" opacity={0.92} />
              <motion.circle cx={-6} cy={62} r={3.4} fill={hueOf(cur)} initial={ini ?? { scale: 0 }} animate={{ scale: still ? 1 : [0, 1.9, 1] }} transition={at(plug, { duration: s(0.4) })} />
              <path d="M0-37V-54" stroke={C} strokeWidth={3.5} strokeLinecap="round" />
              <g transform="translate(0 -53)">
                <motion.g style={{ originY: 1 }} initial={ini} animate={{ rotate: still ? 0 : [0, 24, -16, 8, 0] }} transition={at(plug, { duration: s(0.8), ease: "easeOut" })}>
                  <path d="M0-19c6.5 5 8.5 12 0 19c-8.5-7-6.5-14 0-19Z" fill={A} />
                </motion.g>
              </g>
              <rect x={-54} y={-9} width={10} height={20} rx={5} fill={C} /><rect x={44} y={-9} width={10} height={20} rx={5} fill={C} />
              <rect x={-46} y={-37} width={92} height={74} rx={26} fill={C} />
              <rect x={-33} y={-29} width={26} height={5} rx={2.5} fill="#fff" opacity={0.3} />
              <rect x={-34} y={-20} width={68} height={45} rx={17} fill="#16161d" />
              <g className="sen-msl-blink"><rect x={-20} y={-6} width={10} height={15} rx={5} fill="#fff" /><rect x={10} y={-6} width={10} height={15} rx={5} fill="#fff" /></g>
              <motion.path d="M-5 16q5 4 10 0" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" initial={ini ?? { opacity: 0 }} animate={{ opacity: 1 }} transition={at(plug + 0.1, { duration: 0.15 })} />
              {prev >= 0 && !still && <motion.g initial={{ scale: 1, opacity: 1 }} animate={{ scale: 0.4, opacity: 0 }} transition={{ duration: s(0.22) }}><Wear kind={kindOf(prev)} color={hueOf(prev)} /></motion.g>}
              <motion.g initial={ini ?? { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={at(plug + 0.12, { type: "spring", stiffness: 460, damping: 13 })}><Wear kind={kindOf(cur)} color={hueOf(cur)} /></motion.g>
              <g transform="translate(0 -92)">
                <motion.g initial={ini ?? { scale: 0.5, opacity: 0, y: 14 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={at(plug + 0.3, { type: "spring", stiffness: 420, damping: 18 })}>
                  <rect x={-44} y={-12} width={88} height={24} rx={12} fill={hueOf(cur)} />
                  <text y={4} fontSize={11} fontWeight={700} fill="#fff" textAnchor="middle">+ {list[cur]?.label}</text>
                </motion.g>
              </g>
            </motion.g>
          </g>
        </g>
      </svg>
    </div>
  )
}
