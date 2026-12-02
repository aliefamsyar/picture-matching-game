import type {
  BestRecord,
  DailyRecord,
  Difficulty,
  PlayerRecords,
  RaceRecord,
  ShinobiAvatarId,
} from '../types/game'

const STORAGE_KEY = 'memorymatch-anime-records-v1'
const PREFS_KEY = 'memorymatch-anime-prefs-v1'

const VALID_AVATARS = new Set<ShinobiAvatarId>([
  'naruto',
  'sasuke',
  'jiraiya',
  'kakashi',
  'itachi',
  'sakura',
])

export interface UserPreferences {
  isDark: boolean
  isMuted: boolean
  isBgmEnabled: boolean
  avatar: ShinobiAvatarId
}

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>
      const avatar =
        typeof parsed.avatar === 'string' && VALID_AVATARS.has(parsed.avatar as ShinobiAvatarId)
          ? (parsed.avatar as ShinobiAvatarId)
          : 'naruto'

      return {
        isDark: Boolean(parsed.isDark),
        isMuted: Boolean(parsed.isMuted),
        isBgmEnabled:
          typeof parsed.isBgmEnabled === 'boolean' ? parsed.isBgmEnabled : true,
        avatar,
      }
    }
  } catch {
    // Ignore storage errors.
  }

  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches

  return { isDark: Boolean(prefersDark), isMuted: false, isBgmEnabled: true, avatar: 'naruto' }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage errors.
  }
}

function createEmptyBest(): BestRecord {
  return {
    bestScore: 0,
    bestTimeSeconds: null,
    bestAccuracy: 0,
    gamesWon: 0,
  }
}

function createEmptyDaily(): DailyRecord {
  return {
    lastCompletedDate: null,
    todayScore: 0,
    todayTimeSeconds: null,
    todayAccuracy: 0,
    totalDailyClears: 0,
  }
}

export function createDefaultRecords(): PlayerRecords {
  return {
    solo: {
      easy: createEmptyBest(),
      medium: createEmptyBest(),
      hard: createEmptyBest(),
    },
    race: {
      raceWins: 0,
      raceGamesPlayed: 0,
      fastestRaceSeconds: null,
      bestRaceScore: 0,
    },
    daily: createEmptyDaily(),
    bestComboStreak: 0,
  }
}

function sanitizeBestRecord(raw: unknown): BestRecord {
  if (!raw || typeof raw !== 'object') return createEmptyBest()
  const rec = raw as Record<string, unknown>
  return {
    bestScore: typeof rec.bestScore === 'number' && rec.bestScore >= 0 ? Math.floor(rec.bestScore) : 0,
    bestTimeSeconds:
      typeof rec.bestTimeSeconds === 'number' && rec.bestTimeSeconds >= 0
        ? Math.floor(rec.bestTimeSeconds)
        : null,
    bestAccuracy:
      typeof rec.bestAccuracy === 'number' && rec.bestAccuracy >= 0 && rec.bestAccuracy <= 100
        ? Math.round(rec.bestAccuracy)
        : 0,
    gamesWon: typeof rec.gamesWon === 'number' && rec.gamesWon >= 0 ? Math.floor(rec.gamesWon) : 0,
  }
}

function sanitizeRaceRecord(raw: unknown): RaceRecord {
  if (!raw || typeof raw !== 'object') return createDefaultRecords().race
  const rec = raw as Record<string, unknown>
  return {
    raceWins: typeof rec.raceWins === 'number' && rec.raceWins >= 0 ? Math.floor(rec.raceWins) : 0,
    raceGamesPlayed:
      typeof rec.raceGamesPlayed === 'number' && rec.raceGamesPlayed >= 0
        ? Math.floor(rec.raceGamesPlayed)
        : 0,
    fastestRaceSeconds:
      typeof rec.fastestRaceSeconds === 'number' && rec.fastestRaceSeconds >= 0
        ? Math.floor(rec.fastestRaceSeconds)
        : null,
    bestRaceScore:
      typeof rec.bestRaceScore === 'number' && rec.bestRaceScore >= 0
        ? Math.floor(rec.bestRaceScore)
        : 0,
  }
}

function sanitizeDailyRecord(raw: unknown): DailyRecord {
  if (!raw || typeof raw !== 'object') return createEmptyDaily()
  const rec = raw as Record<string, unknown>
  return {
    lastCompletedDate:
      typeof rec.lastCompletedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rec.lastCompletedDate)
        ? rec.lastCompletedDate
        : null,
    todayScore:
      typeof rec.todayScore === 'number' && rec.todayScore >= 0 ? Math.floor(rec.todayScore) : 0,
    todayTimeSeconds:
      typeof rec.todayTimeSeconds === 'number' && rec.todayTimeSeconds >= 0
        ? Math.floor(rec.todayTimeSeconds)
        : null,
    todayAccuracy:
      typeof rec.todayAccuracy === 'number' && rec.todayAccuracy >= 0 && rec.todayAccuracy <= 100
        ? Math.round(rec.todayAccuracy)
        : 0,
    totalDailyClears:
      typeof rec.totalDailyClears === 'number' && rec.totalDailyClears >= 0
        ? Math.floor(rec.totalDailyClears)
        : 0,
  }
}

