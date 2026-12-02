export type GameMode = 'solo' | 'multiplayer'

export type MultiplayerSubMode = 'online' | 'local-split' | 'ai-rival'

export type AiSpeed = 'casual' | 'pro' | 'master'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type MultiplayerLevel = 1 | 2 | 3 | 4

export type ScreenView = 'menu' | 'solo' | 'daily' | 'multiplayer-lobby' | 'multiplayer-race'

export type ShinobiAvatarId = 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'

export type JutsuType = 'sharingan' | 'smoke' | 'genjutsu'

export type TauntId = 'yoow' | 'dattebayo' | 'nani' | 'tooslow'

export type AnimeArtId =
  | 'sakura'
  | 'kitsune'
  | 'katana'
  | 'dragon'
  | 'shuriken'
  | 'ramen'
  | 'mecha'
  | 'wand'
  | 'slime'
  | 'torii'
  | 'bento'
  | 'onigiri'
  | 'kunai'
  | 'crystal'
  | 'moon'
  | 'phoenix'
  | 'scroll'
  | 'neko'

export interface DifficultyConfig {
  id: Difficulty
  label: string
  jpLabel: string
  rows: number
  cols: number
  pairs: number
  description: string
  badgeClass: string
}

export interface RaceLevelConfig {
  level: MultiplayerLevel
  label: string
  jpLabel: string
  rows: number
  cols: number
  pairs: number
}

export interface CardPicture {
  pairId: string
  label: string
  jpLabel: string
  artId: AnimeArtId
  gradientClass: string
  ringClass: string
}

export interface CardItem {
  id: string
  pairId: string
  label: string
  jpLabel: string
  artId: AnimeArtId
  gradientClass: string
  ringClass: string
  isFlipped: boolean
  isMatched: boolean
}

export interface GameStats {
  score: number
  moves: number
  elapsedSeconds: number
  matchedPairs: number
  totalPairs: number
  accuracy: number
}

export interface BestRecord {
  bestScore: number
  bestTimeSeconds: number | null
  bestAccuracy: number
  gamesWon: number
}

export interface RaceRecord {
  raceWins: number
  raceGamesPlayed: number
  fastestRaceSeconds: number | null
  bestRaceScore: number
}

export interface DailyRecord {
  lastCompletedDate: string | null
  todayScore: number
  todayTimeSeconds: number | null
  todayAccuracy: number
  totalDailyClears: number
}

export interface PlayerRecords {
  solo: Record<Difficulty, BestRecord>
  race: RaceRecord
  daily: DailyRecord
  bestComboStreak: number
}

export interface PlayerRaceState {
  id: string
  name: string
  avatar: ShinobiAvatarId
  currentLevel: MultiplayerLevel
  matchedPairs: number
  totalPairs: number
  score: number
  moves: number
  finishedAllLevels: boolean
}

export interface MultiplayerSetup {
  subMode: MultiplayerSubMode
  playerOneName: string
  playerTwoName: string
  playerOneAvatar: ShinobiAvatarId
  playerTwoAvatar: ShinobiAvatarId
  roomCode: string
  isHost: boolean
  aiSpeed: AiSpeed
}

export type OnlineConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'waiting'
  | 'connected'
  | 'racing'
  | 'error'
  | 'disconnected'

export interface OnlineRoomEvent {
  id: string
  fromId: string
  fromName: string
  fromAvatar: ShinobiAvatarId
  kind: 'jutsu' | 'taunt'
  value: string
  createdAt: number
}

export interface OnlineRoomPlayerState extends PlayerRaceState {
  isHost: boolean
  online: boolean
  rank: number | null
}

export interface OnlineRoomSnapshot {
  code: string
  status: 'waiting' | 'connected' | 'racing' | 'finished'
  round: number
  maxPlayers?: number
  winnerName: string | null
  host: PlayerRaceState
  guest: PlayerRaceState | null
  hostOnline: boolean
  guestOnline: boolean
  players?: OnlineRoomPlayerState[]
  lastEvent: OnlineRoomEvent | null
}
