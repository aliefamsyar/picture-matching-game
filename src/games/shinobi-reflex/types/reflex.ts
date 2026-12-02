import type { ShinobiAvatarId } from '../../../types/game'

export type ReflexDifficulty = 'easy' | 'medium' | 'hard'
export type ReflexTargetKind = 'bullseye' | 'golden' | 'decoy'
export type ReflexSkillType = 'smoke' | 'trap'
export type ReflexLeaderboardCategory = 'easy' | 'medium' | 'hard' | 'multiplayer'

export interface ReflexDifficultyConfig {
  id: ReflexDifficulty
  label: string
  jp: string
  durationMs: number
  spawnIntervalMs: number
  maxActive: number
  bullseyeTtlMs: number
  goldenTtlMs: number
  decoyTtlMs: number
  decoyChance: number
  goldenChance: number
  driftSpeed: number
}

export interface ReflexTarget {
  id: string
  kind: ReflexTargetKind
  /** Normalized arena coordinates 10..90 (%) so targets never clip edges */
  x: number
  y: number
  /** Optional drift velocity (% per second) in hard mode */
  vx: number
  vy: number
  spawnedAt: number
  expiresAt: number
  radiusPx: number
}

export interface ReflexHitPopup {
  id: number
  x: number
  y: number
  text: string
  accent: 'gold' | 'emerald' | 'red' | 'cyan'
}

export interface ReflexRoundSummary {
  score: number
  hits: number
  goldenHits: number
  misses: number
  decoyHits: number
  decoysDodged: number
  bestStreak: number
  avgReactionMs: number
  fastestReactionMs: number | null
  accuracy: number
}

export interface ReflexDifficultyRecord {
  bestScore: number
  fastestAvgMs: number | null
  bestAccuracy: number
  gamesPlayed: number
}

export interface ReflexRecords {
  bestScore: number
  fastestReactionMs: number | null
  bestAccuracy: number
  bestStreak: number
  roundsCompleted: number
  multiplayerWins: number
  byDifficulty: Record<ReflexDifficulty, ReflexDifficultyRecord>
}

export interface ReflexRoomPlayer {
  id: string
  name: string
  avatar: ShinobiAvatarId
  isHost: boolean
  online: boolean
  score: number
  hits: number
  misses: number
  decoyHits: number
  streak: number
  bestStreak: number
  avgReactionMs: number
  accuracy: number
  finished: boolean
  rank: number | null
  skillCharges: number
  skillCooldownUntil: number
  smokeUntil: number
  trapUntil: number
}

export interface ReflexRoomEvent {
  id: string
  fromId: string
  fromName: string
  fromAvatar: ShinobiAvatarId
  skill: ReflexSkillType
  createdAt: number
}

export interface ReflexRoomSnapshot {
  code: string
  status: 'waiting' | 'countdown' | 'playing' | 'finished'
  round: number
  maxPlayers: number
  difficulty: ReflexDifficulty
  durationMs: number
  roundSeed: number
  countdownEndsAt: number | null
  startedAt: number | null
  endsAt: number | null
  serverNow: number
  players: ReflexRoomPlayer[]
  lastEvent: ReflexRoomEvent | null
}

export interface ReflexLeaderboardEntry {
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: ReflexLeaderboardCategory
  score: number
  avgReactionMs: number
  fastestReactionMs: number | null
  accuracy: number
  hits: number
  bestStreak: number
  createdAt: number
  rank: number
}
