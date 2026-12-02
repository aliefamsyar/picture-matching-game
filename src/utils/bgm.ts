// Synthesized Konoha Shinobi Theme Song (100% Web Audio API, $0, zero external MP3)
// Heroic Japanese pentatonic scale (D4, E4, F4, A4, C5, D5, E5, F5, A5) with
// shinobue flute lead, shamisen plucks, taiko drum beat, and bass groove.

let bgmCtx: AudioContext | null = null
let stepTimer: number | null = null
let currentStep = 0
let isPlaying = false

const BPM = 132
const STEP_MS = Math.round((60_000 / BPM) / 2) // Eighth-note step (~227ms)

// 32-step heroic shinobi flute melody (0 = rest)
const FLUTE_MELODY: number[] = [
  587.33, 0, 659.25, 698.46, 880.0, 0, 698.46, 659.25,
  587.33, 0, 523.25, 587.33, 659.25, 0, 0, 0,
  698.46, 0, 880.0, 1046.5, 1174.66, 0, 1046.5, 880.0,
  698.46, 659.25, 587.33, 523.25, 587.33, 0, 440.0, 0,
]

// Driving shamisen plucked ostinato
const SHAMISEN_RIFF: number[] = [
  293.66, 440.0, 293.66, 523.25, 293.66, 440.0, 349.23, 329.63,
  261.63, 392.0, 261.63, 440.0, 329.63, 392.0, 440.0, 329.63,
  349.23, 523.25, 349.23, 587.33, 440.0, 587.33, 523.25, 440.0,
  293.66, 349.23, 392.0, 440.0, 293.66, 0, 220.0, 261.63,
]

// Deep taiko + bass root hits
const BASS_ROOTS: number[] = [
  146.83, 0, 0, 146.83, 0, 0, 146.83, 0,
  130.81, 0, 0, 130.81, 164.81, 0, 164.81, 0,
  174.61, 0, 0, 174.61, 220.0, 0, 220.0, 0,
  146.83, 0, 130.81, 0, 146.83, 0, 110.0, 0,
]

function ensureBgmContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null

  if (!bgmCtx) {
    bgmCtx = new Ctor()
  }
  if (bgmCtx.state === 'suspended') {
    void bgmCtx.resume()
  }
  return bgmCtx
}

function playFluteNote(ctx: AudioContext, freq: number, durationSec: number) {
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const vibrato = ctx.createOscillator()
  const vibGain = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(freq, now)

  vibrato.type = 'sine'
  vibrato.frequency.setValueAtTime(5.5, now)
  vibGain.gain.setValueAtTime(4.5, now)
  vibrato.connect(vibGain)
  vibGain.connect(osc.frequency)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(2200, now)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.04)
  gain.gain.setValueAtTime(0.048, now + durationSec * 0.7)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  vibrato.start(now)
  osc.stop(now + durationSec + 0.03)
  vibrato.stop(now + durationSec + 0.03)
}

function playShamisenPluck(ctx: AudioContext, freq: number) {
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(freq, now)

  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(freq * 2.4, now)
  filter.Q.setValueAtTime(2.0, now)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.042, now + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 0.18)
}

function playTaikoBeat(ctx: AudioContext, step: number, bassFreq: number) {
  const now = ctx.currentTime

  // Strong taiko drum on beats 0, 4, 6, 8, 12, 14
  const isStrong = step % 4 === 0
  const isAccent = step % 8 === 6

  if (isStrong || isAccent) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(isStrong ? 128 : 165, now)
    osc.frequency.exponentialRampToValueAtTime(isStrong ? 48 : 72, now + 0.18)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(isStrong ? 0.095 : 0.055, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.23)
  }

  // Subtle shamisen wooden snap on offbeats
  if (step % 4 === 2) {
    const clap = ctx.createOscillator()
    const gain = ctx.createGain()
    clap.type = 'triangle'
    clap.frequency.setValueAtTime(1450, now)
    clap.frequency.exponentialRampToValueAtTime(780, now + 0.03)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.024, now + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035)

    clap.connect(gain)
    gain.connect(ctx.destination)
    clap.start(now)
    clap.stop(now + 0.04)
  }

  if (bassFreq > 0) {
    const bass = ctx.createOscillator()
    const gain = ctx.createGain()
    bass.type = 'triangle'
    bass.frequency.setValueAtTime(bassFreq, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32)

    bass.connect(gain)
    gain.connect(ctx.destination)
    bass.start(now)
    bass.stop(now + 0.35)
  }
}

function tickStep() {
  if (!isPlaying) return
  const ctx = ensureBgmContext()
  if (!ctx || ctx.state !== 'running') return

  const idx = currentStep % FLUTE_MELODY.length
  const fluteFreq = FLUTE_MELODY[idx]
  const shamisenFreq = SHAMISEN_RIFF[idx]
  const bassFreq = BASS_ROOTS[idx]

  if (fluteFreq > 0) {
    const nextIsRest = FLUTE_MELODY[(idx + 1) % FLUTE_MELODY.length] === 0
    playFluteNote(ctx, fluteFreq, nextIsRest ? (STEP_MS * 1.9) / 1000 : (STEP_MS * 1.05) / 1000)
  }

  if (shamisenFreq > 0) {
    playShamisenPluck(ctx, shamisenFreq)
  }

  playTaikoBeat(ctx, idx, bassFreq)
  currentStep = (currentStep + 1) % FLUTE_MELODY.length
}

export function startThemeSong(): void {
  const ctx = ensureBgmContext()
  if (!ctx) return
  if (isPlaying) {
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    return
  }

  isPlaying = true
  tickStep()
  stepTimer = window.setInterval(tickStep, STEP_MS)
}

export function stopThemeSong(): void {
  isPlaying = false
  if (stepTimer !== null) {
    window.clearInterval(stepTimer)
    stepTimer = null
  }
}

export function isThemeSongPlaying(): boolean {
  return isPlaying
}
