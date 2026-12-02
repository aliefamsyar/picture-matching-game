import type {
  ReflexDifficulty,
  ReflexDifficultyConfig,
  ReflexTarget,
  ReflexTargetKind,
} from '../types/reflex.ts'

export const REFLEX_DIFFICULTY_CONFIGS: Record<ReflexDifficulty, ReflexDifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Genin',
    jp: '下忍',
    durationMs: 30_000,
    spawnIntervalMs: 760,
    maxActive: 2,
    bullseyeTtlMs: 1850,
    goldenTtlMs: 1450,
    decoyTtlMs: 1800,
    decoyChance: 0.18,
    goldenChance: 0.14,
    driftSpeed: 0,
  },
  medium: {
    id: 'medium',
    label: 'Chunin',
    jp: '中忍',
    durationMs: 30_000,
    spawnIntervalMs: 590,
    maxActive: 3,
    bullseyeTtlMs: 1420,
    goldenTtlMs: 1180,
    decoyTtlMs: 1450,
    decoyChance: 0.25,
    goldenChance: 0.16,
    driftSpeed: 4,
  },
  hard: {
    id: 'hard',
    label: 'Jonin',
    jp: '上忍',
    durationMs: 30_000,
    spawnIntervalMs: 460,
    maxActive: 4,
    bullseyeTtlMs: 1120,
    goldenTtlMs: 960,
    decoyTtlMs: 1200,
    decoyChance: 0.32,
    goldenChance: 0.18,
    driftSpeed: 9,
  },
}

/** Fast deterministic PRNG so multiplayer rooms share identical target spawns. */
export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function computeStreakMultiplier(streak: number): number {
  if (streak >= 15) return 4
  if (streak >= 10) return 3
  if (streak >= 5) return 2
  if (streak >= 2) return 1.5
  return 1
}

export function scoreTargetHit(
  kind: Exclude<ReflexTargetKind, 'decoy'>,
  reactionMs: number,
  nextStreak: number,
): { points: number; tag: string } {
  const clampedMs = Math.max(80, Math.round(reactionMs))
  const mult = computeStreakMultiplier(nextStreak)

  if (kind === 'golden') {
    const base = clampedMs <= 420 ? 320 : clampedMs <= 700 ? 260 : 210
    return {
      points: Math.round(base * mult),
      tag: clampedMs <= 420 ? 'RASENGAN!!' : 'CHAKRA +',
    }
  }

  const base = clampedMs <= 340 ? 150 : clampedMs <= 560 ? 115 : clampedMs <= 850 ? 90 : 70
  const tag = clampedMs <= 340 ? 'LIGHTNING!' : clampedMs <= 560 ? 'SHARP!' : 'HIT'
  return {
    points: Math.round(base * mult),
    tag,
  }
}

export function scoreDecoyPenalty(): number {
  return -120
}

export function calculateReflexAccuracy(hits: number, misses: number, decoyHits: number): number {
  const totalAttempts = hits + misses + decoyHits
  if (totalAttempts <= 0) return 100
  return Math.max(0, Math.min(100, Math.round((hits / totalAttempts) * 100)))
}

export function calculateAvgReactionMs(samples: number[]): number {
  if (samples.length === 0) return 0
  const sum = samples.reduce((acc, v) => acc + v, 0)
  return Math.round(sum / samples.length)
}

export function spawnReflexTarget(params: {
  rng: () => number
  config: ReflexDifficultyConfig
  now: number
  seq: number
  existing: ReflexTarget[]
  forceKind?: ReflexTargetKind
}): ReflexTarget {
  const { rng, config, now, seq, existing, forceKind } = params

  let kind: ReflexTargetKind
  if (forceKind) {
    kind = forceKind
  } else {
    const roll = rng()
    if (roll < config.decoyChance) {
      kind = 'decoy'
    } else if (roll < config.decoyChance + config.goldenChance) {
      kind = 'golden'
    } else {
      kind = 'bullseye'
    }
  }

  // Pick a non-overlapping spot inside 12%..88% horizontal and 16%..84% vertical
  let x = 14 + rng() * 72
  let y = 18 + rng() * 64
  for (let attempt = 0; attempt < 8; attempt++) {
    const cx = 14 + rng() * 72
    const cy = 18 + rng() * 64
    const tooClose = existing.some((t) => Math.hypot(t.x - cx, t.y - cy) < 18)
    x = cx
    y = cy
    if (!tooClose) break
  }

  const ttl =
    kind === 'golden'
      ? config.goldenTtlMs
      : kind === 'decoy'
        ? config.decoyTtlMs
        : config.bullseyeTtlMs

  const speed = kind === 'golden' ? config.driftSpeed * 1.35 : config.driftSpeed
  const angle = rng() * Math.PI * 2
  const vx = speed > 0 ? Math.cos(angle) * speed : 0
  const vy = speed > 0 ? Math.sin(angle) * speed : 0

  return {
    id: `t_${seq}_${Math.floor(now)}`,
    kind,
    x,
    y,
    vx,
    vy,
    spawnedAt: now,
    expiresAt: now + ttl,
    radiusPx: kind === 'golden' ? 30 : kind === 'decoy' ? 34 : 36,
  }
}

export function formatReactionMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms <= 0) return '—'
  return `${Math.round(ms)}ms`
}