export function loadPlayerRecords(): PlayerRecords {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultRecords()
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const soloRaw = (parsed?.solo ?? {}) as Record<string, unknown>

    return {
      solo: {
        easy: sanitizeBestRecord(soloRaw.easy),
        medium: sanitizeBestRecord(soloRaw.medium),
        hard: sanitizeBestRecord(soloRaw.hard),
      },
      race: sanitizeRaceRecord(parsed?.race),
      daily: sanitizeDailyRecord(parsed?.daily),
      bestComboStreak:
        typeof parsed?.bestComboStreak === 'number' && parsed.bestComboStreak >= 0
          ? Math.floor(parsed.bestComboStreak)
          : 0,
    }
  } catch {
    return createDefaultRecords()
  }
}

function savePlayerRecords(records: PlayerRecords): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage errors.
  }
}

export function recordSoloWin(
  difficulty: Difficulty,
  result: { score: number; elapsedSeconds: number; accuracy: number },
): { records: PlayerRecords; isNewBestScore: boolean; isNewBestTime: boolean } {
  const current = loadPlayerRecords()
  const prev = current.solo[difficulty]

  const isNewBestScore = result.score > prev.bestScore
  const isNewBestTime =
    prev.bestTimeSeconds === null || result.elapsedSeconds < prev.bestTimeSeconds

  const updated: PlayerRecords = {
    ...current,
    solo: {
      ...current.solo,
      [difficulty]: {
        bestScore: Math.max(prev.bestScore, result.score),
        bestTimeSeconds: isNewBestTime ? result.elapsedSeconds : prev.bestTimeSeconds,
        bestAccuracy: Math.max(prev.bestAccuracy, result.accuracy),
        gamesWon: prev.gamesWon + 1,
      },
    },
  }

  savePlayerRecords(updated)
  return { records: updated, isNewBestScore, isNewBestTime }
}

export function recordDailyWin(
  dateKey: string,
  result: { score: number; elapsedSeconds: number; accuracy: number },
): { records: PlayerRecords; isFirstClearToday: boolean } {
  const current = loadPlayerRecords()
  const prev = current.daily
  const alreadyClearedToday = prev.lastCompletedDate === dateKey

  const bestTodayScore = alreadyClearedToday
    ? Math.max(prev.todayScore, result.score)
    : result.score
  const bestTodayTime =
    alreadyClearedToday && prev.todayTimeSeconds !== null
      ? Math.min(prev.todayTimeSeconds, result.elapsedSeconds)
      : result.elapsedSeconds
  const bestTodayAcc = alreadyClearedToday
    ? Math.max(prev.todayAccuracy, result.accuracy)
    : result.accuracy

  const updated: PlayerRecords = {
    ...current,
    daily: {
      lastCompletedDate: dateKey,
      todayScore: bestTodayScore,
      todayTimeSeconds: bestTodayTime,
      todayAccuracy: bestTodayAcc,
      totalDailyClears: prev.totalDailyClears + (alreadyClearedToday ? 0 : 1),
    },
  }

  savePlayerRecords(updated)
  return { records: updated, isFirstClearToday: !alreadyClearedToday }
}

export function recordRaceResult(
  didWin: boolean,
  result: { score: number; elapsedSeconds: number },
): { records: PlayerRecords; isNewFastestRace: boolean } {
  const current = loadPlayerRecords()
  const prev = current.race

  const isNewFastestRace =
    didWin &&
    (prev.fastestRaceSeconds === null || result.elapsedSeconds < prev.fastestRaceSeconds)

  const updated: PlayerRecords = {
    ...current,
    race: {
      raceWins: prev.raceWins + (didWin ? 1 : 0),
      raceGamesPlayed: prev.raceGamesPlayed + 1,
      fastestRaceSeconds: isNewFastestRace ? result.elapsedSeconds : prev.fastestRaceSeconds,
      bestRaceScore: Math.max(prev.bestRaceScore, result.score),
    },
  }

  savePlayerRecords(updated)
  return { records: updated, isNewFastestRace }
}

export function recordBestCombo(streak: number): PlayerRecords | null {
  if (!Number.isFinite(streak) || streak <= 0) return null
  const current = loadPlayerRecords()
  const nextStreak = Math.floor(streak)
  if (nextStreak <= current.bestComboStreak) return null

  const updated: PlayerRecords = {
    ...current,
    bestComboStreak: nextStreak,
  }
  savePlayerRecords(updated)
  return updated
}

export function resetPlayerRecords(): PlayerRecords {
  const fresh = createDefaultRecords()
  savePlayerRecords(fresh)
  return fresh
}
