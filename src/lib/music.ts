/**
 * An original, slow piano lullaby, synthesized live with Web Audio (no audio files).
 * 3/4 time, F major: a broken-chord left hand, a simple singing melody, a warm pad and a soft room reverb.
 * It starts only from a tap, fades in gently and loops for as long as she stays.
 */
import { getAudio, isMuted } from './sound'

const BPM = 72
const BEAT = 60 / BPM
const BAR = BEAT * 3
const LOOKAHEAD = 0.8 // seconds of music scheduled in advance
const TICK = 150 // ms between scheduler checks

type Chord = { bass: number; tones: number[] }

// MIDI note numbers. The chord tones are spread for the left-hand pattern.
const CHORDS: Chord[] = [
  { bass: 41, tones: [48, 52, 57] }, // Fmaj7
  { bass: 45, tones: [52, 55, 60] }, // Am7
  { bass: 46, tones: [53, 57, 62] }, // Bbmaj7
  { bass: 48, tones: [55, 60, 64] }, // C
  { bass: 38, tones: [53, 57, 60] }, // Dm7
  { bass: 45, tones: [52, 55, 60] }, // Am7
  { bass: 43, tones: [50, 53, 58] }, // Gm7
  { bass: 48, tones: [53, 55, 58] }, // C7sus
]

type Note = [midi: number | null, beats: number]

// two eight-bar melodic phrases (original)
const MELODY_A: Note[][] = [
  [[76, 2], [72, 1]],
  [[76, 1], [74, 0.5], [72, 0.5], [69, 1]],
  [[74, 2], [77, 1]],
  [[76, 3]],
  [[77, 1.5], [76, 0.5], [74, 1]],
  [[72, 2], [69, 1]],
  [[70, 1], [74, 1], [77, 1]],
  [[76, 2], [null, 1]],
]
const MELODY_B: Note[][] = [
  [[81, 2], [79, 0.5], [77, 0.5]],
  [[76, 2], [72, 1]],
  [[74, 1], [77, 1], [81, 1]],
  [[79, 3]],
  [[77, 1], [76, 1], [74, 1]],
  [[76, 1], [72, 2]],
  [[74, 1.5], [72, 0.5], [70, 1]],
  [[72, 3]],
]

/** 4 bars of intro, then a 24-bar loop: phrase A, phrase B, and 8 quieter bars of just the left hand. */
function barAt(index: number): { chord: Chord; melody: Note[] | null; soft: boolean } {
  if (index < 4) return { chord: CHORDS[index], melody: null, soft: true }
  const i = (index - 4) % 24
  if (i < 8) return { chord: CHORDS[i], melody: MELODY_A[i], soft: false }
  if (i < 16) return { chord: CHORDS[i - 8], melody: MELODY_B[i - 8], soft: false }
  return { chord: CHORDS[i - 16], melody: null, soft: true }
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)
const jitter = (amount: number) => (Math.random() * 2 - 1) * amount

let bus: GainNode | null = null
let tone: BiquadFilterNode | null = null
let timer: number | null = null
let nextBar = 0
let barIndex = 0

function makeReverb(ctx: AudioContext) {
  const seconds = 3.4
  const len = Math.floor(ctx.sampleRate * seconds)
  const ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2)
  }
  const conv = ctx.createConvolver()
  conv.buffer = ir
  return conv
}

/** A soft, felt-piano-ish note. */
function piano(ctx: AudioContext, out: AudioNode, midi: number, t: number, vel: number, ring: number) {
  const f = hz(midi)
  const amp = ctx.createGain()
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 0.4
  lp.frequency.setValueAtTime(700 + vel * 2600, t)
  lp.frequency.exponentialRampToValueAtTime(650, t + 1.3)

  const peak = 0.22 * vel
  amp.gain.setValueAtTime(0.0001, t)
  amp.gain.linearRampToValueAtTime(peak, t + 0.012)
  amp.gain.exponentialRampToValueAtTime(peak * 0.32, t + 0.45)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + ring)

  const parts: [OscillatorType, number, number][] = [
    ['sine', 1, 1],
    ['triangle', 1.0015, 0.28],
    ['sine', 2, 0.07],
  ]
  for (const [type, mult, g] of parts) {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = f * mult
    const og = ctx.createGain()
    og.gain.value = g
    o.connect(og).connect(lp)
    o.start(t)
    o.stop(t + ring + 0.1)
  }
  lp.connect(amp).connect(out)
}

