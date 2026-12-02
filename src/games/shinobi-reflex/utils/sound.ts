let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx) audioCtx = new Ctor()
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function playKunaiHitSound(muted: boolean, streak: number): void {
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const baseFreq = Math.min(980, 480 + streak * 32)
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(baseFreq, now)
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, now + 0.075)
  gain.gain.setValueAtTime(0.14, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
  osc.connect(gain).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.095)
}

export function playGoldenHitSound(muted: boolean): void {
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  ;[660, 880, 1320].forEach((freq, idx) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + idx * 0.04)
    gain.gain.setValueAtTime(0.12, now + idx * 0.04)
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.14)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now + idx * 0.04)
    osc.stop(now + idx * 0.04 + 0.15)
  })
}

export function playDecoyBlastSound(muted: boolean): void {
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(160, now)
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.22)
  gain.gain.setValueAtTime(0.2, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
  osc.connect(gain).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.25)
}

export function playReflexSkillSound(muted: boolean): void {
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(280, now)
  osc.frequency.exponentialRampToValueAtTime(920, now + 0.18)
  gain.gain.setValueAtTime(0.14, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
  osc.connect(gain).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.21)
}
