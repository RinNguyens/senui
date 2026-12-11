// useSound: twelve small interface sounds in nine timbres, made with Web Audio and no audio files.
// From SenUI (https://senui.app/components/use-sound/). MIT.
import { useCallback, useRef, useSyncExternalStore } from "react"

export type SoundName = "tap" | "click" | "toggle-on" | "toggle-off" | "hover" | "success" | "error" | "warning" | "notify" | "pop" | "swipe" | "type"
export type SoundPack = "soft" | "bamboo" | "bronze" | "glass" | "zither" | "monochord" | "chip" | "water" | "wood"

export type SoundOptions = {
  /** The timbre: soft (sine), bamboo (a wooden knock), bronze (a small bell), glass (bright and high), zither (a plucked
   * string), monochord (a sliding, wavering string), chip (8-bit blips), water (a droplet), wood (a marimba bar). */
  pack?: SoundPack
  /** Loudness, 0 to 1. */
  volume?: number
  /** Semitones up or down, -12 to 12. */
  pitch?: number
  /** Multiplies how long the sound rings. */
  decay?: number
  /** Multiplies the upper partials, 0 (dull) to 2 (bright). */
  brightness?: number
  /** Multiplies the breath and click in the sound, 0 to 3. */
  noise?: number
}

/** One partial or noise burst: start (s), frequency (Hz; the filter's for noise), glide target, wave, attack, decay, gain,
 * filter Q, and vibrato [Hz, depth as a share of the frequency] that swells in. */
export type Voice = { t: number; f: number; to?: number; w: OscillatorType | "noise"; a: number; d: number; g: number; q?: number; m?: number[] }

// A pack: partials [ratio, gain, decay], wave, pitch ratio, decay scale, attack, knock (noise) gain and filter; and
// optionally a glide every note makes [from, to] (ratios), vibrato [Hz, depth], an arpeggio of ratios and a level.
type Pack = { p: number[][]; w: OscillatorType; k: number; d: number; a: number; n: number; nf: number; s?: number[]; m?: number[]; r?: number[]; l?: number }
const PACKS: Record<SoundPack, Pack> = {
  soft: { p: [[1, 1, 1], [2, 0.1, 0.5]], w: "sine", k: 1, d: 1, a: 0.008, n: 0, nf: 3000 },
  // A struck bamboo tube: the inharmonic modes of a bar, gone almost at once, over a short knock.
  bamboo: { p: [[1, 1, 1], [2.76, 0.35, 0.4], [5.4, 0.12, 0.25]], w: "sine", k: 0.7, d: 0.7, a: 0.002, n: 0.35, nf: 1800 },
  // A small bronze bell: hum, prime, minor third, fifth, nominal and above; the detuned prime beats.
  bronze: { p: [[0.5, 0.3, 1.4], [1, 1, 1], [1.004, 0.4, 0.9], [1.19, 0.45, 0.8], [1.5, 0.3, 0.7], [2, 0.5, 0.6], [2.74, 0.25, 0.4], [3.76, 0.14, 0.3]], w: "sine", k: 0.5, d: 2.4, a: 0.003, n: 0.06, nf: 4000 },
  // A struck wine glass: few, high, long partials.
  glass: { p: [[1, 1, 1], [2.32, 0.45, 0.6], [4.25, 0.25, 0.4], [6.63, 0.12, 0.3]], w: "sine", k: 1.5, d: 1.3, a: 0.001, n: 0.04, nf: 9000 },
  // A plucked zither string (đàn tranh): harmonics that die from the top down, as in Karplus–Strong, over a bright pick.
  zither: { p: [[1, 1, 1], [2.002, 0.6, 0.62], [3.006, 0.4, 0.45], [4.012, 0.26, 0.34], [5.02, 0.16, 0.26], [6.03, 0.1, 0.2]], w: "sine", k: 1, d: 1.8, a: 0.001, n: 0.3, nf: 5000 },
  // The monochord (đàn bầu): a near-pure harmonic that slides up into the note and wavers as the rod bends.
  monochord: { p: [[1, 1, 1], [2, 0.25, 0.7], [3, 0.08, 0.5]], w: "sine", k: 1, d: 2, a: 0.012, n: 0, nf: 3000, s: [0.89, 1], m: [5.5, 0.014] },
  // An 8-bit console: square waves that blip up a fifth and an octave.
  chip: { p: [[1, 1, 1]], w: "square", k: 1, d: 0.8, a: 0.001, n: 0, nf: 3000, r: [1, 1.5, 2], l: 0.45 },
  // A water drop: a bubble's sine whose pitch rises as it rings.
  water: { p: [[1, 1, 1], [2.1, 0.08, 0.3]], w: "sine", k: 0.9, d: 0.6, a: 0.002, n: 0, nf: 2000, s: [0.7, 1.35] },
  // A marimba bar: the bar's tuned modes (1, 4, 10) over a long tone from the resonator tube and a soft mallet.
  wood: { p: [[1, 1, 1.2], [3.93, 0.3, 0.3], [9.2, 0.1, 0.14]], w: "sine", k: 0.5, d: 1.5, a: 0.002, n: 0.18, nf: 900 },
}

