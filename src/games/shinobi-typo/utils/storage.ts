import type {
  TypoDifficulty,
  TypoDifficultyBest,
  TypoRecords,
} from '../types/typo.ts'

export const TYPO_STORAGE_KEY = 'shinobi-brain-typo-records-v1'

function createEmptyDifficultyBest(): TypoDifficultyBest {
  return {
    bestWpm: 0,
    bestAccuracy: 0,
    fastestSeconds: null,
    racesCompleted: 0,
  }
}

export function createDefaultTypoRecords(): TypoRecords {
  return {
    bestWpm: 0,
    bestAccuracy: 0,
    racesCompleted: 0,
    multiplayerWins: 0,
    multiplayerRaces: 0,
    perDifficulty: {
      easy: createEmptyDifficultyBest(),
      medium: createEmptyDifficultyBest(),
      hard: createEmptyDifficultyBest(),
    },
  }
}

function sanitizeDifficultyBest(raw: unknown): TypoDifficultyBest {
  if (!raw || typeof raw !== 'object') return createEmptyDifficultyBest()
  const r = raw as Record<string, unknown>
  return {
    bestWpm: typeof r.bestWpm === 'number' && r.bestWpm >= 0 ? Math.round(r.bestWpm) : 0,
    bestAccuracy:
      typeof r.bestAccuracy === 'number' && r.bestAccuracy >= 0 && r.bestAccuracy <= 100
        ? Math.round(r.bestAccuracy)
        : 0,
    fastestSeconds:
      typeof r.fastestSeconds === 'number' && r.fastestSeconds > 0
        ? Number(r.fastestSeconds.toFixed(1))
        : null,
    racesCompleted:
      typeof r.racesCompleted === 'number' && r.racesCompleted >= 0
        ? Math.floor(r.racesCompleted)
        : 0,
  }
}

export function loadTypoRecords(): TypoRecords {
  try {
    const raw = window.localStorage.getItem(TYPO_STORAGE_KEY)
    if (!raw) return createDefaultTypoRecords()
    const parsed = JSON.parse(raw) as Record<string, unknown>
    const perDiff = (parsed?.perDifficulty ?? {}) as Record<string, unknown>

    return {
      bestWpm:
        typeof parsed?.bestWpm === 'number' && parsed.bestWpm >= 0
          ? Math.round(parsed.bestWpm)
          : 0,
      bestAccuracy:
        typeof parsed?.bestAccuracy === 'number' &&
        parsed.bestAccuracy >= 0 &&
        parsed.bestAccuracy <= 100
          ? Math.round(parsed.bestAccuracy)
          : 0,
      racesCompleted:
        typeof parsed?.racesCompleted === 'number' && parsed.racesCompleted >= 0
          ? Math.floor(parsed.racesCompleted)
          : 0,
      multiplayerWins:
        typeof parsed?.multiplayerWins === 'number' && parsed.multiplayerWins >= 0
          ? Math.floor(parsed.multiplayerWins)
          : 0,
      multiplayerRaces:
        typeof parsed?.multiplayerRaces === 'number' && parsed.multiplayerRaces >= 0
          ? Math.floor(parsed.multiplayerRaces)
          : 0,
      perDifficulty: {
        easy: sanitizeDifficultyBest(perDiff.easy),
        medium: sanitizeDifficultyBest(perDiff.medium),
        hard: sanitizeDifficultyBest(perDiff.hard),
      },
    }
  } catch {
    return createDefaultTypoRecords()
  }
}

function saveTypoRecords(records: TypoRecords): void {
  try {
    window.localStorage.setItem(TYPO_STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage errors.
  }
}

export function recordTypoRun(
  difficulty: TypoDifficulty,
  result: { wpm: number; accuracy: number; elapsedSeconds: number; isMultiplayer?: boolean; didWin?: boolean },
): { records: TypoRecords; isNewOverallBest: boolean; isNewDifficultyBest: boolean } {
  const current = loadTypoRecords()
  const prevDiff = current.perDifficulty[difficulty]

  const cleanWpm = Math.max(0, Math.round(result.wpm))
  const cleanAcc = Math.max(0, Math.min(100, Math.round(result.accuracy)))
  const cleanSec = Math.max(0.1, Number(result.elapsedSeconds.toFixed(1)))

  const isNewOverallBest = cleanWpm > current.bestWpm
  const isNewDifficultyBest = cleanWpm > prevDiff.bestWpm
  const fastestSeconds =
    prevDiff.fastestSeconds === null
      ? cleanSec
      : Math.min(prevDiff.fastestSeconds, cleanSec)

  const updated: TypoRecords = {
    bestWpm: Math.max(current.bestWpm, cleanWpm),
    bestAccuracy: Math.max(current.bestAccuracy, cleanAcc),
    racesCompleted: current.racesCompleted + 1,
    multiplayerWins: current.multiplayerWins + (result.isMultiplayer && result.didWin ? 1 : 0),
    multiplayerRaces: current.multiplayerRaces + (result.isMultiplayer ? 1 : 0),
    perDifficulty: {
      ...current.perDifficulty,
      [difficulty]: {
        bestWpm: Math.max(prevDiff.bestWpm, cleanWpm),
        bestAccuracy: Math.max(prevDiff.bestAccuracy, cleanAcc),
        fastestSeconds,
        racesCompleted: prevDiff.racesCompleted + 1,
      },
    },
  }

  saveTypoRecords(updated)
  return { records: updated, isNewOverallBest, isNewDifficultyBest }
}

export function resetTypoRecords(): TypoRecords {
  const fresh = createDefaultTypoRecords()
  saveTypoRecords(fresh)
  return fresh
}
