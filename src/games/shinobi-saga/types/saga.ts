import type { ShinobiAvatarId } from '../../../types/game.ts'

export type SagaElement = 'fire' | 'lightning' | 'wind' | 'water' | 'earth'

export type SagaSummonId = 'toad' | 'snake' | 'slug'

export type SagaMoveKind = 'attack' | 'charge' | 'heal' | 'jutsu' | 'summon'

export type SagaEffectType =
  | 'burn'
  | 'bleed'
  | 'stun'
  | 'shield'
  | 'dodge'
  | 'atkUp'
  | 'atkDown'

export type SagaLeaderboardCategory = 'power' | 'boss' | 'pvp'

export interface SagaStatus {
  type: SagaEffectType
  turns: number
  value: number
}

export interface SagaJutsu {
  id: string
  name: string
  jp: string
  element: SagaElement
  effectLabel: string
  cpCost: number
  cooldown: number
  powerMultiplier: number
  bonusCritPct?: number
  healPct?: number
  cleanse?: boolean
  applySelf?: { type: SagaEffectType; turns: number; value: number }
  applyEnemy?: { type: SagaEffectType; turns: number; value: number; chance: number }
  vfx: 'fire' | 'lightning' | 'wind' | 'water' | 'earth' | 'slash' | 'heal'
}

export interface SagaFighter {
  id: string
  name: string
  avatar: ShinobiAvatarId
  level: number
  primaryElement: SagaElement
  secondaryElement: SagaElement
  maxHp: number
  hp: number
  maxCp: number
  cp: number
  ougi: number
  atk: number
  agility: number
  skills: string[]
  cooldowns: Record<string, number>
  statuses: SagaStatus[]
  healScrolls: number
  summonId?: SagaSummonId
  summonUsed?: boolean
  weaponTier?: number
  isBoss?: boolean
  bossTag?: string
}

export interface SagaTurnEvent {
  id: string
  actorId: string
  targetId: string
  moveId: string
  moveName: string
  jpCallout: string
  element: SagaElement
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
    | 'ultimate'
  isUltimate: boolean
  damage: number
  healedHp: number
  restoredCp: number
  isCrit: boolean
  isDodged: boolean
  wasStunned: boolean
  statusApplied: SagaEffectType | null
  dotDamage: number
  createdAt: number
}

export interface SagaMission {
  id: string
  rank: 'D' | 'C' | 'B' | 'A' | 'S' | 'KAGE'
  title: string
  bossName: string
  bossAvatar: ShinobiAvatarId
  level: number
  primaryElement: SagaElement
  secondaryElement: SagaElement
  hpMultiplier: number
  atkMultiplier: number
  xpReward: number
  ryoReward: number
  arenaTheme: 'forest' | 'mist' | 'shrine' | 'storm'
}

export interface SagaProfile {
  level: number
  xp: number
  ryo: number
  primaryElement: SagaElement
  secondaryElement: SagaElement
  equippedSummon?: SagaSummonId
  weaponUpgrade: number
  vesselUpgrade: number
  bootsUpgrade: number
  missionsCleared: string[]
  totalWins: number
  pvpWins: number
  bestBattleScore: number
  bestTowerFloor?: number
}

export interface SagaPvpRoomSnapshot {
  code: string
  status: 'waiting' | 'battling' | 'finished'
  round: number
  turnNumber: number
  activePlayerId: string | null
  winnerId: string | null
  winnerName: string | null
  players: (SagaFighter & { isHost: boolean; online: boolean })[]
  lastEvent: SagaTurnEvent | null
  serverNow: number
}

export interface SagaLeaderboardEntry {
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: SagaLeaderboardCategory
  primaryElement: SagaElement
  level: number
  score: number
  bossesCleared: number
  pvpWins: number
  createdAt: number
  rank: number
}
