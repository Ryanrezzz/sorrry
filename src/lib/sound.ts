/**
 * Tiny synthesized sound effects (Web Audio): no files, no network.
 * Every sound is triggered by something she tapped; nothing plays on its own,
 * and the browser only allows audio after the first touch anyway.
 */

type NoiseOpts = {
  at?: number
  dur: number
  gain: number
  type?: BiquadFilterType
  freq: number
  freqEnd?: number
  Q?: number
  attack?: number
}

type ToneOpts = {
  at?: number
  freq: number
  freqEnd?: number
  dur: number
  gain: number
  type?: OscillatorType
  attack?: number
}

const STORAGE_KEY = 'a-little-chocolate:muted'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noiseBuf: AudioBuffer | null = null
let muted = readMuted()
const listeners = new Set<() => void>()

function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function ensureContext() {
  if (ctx) return ctx
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -18
  comp.ratio.value = 4
  master = ctx.createGain()
  master.gain.value = muted ? 0 : 1
  master.connect(comp).connect(ctx.destination)

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noiseBuf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return ctx
}

/** Browsers (iOS especially) only start audio inside a user gesture: unlock on the first touch. */
function unlock() {
  const c = ensureContext()
  if (!c) return
  if (c.state !== 'running') c.resume().catch(() => {})
  // a silent blip is what actually wakes iOS up
  const src = c.createBufferSource()
  src.buffer = c.createBuffer(1, 1, 22050)
  src.connect(c.destination)
  src.start(0)
  if (c.state === 'running') removeUnlockListeners()
}

const unlockEvents = ['pointerdown', 'touchend', 'click', 'keydown'] as const
function removeUnlockListeners() {
  unlockEvents.forEach((e) => window.removeEventListener(e, unlock, true))
}
if (typeof window !== 'undefined') {
  unlockEvents.forEach((e) => window.addEventListener(e, unlock, true))
}

function ready() {
  // a context that is still resuming is fine: sounds just start the moment it wakes
  if (muted || !ctx || !master || ctx.state === 'closed') return null
  return ctx
}

