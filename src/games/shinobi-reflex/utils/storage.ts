import type { ShinobiAvatarId } from '../../../types/game'
import { getMatchClientId, saveShinobiCallsign } from '../../../utils/matchLeaderboard'
import type {
  ReflexDifficulty,
  ReflexDifficultyRecord,
  ReflexLeaderboardCategory,
  ReflexLeaderboardEntry,
  ReflexRecords,
  ReflexRoundSummary,
} from '../types/reflex'

const REFLEX_RECORDS_KEY = 'shinobi-brain-reflex-records-v1'
const REFLEX_LOCAL_BOARD_KEY = 'shinobi-reflex-leaderboard-local-v1'

function createEmptyDifficultyRecord(): ReflexDifficultyRecord {
  return {
    bestScore: 0,
    fastestAvgMs: null,
    bestAccuracy: 0,
    gamesPlayed: 0,
  }
}

export function createDefaultReflexRecords(): ReflexRecords {
  return {
    bestScore: 0,
    fastestReactionMs: null,
    bestAccuracy: 0,
    bestStreak: 0,
    roundsCompleted: 0,
    multiplayerWins: 0,
    byDifficulty: {
      easy: createEmptyDifficultyRecord(),
      medium: createEmptyDifficultyRecord(),
      hard: createEmptyDifficultyRecord(),
    },
  }
}

function sanitizeDiffRec(raw: unknown): ReflexDifficultyRecord {
  if (!raw || typeof raw !== 'object') return createEmptyDifficultyRecord()
  const r = raw as Record<string, unknown>
  return {
    bestScore: typeof r.bestScore === 'number' && r.bestScore >= 0 ? Math.round(r.bestScore) : 0,
    fastestAvgMs:
      typeof r.fastestAvgMs === 'number' && r.fastestAvgMs > 0 ? Math.round(r.fastestAvgMs) : null,
    bestAccuracy:
      typeof r.bestAccuracy === 'number' && r.bestAccuracy >= 0 && r.bestAccuracy <= 100
        ? Math.round(r.bestAccuracy)
        : 0,
    gamesPlayed: typeof r.gamesPlayed === 'number' && r.gamesPlayed >= 0 ? Math.floor(r.gamesPlayed) : 0,
  }
}

export function loadReflexRecords(): ReflexRecords {
  try {
    const raw = window.localStorage.getItem(REFLEX_RECORDS_KEY)
    if (!raw) return createDefaultReflexRecords()
    const p = JSON.parse(raw) as Record<string, unknown>
    const byDiff = (p?.byDifficulty ?? {}) as Record<string, unknown>
    return {
      bestScore: typeof p?.bestScore === 'number' && p.bestScore >= 0 ? Math.round(p.bestScore) : 0,
      fastestReactionMs:
        typeof p?.fastestReactionMs === 'number' && p.fastestReactionMs > 0
          ? Math.round(p.fastestReactionMs)
          : null,
      bestAccuracy:
        typeof p?.bestAccuracy === 'number' && p.bestAccuracy >= 0 && p.bestAccuracy <= 100
          ? Math.round(p.bestAccuracy)
          : 0,
      bestStreak: typeof p?.bestStreak === 'number' && p.bestStreak >= 0 ? Math.floor(p.bestStreak) : 0,
      roundsCompleted:
        typeof p?.roundsCompleted === 'number' && p.roundsCompleted >= 0
          ? Math.floor(p.roundsCompleted)
          : 0,
      multiplayerWins:
        typeof p?.multiplayerWins === 'number' && p.multiplayerWins >= 0
          ? Math.floor(p.multiplayerWins)
          : 0,
      byDifficulty: {
        easy: sanitizeDiffRec(byDiff.easy),
        medium: sanitizeDiffRec(byDiff.medium),
        hard: sanitizeDiffRec(byDiff.hard),
      },
    }
  } catch {
    return createDefaultReflexRecords()
  }
}