/** A warm pad holding the chord under the bar. */
function pad(ctx: AudioContext, out: AudioNode, tones: number[], t: number, len: number, level: number) {
  const amp = ctx.createGain()
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 820
  amp.gain.setValueAtTime(0.0001, t)
  amp.gain.linearRampToValueAtTime(level, t + 1.1)
  amp.gain.setValueAtTime(level, t + len - 0.2)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + len + 1.4)
  for (const m of tones) {
    for (const cents of [-6, 6]) {
      const o = ctx.createOscillator()
      o.type = 'triangle'
      o.frequency.value = hz(m + 12)
      o.detune.value = cents
      o.connect(lp)
      o.start(t)
      o.stop(t + len + 1.5)
    }
  }
  lp.connect(amp).connect(out)
}

function scheduleBar(ctx: AudioContext, index: number, t0: number) {
  if (!bus || isMuted()) return
  const { chord, melody, soft } = barAt(index)
  const lh = soft ? 0.5 : 0.62

  // left hand: bass, then a rocking broken chord in six eighths
  const [a, b, c] = chord.tones
  const pattern = [chord.bass, a, b, c, b + 12 > 72 ? b : b + 12, a]
  pattern.forEach((m, i) => {
    const t = t0 + i * (BEAT / 2) + jitter(0.008)
    const vel = (i === 0 ? lh + 0.12 : lh - 0.08 + jitter(0.06)) * (i === 0 ? 1 : 0.85)
    piano(ctx, bus!, m, t, vel, i === 0 ? BAR * 1.3 : 1.9)
  })

  pad(ctx, bus, chord.tones, t0, BAR, soft ? 0.016 : 0.012)

  // right hand: the melody, a touch louder and lingering
  if (melody) {
    let beat = 0
    for (const [m, beats] of melody) {
      if (m !== null) {
        const t = t0 + beat * BEAT + jitter(0.01)
        piano(ctx, bus, m, t, 0.82 + jitter(0.07), Math.max(1.8, beats * BEAT + 1.4))
      }
      beat += beats
    }
  }
}

function tick() {
  const audio = getAudio()
  if (!audio) return
  const { ctx } = audio
  // if we fell behind (tab was in the background), skip ahead instead of rushing
  if (nextBar < ctx.currentTime - 0.05) nextBar = ctx.currentTime + 0.1
  while (nextBar < ctx.currentTime + LOOKAHEAD) {
    scheduleBar(ctx, barIndex, nextBar)
    nextBar += BAR
    barIndex++
  }
}

export const music = {
  /** Begin the lullaby. Call from a tap; safe to call more than once. */
  start() {
    if (timer !== null) return
    const audio = getAudio()
    if (!audio) return
    const { ctx, master } = audio

    bus = ctx.createGain()
    tone = ctx.createBiquadFilter()
    tone.type = 'lowpass'
    tone.frequency.value = 5200
    const dry = ctx.createGain()
    dry.gain.value = 0.78
    const wet = ctx.createGain()
    wet.gain.value = 0.42
    const reverb = makeReverb(ctx)

    const out = ctx.createGain()
    out.gain.setValueAtTime(0.0001, ctx.currentTime)
    out.gain.exponentialRampToValueAtTime(0.9, ctx.currentTime + 5) // slow fade in

    bus.connect(tone)
    tone.connect(dry).connect(out)
    tone.connect(reverb).connect(wet).connect(out)
    out.connect(master)

    nextBar = ctx.currentTime + 0.25
    barIndex = 0
    tick()
    timer = window.setInterval(tick, TICK)

    // pause with the tab, pick up again when she comes back
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend().catch(() => {})
      else ctx.resume().catch(() => {})
    })
  },

  /** A softer, warmer colour for the final note. */
  tender() {
    const audio = getAudio()
    if (!audio || !tone) return
    tone.frequency.setTargetAtTime(2600, audio.ctx.currentTime, 2.5)
  },
}
