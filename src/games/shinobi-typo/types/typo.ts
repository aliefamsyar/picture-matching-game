export type TypoDifficulty = 'easy' | 'medium' | 'hard'

export type TypoCategory =
  | 'general'
  | 'anime'
  | 'japanese-culture'
  | 'shinobi'
  | 'technology'
  | 'random'

export type ConcreteTypoCategory = Exclude<TypoCategory, 'random'>

export interface TypoPassage {
  id: string
  category: ConcreteTypoCategory
  difficulty: TypoDifficulty
  title: string
  text: string
}

export interface TypoDifficultyBest {
  bestWpm: number
  bestAccuracy: number
  fastestSeconds: number | null
  racesCompleted: number
}

export interface TypoRecords {
  bestWpm: number
  bestAccuracy: number
  racesCompleted: number
  multiplayerWins: number
  multiplayerRaces: number
  perDifficulty: Record<TypoDifficulty, TypoDifficultyBest>
}

export interface TypoRunResult {
  wpm: number
  accuracy: number
  elapsedSeconds: number
  charactersTyped: number
  totalErrors: number
  difficulty: TypoDifficulty
  category: ConcreteTypoCategory
  passageTitle: string
  wpmHistory?: number[]
  leaderboardCategory?: 'easy' | 'medium' | 'hard' | 'seals' | 'multiplayer'
  position?: number
  totalRacers?: number
}

export interface RaceTrackRacer {
  id: string
  name: string
  avatar: 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'
  progress: number // 0..100
  wpm: number
  accuracy: number
  finished: boolean
  rank?: number | null
  isSelf?: boolean
  isOnline?: boolean
  isBlinded?: boolean
  isTsukuyomi?: boolean
  isFrozen?: boolean
  isShielded?: boolean
}