function noise({ at = 0, dur, gain, type = 'bandpass', freq, freqEnd, Q = 1, attack = 0.005 }: NoiseOpts) {
  const c = ready()
  if (!c || !noiseBuf) return
  const t = c.currentTime + at
  const src = c.createBufferSource()
  src.buffer = noiseBuf
  const filter = c.createBiquadFilter()
  filter.type = type
  filter.Q.value = Q
  filter.frequency.setValueAtTime(freq, t)
  if (freqEnd) filter.frequency.exponentialRampToValueAtTime(freqEnd, t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(filter).connect(g).connect(master!)
  src.start(t, Math.random() * 1.5)
  src.stop(t + dur + 0.05)
}

function tone({ at = 0, freq, freqEnd, dur, gain, type = 'sine', attack = 0.005 }: ToneOpts) {
  const c = ready()
  if (!c) return
  const t = c.currentTime + at
  const osc = c.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(master!)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

/** A soft music-box style bell. */
function bell(freq: number, at = 0, gain = 0.07, dur = 1.4) {
  tone({ at, freq, dur, gain, attack: 0.004 })
  tone({ at, freq: freq * 2, dur: dur * 0.45, gain: gain * 0.3, attack: 0.002 })
  tone({ at, freq: freq * 3.01, dur: dur * 0.2, gain: gain * 0.12, attack: 0.002 })
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)

export const sfx = {
  /** gentle tap for buttons */
  tap() {
    tone({ freq: 880, freqEnd: 620, dur: 0.09, gain: 0.1, type: 'triangle' })
    noise({ dur: 0.025, gain: 0.04, type: 'highpass', freq: 4000 })
  },

  /** wax seal cracking */
  seal() {
    noise({ dur: 0.07, gain: 0.32, freq: 1800, Q: 1.2 })
    noise({ at: 0.035, dur: 0.1, gain: 0.22, freq: 900, Q: 1 })
    tone({ freq: 150, freqEnd: 70, dur: 0.14, gain: 0.22 })
  },

  /** paper swish (envelope flap, letter sliding) */
  paper(intensity = 1, at = 0) {
    noise({ at, dur: 0.5, gain: 0.16 * intensity, freq: 1100, freqEnd: 3200, Q: 0.7, attack: 0.14 })
  },

  /** the box being jiggled */
  shake() {
    ;[0, 0.12, 0.25, 0.38].forEach((at, i) => {
      noise({ at, dur: 0.07, gain: 0.2 - i * 0.03, type: 'lowpass', freq: 650 })
      tone({ at, freq: 190, freqEnd: 120, dur: 0.08, gain: 0.1 - i * 0.015 })
    })
  },

  /** satin ribbon slipping loose */
  ribbon() {
    noise({ dur: 0.75, gain: 0.11, freq: 2800, freqEnd: 6500, Q: 2.2, attack: 0.22 })
    noise({ at: 0.4, dur: 0.55, gain: 0.08, freq: 2400, freqEnd: 5200, Q: 2.2, attack: 0.18 })
  },

  /** cardboard lid lifting off */
  lid() {
    tone({ freq: 95, freqEnd: 58, dur: 0.28, gain: 0.16 })
    noise({ dur: 0.55, gain: 0.2, type: 'lowpass', freq: 900, freqEnd: 280, attack: 0.04 })
    noise({ at: 0.15, dur: 0.6, gain: 0.06, freq: 2500, freqEnd: 4500, Q: 0.6, attack: 0.2 })
  },

  /** the chocolate popping out, with a sprinkle of chimes */
  pop() {
    tone({ freq: 250, freqEnd: 760, dur: 0.13, gain: 0.26, attack: 0.003 })
    noise({ dur: 0.045, gain: 0.12, freq: 1600, Q: 1 })
    ;[1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(f, 0.08 + i * 0.075, 0.07, 1.3))
  },

  /** paper sleeve sliding off the bar */
  sleeve() {
    noise({ dur: 0.95, gain: 0.13, freq: 900, freqEnd: 2300, Q: 0.8, attack: 0.3 })
  },

  /** foil crinkling for `duration` seconds */
  crinkle(duration: number) {
    const grains = Math.round(duration * 46)
    for (let i = 0; i < grains; i++) {
      const at = Math.random() * duration
      // busier in the middle of the peel
      const density = Math.sin((at / duration) * Math.PI) * 0.7 + 0.3
      noise({
        at,
        dur: rand(0.012, 0.04),
        gain: rand(0.04, 0.16) * density,
        type: Math.random() > 0.5 ? 'highpass' : 'bandpass',
        freq: rand(2600, 7200),
        Q: 1.4,
        attack: 0.002,
      })
    }
    noise({ dur: duration, gain: 0.025, freq: 4200, Q: 0.8, attack: 0.3 })
  },

  /** the bite */
  crunch() {
    tone({ freq: 120, freqEnd: 60, dur: 0.1, gain: 0.2, attack: 0.002 })
    noise({ dur: 0.09, gain: 0.42, freq: 2300, Q: 0.9, attack: 0.002 })
    noise({ at: 0.05, dur: 0.12, gain: 0.3, freq: 1400, Q: 0.9, attack: 0.002 })
    noise({ at: 0.11, dur: 0.08, gain: 0.18, type: 'lowpass', freq: 3000, attack: 0.002 })
    for (let i = 0; i < 6; i++) {
      noise({ at: rand(0.16, 0.45), dur: 0.02, gain: rand(0.03, 0.07), type: 'highpass', freq: rand(3000, 6000) })
    }
  },

  /** little hearts floating up */
  hearts(at = 0) {
    bell(1318.5, at, 0.055, 1.2)
    bell(1760, at + 0.13, 0.05, 1.4)
  },

  /** a pen writing for `duration` seconds */
  pen(duration: number) {
    let at = 0
    while (at < duration) {
      const d = rand(0.07, 0.17)
      noise({ at, dur: d, gain: rand(0.04, 0.075), freq: rand(2800, 5200), Q: 3, attack: 0.02 })
      at += d + rand(0.02, 0.08)
    }
  },

  /** a warm, quiet chord to close on */
  close(at = 0) {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, at + i * 0.11, 0.045, 2.6))
  },
}

/** Shared context + master bus for the music engine. Only call from a user gesture the first time. */
export function getAudio() {
  const c = ensureContext()
  return c && master ? { ctx: c, master } : null
}

export function isMuted() {
  return muted
}

export function setMuted(next: boolean) {
  muted = next
  try {
    localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
  } catch {
    /* private mode: fine */
  }
  if (ctx && master) master.gain.setTargetAtTime(next ? 0 : 1, ctx.currentTime, 0.05)
  listeners.forEach((l) => l())
}

export function subscribeMuted(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
