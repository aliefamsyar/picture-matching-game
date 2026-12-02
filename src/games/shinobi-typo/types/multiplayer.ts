import type { ShinobiAvatarId } from '../../../types/game'
import type { ConcreteTypoCategory, TypoCategory, TypoDifficulty } from './typo'

export type TypoRoomStatus = 'lobby' | 'countdown' | 'racing' | 'finished'

export type TypoSkillId = 'blind' | 'tsukuyomi' | 'freeze' | 'clone'

export interface TypoRoomPlayer {
  id: string
  name: string
  avatar: ShinobiAvatarId
  isHost: boolean
  ready: boolean
  online: boolean
  progress: number
  wpm: number
  accuracy: number
  errors: number
  finished: boolean
  rank: number | null
  finishTimeSeconds: number | null
  blindedUntil: number | null
  blindedBy: string | null
  tsukuyomiUntil: number | null
  tsukuyomiBy: string | null
  frozenUntil: number | null
  frozenBy: string | null
  shieldUntil: number | null
  skillCharges: number
  skillCooldownUntil: number | null
}

export interface TypoRoomPassage {
  id: string
  title: string
  category: ConcreteTypoCategory
  difficulty: TypoDifficulty
  text: string
}

export interface TypoRoomSnapshot {
  code: string
  hostId: string
  status: TypoRoomStatus
  round: number
  difficulty: TypoDifficulty
  category: TypoCategory
  maxPlayers: number
  serverNow: number
  countdownStartAt: number | null
  raceStartAt: number | null
  passage: TypoRoomPassage | null
  winnerId: string | null
  winnerName: string | null
  players: TypoRoomPlayer[]
}
