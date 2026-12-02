let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null

  if (!audioCtx) {
    audioCtx = new Ctor()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
  }
  return audioCtx
}

function playTone(
  frequency: number,
  durationSec: number,
  options: {
    type?: OscillatorType
    volume?: number
    delaySec?: number
    endFrequency?: number
  } = {},
) {
  const ctx = getAudioContext()
  if (!ctx) return

  const { type = 'sine', volume = 0.12, delaySec = 0, endFrequency } = options
  const startTime = ctx.currentTime + delaySec
  const endTime = startTime + durationSec

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(frequency, startTime)
  if (endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), endTime)
  }

  gain.gain.setValueAtTime(0.0001, startTime)
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, endTime)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(startTime)
  osc.stop(endTime + 0.02)
}

export function playFlipSound(muted: boolean) {
  if (muted) return
  playTone(460, 0.065, { type: 'triangle', volume: 0.09, endFrequency: 680 })
}

export function playMatchSound(muted: boolean, streak: number = 1) {
  if (muted) return
  const pitchShift = Math.pow(1.06, Math.min(streak - 1, 6))
  playTone(523.25 * pitchShift, 0.12, { type: 'triangle', volume: 0.12, delaySec: 0 })
  playTone(659.25 * pitchShift, 0.14, { type: 'triangle', volume: 0.13, delaySec: 0.07 })
  playTone(783.99 * pitchShift, 0.2, { type: 'sine', volume: 0.13, delaySec: 0.14 })
}

export function playMismatchSound(muted: boolean) {
  if (muted) return
  playTone(290, 0.11, { type: 'sawtooth', volume: 0.06, endFrequency: 195 })
}

export function playShuffleSound(muted: boolean) {
  if (muted) return
  const notes = [380, 460, 540, 620]
  notes.forEach((freq, idx) => {
    playTone(freq, 0.055, { type: 'triangle', volume: 0.07, delaySec: idx * 0.04 })
  })
}

export function playLevelUpSound(muted: boolean) {
  if (muted) return
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((freq, idx) => {
    playTone(freq, 0.16, { type: 'triangle', volume: 0.13, delaySec: idx * 0.08 })
  })
}

export function playVictorySound(muted: boolean) {
  if (muted) return
  const melody = [
    { f: 523.25, d: 0.12, t: 0 },
    { f: 659.25, d: 0.12, t: 0.1 },
    { f: 783.99, d: 0.12, t: 0.2 },
    { f: 1046.5, d: 0.32, t: 0.3 },
    { f: 783.99, d: 0.12, t: 0.48 },
    { f: 1046.5, d: 0.4, t: 0.6 },
  ]
  melody.forEach((n) => {
    playTone(n.f, n.d, { type: 'triangle', volume: 0.13, delaySec: n.t })
  })
}

export function playDefeatSound(muted: boolean) {
  if (muted) return
  const notes = [392, 349.23, 311.13, 261.63]
  notes.forEach((freq, idx) => {
    playTone(freq, 0.18, { type: 'sine', volume: 0.1, delaySec: idx * 0.11 })
  })
}