// Each sound: [start, Hz, length, gain, glide to]. A negative Hz is a noise burst through a band-pass
// at that Hz: [start, -Hz, length, gain, glide to, Q].
const SOUNDS: Record<SoundName, number[][]> = {
  tap: [[0, 880, 0.07, 0.7], [0, -3500, 0.02, 0.25]],
  click: [[0, 1760, 0.03, 0.45], [0, -6000, 0.012, 0.5, 0, 2]],
  "toggle-on": [[0, 660, 0.08, 0.5], [0.06, 990, 0.14, 0.55]],
  "toggle-off": [[0, 990, 0.08, 0.5], [0.06, 660, 0.14, 0.5]],
  hover: [[0, 1250, 0.05, 0.16, 1320]],
  success: [[0, 523, 0.18, 0.45], [0.08, 659, 0.18, 0.45], [0.16, 784, 0.45, 0.55]],
  error: [[0, 392, 0.12, 0.5], [0.11, 277, 0.32, 0.6], [0.11, 293, 0.32, 0.25]],
  warning: [[0, 587, 0.12, 0.5], [0.16, 587, 0.2, 0.5]],
  notify: [[0, 1047, 0.3, 0.4], [0.1, 1319, 0.5, 0.45]],
  pop: [[0, 380, 0.08, 0.65, 900], [0, -2000, 0.015, 0.2]],
  swipe: [[0, -700, 0.22, 0.45, 3800, 1.4]],
  type: [[0, -2800, 0.025, 0.5, 0, 1.2], [0, 1900, 0.02, 0.18]],
}
export const SOUND_NAMES = Object.keys(SOUNDS) as SoundName[]
export const SOUND_PACKS = Object.keys(PACKS) as SoundPack[]

function hit(out: Voice[], pk: Pack, f: number, t: number, len: number, g: number, to: number, o: SoundOptions) {
  const b = o.brightness ?? 1, norm = (pk.l ?? 1) / Math.sqrt(pk.p.reduce((s, p) => s + p[1], 0))
  const [s0, s1] = pk.s ?? [1, 1], ar = pk.r ?? [1], n = Math.max(1, Math.min(ar.length, Math.floor(len / 0.05)))
  // An arpeggio packs its steps 40 ms apart; the last one rings for the rest of the note.
  for (let i = 0; i < n; i++) for (const [r, pg, pd] of pk.p) {
    const gain = g * pg * norm * (r > 1 ? b ** Math.log2(r) : 1), x = r * ar[i], end = to || (pk.s ? f : 0)
    const d = (i < n - 1 ? 0.035 : Math.max(0.03, len - i * 0.04)) * (o.decay ?? 1) * pk.d * pd
    if (f * x < 16000 && gain > 0.002) out.push({ t: t + i * 0.04, f: f * x * s0, to: end ? end * x * s1 : undefined, w: pk.w, a: pk.a, d, g: gain, m: pk.m })
  }
  if (pk.n && o.noise !== 0) out.push({ t, f: pk.nf * (0.5 + b / 2), w: "noise", a: 0.001, d: 0.012, g: g * pk.n * (o.noise ?? 1), q: 1.5 })
}

/** The voices that make `name` with these options. Pure: use it to draw, render offline or export. */
export function voices(name: SoundName, o: SoundOptions = {}): Voice[] {
  const pk = PACKS[o.pack ?? "soft"] ?? PACKS.soft, k = pk.k * 2 ** ((o.pitch ?? 0) / 12), out: Voice[] = []
  const nk = Math.sqrt(k) * (0.5 + (o.brightness ?? 1) / 2)
  for (const [t, f, len, g, to = 0, q = 1] of SOUNDS[name] ?? []) {
    if (f > 0) hit(out, pk, f * k, t, len, g, to * k, o)
    else if (o.noise !== 0) out.push({ t, f: -f * nk, to: to ? to * nk : undefined, w: "noise", a: 0.002, d: len * (o.decay ?? 1), g: g * (o.noise ?? 1), q })
  }
  return out
}

