import type { ShinobiAvatarId } from '../types/game'
import { getTodayDateKey } from './deck'

export type MatchLeaderboardCategory = 'easy' | 'medium' | 'hard' | 'daily' | 'race'

export interface MatchLeaderboardEntry {
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: MatchLeaderboardCategory
  dateKey: string | null
  score: number
  elapsedSeconds: number
  accuracy: number
  moves: number
  createdAt: number
  rank: number
}

export interface SubmitMatchScorePayload {
  category: MatchLeaderboardCategory
  dateKey?: string | null
  playerName: string
  avatar: ShinobiAvatarId
  score: number
  elapsedSeconds: number
  accuracy: number
  moves: number
}

export interface SubmitMatchScoreResult {
  ok: boolean
  rank: number | null
  source: 'global' | 'local'
  entries: MatchLeaderboardEntry[]
}

const CLIENT_ID_KEY = 'shinobimatch-client-id-v1'
const CALLSIGN_KEY = 'shinobimatch-callsign-v1'
const LOCAL_BOARD_KEY = 'shinobimatch-leaderboard-local-v1'

export function getMatchClientId(): string {
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_KEY)
    if (existing && existing.length >= 6) return existing
    const generated = `sh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
    window.localStorage.setItem(CLIENT_ID_KEY, generated)
    return generated
  } catch {
    return `sh_${Date.now().toString(36)}`
  }
}

export function loadShinobiCallsign(fallback: string): string {
  try {
    const saved = window.localStorage.getItem(CALLSIGN_KEY)?.trim()
    if (saved && saved.length > 0) return saved.slice(0, 16)
  } catch {
    // Ignore storage errors.
  }
  return fallback
}

export function saveShinobiCallsign(name: string): string {
  const clean = name.replace(/\s+/g, ' ').trim().slice(0, 16)
  try {
    if (clean) {
      window.localStorage.setItem(CALLSIGN_KEY, clean)
    }
  } catch {
    // Ignore storage errors.
  }
  return clean
}

function boardStorageKey(category: MatchLeaderboardCategory, dateKey: string | null): string {
  return category === 'daily' ? `daily:${dateKey ?? getTodayDateKey()}` : category
}

function compareEntries(
  a: Pick<MatchLeaderboardEntry, 'score' | 'elapsedSeconds' | 'accuracy' | 'createdAt'>,
  b: Pick<MatchLeaderboardEntry, 'score' | 'elapsedSeconds' | 'accuracy' | 'createdAt'>,
): number {
  if (b.score !== a.score) return b.score - a.score
  if (a.elapsedSeconds !== b.elapsedSeconds) return a.elapsedSeconds - b.elapsedSeconds
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy
  return a.createdAt - b.createdAt
}

function mergeAndRank(
  remote: MatchLeaderboardEntry[],
  local: MatchLeaderboardEntry[],
): MatchLeaderboardEntry[] {
  const bestByClient = new Map<string, MatchLeaderboardEntry>()
  for (const item of [...local, ...remote]) {
    if (!item || typeof item.score !== 'number') continue
    const existing = bestByClient.get(item.clientId)
    if (!existing || compareEntries(item, existing) < 0) {
      bestByClient.set(item.clientId, item)
    }
  }

  return [...bestByClient.values()]
    .sort(compareEntries)
    .slice(0, 20)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }))
}

function loadAllLocalBoards(): Record<string, MatchLeaderboardEntry[]> {
  try {
    const raw = window.localStorage.getItem(LOCAL_BOARD_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, MatchLeaderboardEntry[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function loadLocalBoard(
  category: MatchLeaderboardCategory,
  dateKey: string | null,
): MatchLeaderboardEntry[] {
  const all = loadAllLocalBoards()
  const key = boardStorageKey(category, dateKey)
  const list = all[key]
  return Array.isArray(list) ? list : []
}

function saveLocalBoard(
  category: MatchLeaderboardCategory,
  dateKey: string | null,
  entries: MatchLeaderboardEntry[],
): void {
  try {
    const all = loadAllLocalBoards()
    all[boardStorageKey(category, dateKey)] = entries.slice(0, 20)
    window.localStorage.setItem(LOCAL_BOARD_KEY, JSON.stringify(all))
  } catch {
    // Ignore storage quota errors.
  }
}

export async function fetchMatchLeaderboard(
  category: MatchLeaderboardCategory,
  dateKey?: string | null,
): Promise<{ entries: MatchLeaderboardEntry[]; source: 'global' | 'local' }> {
  const resolvedDate = category === 'daily' ? (dateKey ?? getTodayDateKey()) : null
  const localEntries = loadLocalBoard(category, resolvedDate)

  try {
    const params = new URLSearchParams({ category })
    if (resolvedDate) params.set('date', resolvedDate)
    const res = await fetch(`/api/match-leaderboard?${params.toString()}`, {
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { entries?: MatchLeaderboardEntry[] }
    const remoteEntries = Array.isArray(data.entries) ? data.entries : []
    const merged = mergeAndRank(remoteEntries, localEntries)
    return { entries: merged, source: 'global' }
  } catch {
    return { entries: mergeAndRank([], localEntries), source: 'local' }
  }
}

export async function submitMatchLeaderboardScore(
  payload: SubmitMatchScorePayload,
): Promise<SubmitMatchScoreResult> {
  const clientId = getMatchClientId()
  const cleanName = saveShinobiCallsign(payload.playerName) || 'Shinobi'
  const resolvedDate = payload.category === 'daily' ? (payload.dateKey ?? getTodayDateKey()) : null

  const localEntry: MatchLeaderboardEntry = {
    id: `${payload.category}-${clientId}-${Date.now()}`,
    clientId,
    playerName: cleanName,
    avatar: payload.avatar,
    category: payload.category,
    dateKey: resolvedDate,
    score: Math.round(payload.score),
    elapsedSeconds: Math.max(3, Math.round(payload.elapsedSeconds)),
    accuracy: Math.max(1, Math.min(100, Math.round(payload.accuracy))),
    moves: Math.max(1, Math.round(payload.moves)),
    createdAt: Date.now(),
    rank: 1,
  }

  const prevLocal = loadLocalBoard(payload.category, resolvedDate)
  const mergedLocal = mergeAndRank([localEntry], prevLocal)
  saveLocalBoard(payload.category, resolvedDate, mergedLocal)

  try {
    const res = await fetch('/api/match-leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: payload.category,
        dateKey: resolvedDate,
        clientId,
        playerName: cleanName,
        avatar: payload.avatar,
        score: localEntry.score,
        elapsedSeconds: localEntry.elapsedSeconds,
        accuracy: localEntry.accuracy,
        moves: localEntry.moves,
      }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as {
      ok?: boolean
      rank?: number | null
      board?: { entries?: MatchLeaderboardEntry[] }
    }
    const remoteEntries = Array.isArray(data.board?.entries) ? data.board.entries : []
    const merged = mergeAndRank(remoteEntries, mergedLocal)
    const own = merged.find((e) => e.clientId === clientId)
    return {
      ok: true,
      rank: own?.rank ?? data.rank ?? null,
      source: 'global',
      entries: merged,
    }
  } catch {
    const own = mergedLocal.find((e) => e.clientId === clientId)
    return {
      ok: true,
      rank: own?.rank ?? null,
      source: 'local',
      entries: mergedLocal,
    }
  }
}
