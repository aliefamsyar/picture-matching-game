import type { SagaProfile } from '../games/shinobi-saga/types/saga.ts'
import type { TypoRecords } from '../games/shinobi-typo/types/typo.ts'
import type { PlayerRecords } from '../types/game.ts'

export interface ShinobiRankInfo {
  levelIndex: number
  title: string
  jp: string
}

export interface BingoBadge {
  id: string
  title: string
  jp: string
  requirement: string
  unlocked: boolean
  accent: 'orange' | 'amber' | 'cyan' | 'emerald' | 'red' | 'purple'
}

export function computeShinobiRank(
  matchRecords: PlayerRecords,
  typoRecords: TypoRecords,
  sagaProfile: SagaProfile,
): ShinobiRankInfo {
  const matchWins =
    matchRecords.solo.easy.gamesWon +
    matchRecords.solo.medium.gamesWon +
    matchRecords.solo.hard.gamesWon +
    matchRecords.daily.totalDailyClears +
    matchRecords.race.raceWins
  const totalSessions = matchWins + typoRecords.racesCompleted + sagaProfile.totalWins
  const highSkill =
    typoRecords.bestWpm >= 85 ||
    matchRecords.race.raceWins >= 5 ||
    matchRecords.bestComboStreak >= 8 ||
    sagaProfile.missionsCleared.length >= 5 ||
    (sagaProfile.bestTowerFloor ?? 0) >= 5

  if (totalSessions >= 15 && highSkill) return { levelIndex: 5, title: 'HOKAGE', jp: '火影' }
  if (
    totalSessions >= 10 ||
    typoRecords.bestWpm >= 70 ||
    sagaProfile.level >= 8 ||
    (sagaProfile.bestTowerFloor ?? 0) >= 4
  ) {
    return { levelIndex: 4, title: 'ANBU', jp: '暗部' }
  }
  if (totalSessions >= 6 || typoRecords.bestWpm >= 55 || sagaProfile.level >= 5) {
    return { levelIndex: 3, title: 'JONIN', jp: '上忍' }
  }
  if (totalSessions >= 3 || typoRecords.bestWpm >= 35 || sagaProfile.level >= 3) {
    return { levelIndex: 2, title: 'CHUNIN', jp: '中忍' }
  }
  if (totalSessions >= 1) return { levelIndex: 1, title: 'GENIN', jp: '下忍' }
  return { levelIndex: 0, title: 'ACADEMY', jp: '見習' }
}

export function computeBingoBadges(
  matchRecords: PlayerRecords,
  typoRecords: TypoRecords,
  sagaProfile: SagaProfile,
): BingoBadge[] {
  const matchWins =
    matchRecords.solo.easy.gamesWon +
    matchRecords.solo.medium.gamesWon +
    matchRecords.solo.hard.gamesWon +
    matchRecords.daily.totalDailyClears +
    matchRecords.race.raceWins

  const rank = computeShinobiRank(matchRecords, typoRecords, sagaProfile)

  return [
    {
      id: 'first_step',
      title: 'GENIN SEAL',
      jp: '初陣',
      requirement: 'Win 1 game',
      unlocked: matchWins + typoRecords.racesCompleted + sagaProfile.totalWins >= 1,
      accent: 'orange',
    },
    {
      id: 'sage_combo',
      title: 'SAGE MEMORY',
      jp: '仙眼',
      requirement: '5x Match streak',
      unlocked: matchRecords.bestComboStreak >= 5,
      accent: 'red',
    },
    {
      id: 'daily_ninja',
      title: 'DAILY ANBU',
      jp: '日課',
      requirement: 'Clear Daily Match',
      unlocked: matchRecords.daily.totalDailyClears >= 1,
      accent: 'amber',
    },
    {
      id: 'speed_demon',
      title: 'THUNDER HANDS',
      jp: '神速',
      requirement: 'Reach 60+ WPM',
      unlocked: typoRecords.bestWpm >= 60,
      accent: 'amber',
    },
    {
      id: 'flawless_scroll',
      title: 'PERFECT SCRIBE',
      jp: '無謬',
      requirement: '98%+ Typo ACC',
      unlocked: typoRecords.bestAccuracy >= 98,
      accent: 'emerald',
    },
    {
      id: 'boss_hunter',
      title: 'AKATSUKI SLAYER',
      jp: '討伐',
      requirement: 'Clear 3 Saga Bosses',
      unlocked: sagaProfile.missionsCleared.length >= 3,
      accent: 'cyan',
    },
    {
      id: 'tower_climber',
      title: 'TOWER ASCENDANT',
      jp: '無限塔',
      requirement: 'Reach Tower F3+',
      unlocked: (sagaProfile.bestTowerFloor ?? 0) >= 3,
      accent: 'purple',
    },
    {
      id: 'hokage_crown',
      title: 'HOKAGE LEGEND',
      jp: '火影冠',
      requirement: 'Earn HOKAGE rank',
      unlocked: rank.levelIndex >= 5,
      accent: 'red',
    },
  ]
}