export function saveReflexRecords(records: ReflexRecords): void {
  try {
    window.localStorage.setItem(REFLEX_RECORDS_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage quota errors.
  }
}

export function recordReflexRound(
  difficulty: ReflexDifficulty,
  summary: ReflexRoundSummary,
  options?: { wonMultiplayer?: boolean },
): { records: ReflexRecords; isNewBestScore: boolean } {
  const current = loadReflexRecords()
  const prevDiff = current.byDifficulty[difficulty]
  const isNewBestScore = summary.score > prevDiff.bestScore

  const nextFastest =
    summary.fastestReactionMs !== null &&
    (current.fastestReactionMs === null || summary.fastestReactionMs < current.fastestReactionMs)
      ? summary.fastestReactionMs
      : current.fastestReactionMs

  const nextDiffFastestAvg =
    summary.avgReactionMs > 0 &&
    (prevDiff.fastestAvgMs === null || summary.avgReactionMs < prevDiff.fastestAvgMs)
      ? summary.avgReactionMs
      : prevDiff.fastestAvgMs

  const updated: ReflexRecords = {
    bestScore: Math.max(current.bestScore, summary.score),
    fastestReactionMs: nextFastest,
    bestAccuracy: Math.max(current.bestAccuracy, summary.accuracy),
    bestStreak: Math.max(current.bestStreak, summary.bestStreak),
    roundsCompleted: current.roundsCompleted + 1,
    multiplayerWins: current.multiplayerWins + (options?.wonMultiplayer ? 1 : 0),
    byDifficulty: {
      ...current.byDifficulty,
      [difficulty]: {
        bestScore: Math.max(prevDiff.bestScore, summary.score),
        fastestAvgMs: nextDiffFastestAvg,
        bestAccuracy: Math.max(prevDiff.bestAccuracy, summary.accuracy),
        gamesPlayed: prevDiff.gamesPlayed + 1,
      },
    },
  }

  saveReflexRecords(updated)
  return { records: updated, isNewBestScore }
}

export function resetReflexRecords(): ReflexRecords {
  const fresh = createDefaultReflexRecords()
  saveReflexRecords(fresh)
  return fresh
}

// ── Leaderboard Client Helpers ────────────────────────────────────────────────
function compareBoard(
  a: Pick<ReflexLeaderboardEntry, 'score' | 'avgReactionMs' | 'accuracy' | 'createdAt'>,
  b: Pick<ReflexLeaderboardEntry, 'score' | 'avgReactionMs' | 'accuracy' | 'createdAt'>,
): number {
  if (b.score !== a.score) return b.score - a.score
  const aMs = a.avgReactionMs > 0 ? a.avgReactionMs : 9999
  const bMs = b.avgReactionMs > 0 ? b.avgReactionMs : 9999
  if (aMs !== bMs) return aMs - bMs
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy
  return a.createdAt - b.createdAt
}

function mergeBoards(
  remote: ReflexLeaderboardEntry[],
  local: ReflexLeaderboardEntry[],
): ReflexLeaderboardEntry[] {
  const bestByClient = new Map<string, ReflexLeaderboardEntry>()
  for (const item of [...local, ...remote]) {
    if (!item || typeof item.score !== 'number') continue
    const existing = bestByClient.get(item.clientId)
    if (!existing || compareBoard(item, existing) < 0) {
      bestByClient.set(item.clientId, item)
    }
  }
  return [...bestByClient.values()]
    .sort(compareBoard)
    .slice(0, 20)
    .map((row, i) => ({ ...row, rank: i + 1 }))
}

function loadLocalBoards(): Record<string, ReflexLeaderboardEntry[]> {
  try {
    const raw = window.localStorage.getItem(REFLEX_LOCAL_BOARD_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, ReflexLeaderboardEntry[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveLocalBoard(category: ReflexLeaderboardCategory, rows: ReflexLeaderboardEntry[]): void {
  try {
    const all = loadLocalBoards()
    all[category] = rows.slice(0, 20)
    window.localStorage.setItem(REFLEX_LOCAL_BOARD_KEY, JSON.stringify(all))
  } catch {
    // Ignore quota errors.
  }
}

export async function fetchReflexLeaderboard(
  category: ReflexLeaderboardCategory,
): Promise<{ entries: ReflexLeaderboardEntry[]; source: 'global' | 'local' }> {
  const local = loadLocalBoards()[category] ?? []
  try {
    const res = await fetch(`/api/reflex-leaderboard?category=${encodeURIComponent(category)}`, {
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { entries?: ReflexLeaderboardEntry[] }
    const remote = Array.isArray(data.entries) ? data.entries : []
    return { entries: mergeBoards(remote, local), source: 'global' }
  } catch {
    return { entries: mergeBoards([], local), source: 'local' }
  }
}

export async function submitReflexLeaderboardScore(payload: {
  category: ReflexLeaderboardCategory
  playerName: string
  avatar: ShinobiAvatarId
  score: number
  avgReactionMs: number
  fastestReactionMs: number | null
  accuracy: number
  hits: number
  bestStreak: number
}): Promise<{ ok: boolean; rank: number | null; entries: ReflexLeaderboardEntry[] }> {
  const clientId = getMatchClientId()
  const cleanName = saveShinobiCallsign(payload.playerName) || 'Shinobi'

  const localEntry: ReflexLeaderboardEntry = {
    id: `${payload.category}-${clientId}-${Date.now()}`,
    clientId,
    playerName: cleanName,
    avatar: payload.avatar,
    category: payload.category,
    score: Math.max(0, Math.round(payload.score)),
    avgReactionMs: Math.max(80, Math.round(payload.avgReactionMs || 450)),
    fastestReactionMs:
      payload.fastestReactionMs && payload.fastestReactionMs >= 80
        ? Math.round(payload.fastestReactionMs)
        : null,
    accuracy: Math.max(1, Math.min(100, Math.round(payload.accuracy))),
    hits: Math.max(1, Math.round(payload.hits)),
    bestStreak: Math.max(0, Math.round(payload.bestStreak)),
    createdAt: Date.now(),
    rank: 1,
  }

  const prevLocal = loadLocalBoards()[payload.category] ?? []
  const mergedLocal = mergeBoards([localEntry], prevLocal)
  saveLocalBoard(payload.category, mergedLocal)

  try {
    const res = await fetch('/api/reflex-leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: payload.category,
        clientId,
        playerName: cleanName,
        avatar: payload.avatar,
        score: localEntry.score,
        avgReactionMs: localEntry.avgReactionMs,
        fastestReactionMs: localEntry.fastestReactionMs,
        accuracy: localEntry.accuracy,
        hits: localEntry.hits,
        bestStreak: localEntry.bestStreak,
      }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as {
      rank?: number | null
      board?: { entries?: ReflexLeaderboardEntry[] }
    }
    const remote = Array.isArray(data.board?.entries) ? data.board.entries : []
    const merged = mergeBoards(remote, mergedLocal)
    const own = merged.find((e) => e.clientId === clientId)
    return { ok: true, rank: own?.rank ?? data.rank ?? null, entries: merged }
  } catch {
    const own = mergedLocal.find((e) => e.clientId === clientId)
    return { ok: true, rank: own?.rank ?? null, entries: mergedLocal }
  }
}
