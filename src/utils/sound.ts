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

/**
 * Crisp Japanese kabuki wooden clapper ("hyoshigi") crack sound!
 */
function playKabukiClap(delaySec: number, pitchHz: number = 1480) {
  const ctx = getAudioContext()
  if (!ctx) return

  const startTime = ctx.currentTime + delaySec

  // Sharp wooden click body
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(pitchHz, startTime)
  osc.frequency.exponentialRampToValueAtTime(pitchHz * 0.55, startTime + 0.045)

  gain.gain.setValueAtTime(0.0001, startTime)
  gain.gain.exponentialRampToValueAtTime(0.2, startTime + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.06)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(startTime)
  osc.stop(startTime + 0.065)

  // Resonant woody overtone
  playTone(pitchHz * 1.65, 0.035, { type: 'square', volume: 0.05, delaySec })
}

/**
 * Deep taiko drum thump for dramatic shinobi impact.
 */
function playTaikoHit(delaySec: number = 0) {
  playTone(135, 0.28, {
    type: 'sine',
    volume: 0.22,
    delaySec,
    endFrequency: 52,
  })
}

/**
 * Synthesized backup vocal yell contour ("YYOOWWWW!") if SpeechSynthesis is unavailable.
 */
function playSynthYoooww(delaySec: number = 0.22) {
  const ctx = getAudioContext()
  if (!ctx) return

  const startTime = ctx.currentTime + delaySec
  const duration = 0.68

  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  // Dramatic rising-then-sustained kabuki shout pitch curve
  osc.frequency.setValueAtTime(145, startTime)
  osc.frequency.exponentialRampToValueAtTime(245, startTime + 0.16)
  osc.frequency.linearRampToValueAtTime(220, startTime + 0.48)
  osc.frequency.exponentialRampToValueAtTime(155, startTime + duration)

  // Formant bandpass moving from "Y-" into wide "OOOWWW!"
  filter.type = 'bandpass'
  filter.Q.setValueAtTime(3.2, startTime)
  filter.frequency.setValueAtTime(1250, startTime)
  filter.frequency.exponentialRampToValueAtTime(620, startTime + 0.18)
  filter.frequency.linearRampToValueAtTime(520, startTime + duration)

  gain.gain.setValueAtTime(0.0001, startTime)
  gain.gain.exponentialRampToValueAtTime(0.16, startTime + 0.05)
  gain.gain.setValueAtTime(0.15, startTime + 0.45)
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  osc.start(startTime)
  osc.stop(startTime + duration + 0.03)
}

/**
 * Jiraiya Toad Sage kabuki entrance:
 * Hyoshigi clappers ("CLACK-CLACK!") + Taiko drum + energetic "YYOOWWWW!!" shout!
 */
export function playJiraiyaYoowSound(muted: boolean) {
  if (muted) return

  // Iconic kabuki hyoshigi wooden clappers + shamisen pluck + taiko boom
  playKabukiClap(0, 1520)
  playKabukiClap(0.11, 1680)
  playTaikoHit(0.2)
  playTone(293.66, 0.16, { type: 'sawtooth', volume: 0.06, delaySec: 0.2, endFrequency: 280 })
  playTone(440, 0.22, { type: 'triangle', volume: 0.08, delaySec: 0.24 })

  // Speak dramatic "YYOOWWWW!!" via built-in browser SpeechSynthesis ($0 free)
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const synth = window.speechSynthesis
      synth.cancel()

      const utterance = new SpeechSynthesisUtterance('Yoooowwww!')
      utterance.pitch = 0.72
      utterance.rate = 0.85
      utterance.volume = 1

      const voices = synth.getVoices()
      const preferredVoice =
        voices.find((v) => /ja[-_]?JP/i.test(v.lang)) ??
        voices.find((v) => /david|mark|daniel|male|google us english/i.test(v.name)) ??
        voices[0]

      if (preferredVoice) {
        utterance.voice = preferredVoice
      }

      window.setTimeout(() => {
        synth.speak(utterance)
      }, 150)
      return
    } catch {
      // Fall back to synthesized vocal yell below.
    }
  }

  playSynthYoooww(0.2)
}