/** One note of a pack at `freq` Hz, for instruments and sequencers. The pack does not shift its pitch. */
export function note(freq: number, o: SoundOptions = {}, len = 0.35, gain = 0.5): Voice[] {
  const out: Voice[] = []
  hit(out, PACKS[o.pack ?? "soft"] ?? PACKS.soft, freq * 2 ** ((o.pitch ?? 0) / 12), 0, len, gain, 0, o)
  return out
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>()
function noiseOf(c: BaseAudioContext) {
  let b = noises.get(c)
  if (!b) {
    b = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    noises.set(c, b)
  }
  return b
}

/** Schedules `vs` on `c` into `out`, starting at `at` on the context's clock. Returns when the last one ends. */
export function schedule(c: BaseAudioContext, out: AudioNode, vs: Voice[], at: number) {
  let end = at
  const ny = c.sampleRate / 2 - 50
  for (const v of vs) {
    const t = at + v.t, stop = t + v.a + v.d + 0.03, env = c.createGain()
    let src: AudioScheduledSourceNode, hz: AudioParam
    if (v.w === "noise") {
      const n = c.createBufferSource(), bp = c.createBiquadFilter()
      n.buffer = noiseOf(c)
      n.loop = true
      bp.type = "bandpass"
      bp.Q.value = v.q ?? 1
      n.connect(bp).connect(env)
      src = n
      hz = bp.frequency
    } else {
      const osc = c.createOscillator()
      osc.type = v.w
      osc.connect(env)
      src = osc
      hz = osc.frequency
    }
    // Above half the sample rate a frequency is out of range: hold it just under.
    hz.setValueAtTime(Math.min(v.f, ny), t)
    if (v.to) hz.exponentialRampToValueAtTime(Math.min(v.to, ny), t + v.a + v.d * 0.7)
    if (v.m) {
      // Vibrato: a slow oscillator added to the frequency, swelling in over the first half of the note.
      const lfo = c.createOscillator(), depth = c.createGain()
      lfo.frequency.value = v.m[0]
      depth.gain.setValueAtTime(0, t)
      depth.gain.linearRampToValueAtTime(v.f * v.m[1], t + v.a + v.d * 0.5)
      lfo.connect(depth).connect(hz)
      lfo.start(t)
      lfo.stop(stop)
    }
    env.gain.setValueAtTime(0.0001, t)
    env.gain.linearRampToValueAtTime(v.g, t + v.a)
    env.gain.exponentialRampToValueAtTime(0.0001, t + v.a + v.d)
    env.connect(out)
    src.onended = () => env.disconnect()
    src.start(t)
    src.stop(stop)
    end = Math.max(end, stop)
  }
  return end
}

// One context and one limiter for the whole page, made on the first sound.
let ctx: AudioContext | null = null
let bus: AudioNode | null = null

/** The page's shared AudioContext. Null on the server and before the visitor's first click or key press. */
export function soundContext(): AudioContext | null {
  if (typeof window === "undefined" || !window.AudioContext) return null
  if (!ctx) {
    // Browsers refuse to start audio before a gesture; asking early only logs a warning.
    if (navigator.userActivation?.hasBeenActive === false) return null
    ctx = new AudioContext()
    const lim = ctx.createDynamicsCompressor()
    lim.threshold.value = -6
    lim.ratio.value = 12
    lim.connect(ctx.destination)
    bus = lim
  }
  if (ctx.state !== "running") void ctx.resume()
  return ctx
}

const KEY = "senui.sound.muted"
let muted: boolean | null = null
const subs = new Set<() => void>()

/** True when every sound from useSound is silenced. Kept in this browser. */
export function soundMuted() {
  if (muted === null) try { muted = localStorage.getItem(KEY) === "1" } catch { return false }
  return muted
}

/** Silences (or brings back) every sound from useSound on the page, and remembers it. */
export function setSoundMuted(m: boolean) {
  muted = m
  try { localStorage.setItem(KEY, m ? "1" : "0") } catch { /* private mode: this visit only */ }
  subs.forEach((f) => f())
}

function subscribe(f: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) { muted = e.newValue === "1"; f() } }
  subs.add(f)
  window.addEventListener("storage", other)
  return () => { subs.delete(f); window.removeEventListener("storage", other) }
}

/** The mute switch as state, for a toggle in your interface. */
export function useSoundMuted(): [boolean, (m: boolean) => void] {
  return [useSyncExternalStore(subscribe, soundMuted, () => false), setSoundMuted]
}

/** Plays `name` now. Silent when muted, while the page is hidden, and before the first gesture. */
export function playSound(name: SoundName, o: SoundOptions = {}) {
  if (soundMuted() || typeof document === "undefined" || document.hidden) return
  const c = soundContext()
  if (!c || !bus) return
  const out = c.createGain()
  out.gain.value = Math.max(0, Math.min(1, o.volume ?? 0.5)) * 0.7
  out.connect(bus)
  const end = schedule(c, out, voices(name, o), c.currentTime + 0.005)
  setTimeout(() => out.disconnect(), (end - c.currentTime) * 1000 + 100)
}

/** A stable function that plays `name`. Options are read when it plays, so they may change freely. */
export function useSound(name: SoundName, options: SoundOptions = {}) {
  const o = useRef(options)
  o.current = options
  return useCallback(() => playSound(name, o.current), [name])
}
