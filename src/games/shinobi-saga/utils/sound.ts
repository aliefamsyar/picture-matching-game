let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx) audioCtx = new Ctor()
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function playSagaVfxSound(
  muted: boolean,
  vfx:
    | 'slash'
    | 'fire'
    | 'lightning'
    | 'wind'
    | 'water'
    | 'earth'
    | 'charge'
    | 'heal'
    | 'stun'
    | 'ultimate',
): void {
  if (muted) return
  const ctx = getCtx()
  if (!ctx) return
  const now = ctx.currentTime

  if (vfx === 'ultimate') {
    // Dramatic Shippuden bass boom + ascending chakra chime
    const bass = ctx.createOscillator()
    const bGain = ctx.createGain()
    bass.type = 'sawtooth'
    bass.frequency.setValueAtTime(140, now)
    bass.frequency.exponentialRampToValueAtTime(38, now + 0.52)
    bGain.gain.setValueAtTime(0.24, now)
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55)
    bass.connect(bGain).connect(ctx.destination)
    bass.start(now)
    bass.stop(now + 0.56)

    ;[523, 784, 1046, 1568].forEach((f, idx) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, now + idx * 0.05)
      g.gain.setValueAtTime(0.11, now + idx * 0.05)
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.25)
      osc.connect(g).connect(ctx.destination)
      osc.start(now + idx * 0.05)
      osc.stop(now + idx * 0.05 + 0.26)
    })
    return
  }

  if (vfx === 'slash') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.12)
    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.15)
    return
  }

  if (vfx === 'fire' || vfx === 'earth') {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(vfx === 'fire' ? 220 : 120, now)
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.28)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.32)
    return
  }

  if (vfx === 'lightning') {
    ;[980, 1480, 740].forEach((f, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(f, now + idx * 0.035)
      osc.frequency.exponentialRampToValueAtTime(f * 0.45, now + idx * 0.035 + 0.08)
      gain.gain.setValueAtTime(0.09, now + idx * 0.035)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.09)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + idx * 0.035)
      osc.stop(now + idx * 0.035 + 0.1)
    })
    return
  }

  if (vfx === 'charge' || vfx === 'heal') {
    const notes = vfx === 'heal' ? [523, 659, 784] : [330, 440, 660]
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, now + i * 0.055)
      gain.gain.setValueAtTime(0.11, now + i * 0.055)
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + i * 0.055)
      osc.stop(now + i * 0.055 + 0.19)
    })
    return
  }

  // Wind / Water / Stun
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(vfx === 'stun' ? 240 : 420, now)
  osc.frequency.exponentialRampToValueAtTime(vfx === 'water' ? 210 : 760, now + 0.18)
  gain.gain.setValueAtTime(0.14, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
  osc.connect(gain).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.21)
}