export function playFlipSound(muted: boolean) {
  if (muted) return
  playTone(440, 0.06, { type: 'triangle', volume: 0.09, endFrequency: 660 })
}

export function playMatchSound(muted: boolean, streak: number = 1) {
  if (muted) return
  const pitchShift = Math.pow(1.06, Math.min(streak - 1, 6))
  // Punchy comic BOOM thump + Japanese pentatonic shinobi chime!
  playTaikoHit(0)
  playTone(523.25 * pitchShift, 0.12, { type: 'triangle', volume: 0.12, delaySec: 0.02 })
  playTone(587.33 * pitchShift, 0.12, { type: 'triangle', volume: 0.12, delaySec: 0.08 })
  playTone(783.99 * pitchShift, 0.2, { type: 'sine', volume: 0.14, delaySec: 0.14 })
}

export function playCountdownTickSound(muted: boolean) {
  if (muted) return
  playKabukiClap(0, 1320)
}

export function playDuelGoSound(muted: boolean) {
  if (muted) return
  playKabukiClap(0, 1650)
  playTaikoHit(0.06)
  playTone(659.25, 0.14, { type: 'triangle', volume: 0.13, delaySec: 0.06 })
  playTone(987.77, 0.22, { type: 'triangle', volume: 0.14, delaySec: 0.14 })
}

export function playMismatchSound(muted: boolean) {
  if (muted) return
  playTone(280, 0.11, { type: 'sawtooth', volume: 0.06, endFrequency: 185 })
}

export function playShuffleSound(muted: boolean) {
  if (muted) return
  playKabukiClap(0, 1420)
  playKabukiClap(0.08, 1580)
  playTone(520, 0.07, { type: 'triangle', volume: 0.07, delaySec: 0.14, endFrequency: 720 })
}

export function playLevelUpSound(muted: boolean) {
  if (muted) return
  playJiraiyaYoowSound(muted)
}

export function playVictorySound(muted: boolean) {
  if (muted) return
  playJiraiyaYoowSound(muted)
  const melody = [
    { f: 523.25, d: 0.12, t: 0.5 },
    { f: 659.25, d: 0.12, t: 0.6 },
    { f: 783.99, d: 0.14, t: 0.7 },
    { f: 1046.5, d: 0.36, t: 0.82 },
  ]
  melody.forEach((n) => {
    playTone(n.f, n.d, { type: 'triangle', volume: 0.13, delaySec: n.t })
  })
}

export function playDefeatSound(muted: boolean) {
  if (muted) return
  playTaikoHit(0)
  const notes = [392, 349.23, 311.13, 261.63]
  notes.forEach((freq, idx) => {
    playTone(freq, 0.18, { type: 'sine', volume: 0.1, delaySec: idx * 0.11 })
  })
}

export function playSharinganSound(muted: boolean) {
  if (muted) return
  playTone(880, 0.14, { type: 'sine', volume: 0.11, endFrequency: 1320 })
  playTone(1320, 0.22, { type: 'triangle', volume: 0.1, delaySec: 0.1, endFrequency: 660 })
}

export function playSmokeBombSound(muted: boolean) {
  if (muted) return
  playTaikoHit(0)
  playTone(220, 0.34, { type: 'sawtooth', volume: 0.09, delaySec: 0.04, endFrequency: 75 })
}

export function playGenjutsuSound(muted: boolean) {
  if (muted) return
  ;[587, 466, 622, 392, 523].forEach((freq, idx) => {
    playTone(freq, 0.09, { type: 'triangle', volume: 0.09, delaySec: idx * 0.055 })
  })
}

export function playTauntPopSound(muted: boolean) {
  if (muted) return
  playKabukiClap(0, 1620)
  playTone(620, 0.09, { type: 'triangle', volume: 0.09, delaySec: 0.04, endFrequency: 880 })
}
