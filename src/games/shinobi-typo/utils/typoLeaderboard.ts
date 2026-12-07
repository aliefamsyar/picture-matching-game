import type { ShinobiAvatarId } from '../../../types/game'
import { getMatchClientId, saveShinobiCallsign } from '../../../utils/matchLeaderboard'

export type TypoLeaderboardCategory = 'easy' | 'medium' | 'hard' | 'seals' | 'multiplayer'

export interface TypoLeaderboardEntry {
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: TypoLeaderboardCategory
  wpm: number
  accuracy: number
  elapsedSeconds: number
  createdAt: number
  rank: number
}

const LOCAL_KEY = 'shinobi-typo-leaderboard-local-v1'

function compareRows(
  a: Pick<TypoLeaderboardEntry, 'wpm' | 'accuracy' | 'elapsedSeconds' | 'createdAt'>,
  b: Pick<TypoLeaderboardEntry, 'wpm' | 'accuracy' | 'elapsedSeconds' | 'createdAt'>,
): number {
  if (b.wpm !== a.wpm) return b.wpm - a.wpm
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy
  if (a.elapsedSeconds !== b.elapsedSeconds) return a.elapsedSeconds - b.elapsedSeconds
  return a.createdAt - b.createdAt
}

function mergeBoards(
  remote: TypoLeaderboardEntry[],
  local: TypoLeaderboardEntry[],
): TypoLeaderboardEntry[] {
  const best = new Map<string, TypoLeaderboardEntry>()
  for (const item of [...local, ...remote]) {
    if (!item || typeof item.wpm !== 'number') continue
    const prev = best.get(item.clientId)
    if (!prev || compareRows(item, prev) < 0) best.set(item.clientId, item)
  }
  return [...best.values()]
    .sort(compareRows)
    .slice(0, 20)
    .map((e, i) => ({ ...e, rank: i + 1 }))
}

function loadLocal(): Record<string, TypoLeaderboardEntry[]> {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, TypoLeaderboardEntry[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveLocal(cat: TypoLeaderboardCategory, rows: TypoLeaderboardEntry[]): void {
  try {
    const all = loadLocal()
    all[cat] = rows.slice(0, 20)
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(all))
  } catch {
    // Ignore quota errors
  }
}

export async function fetchTypoLeaderboard(
  category: TypoLeaderboardCategory,
): Promise<{ entries: TypoLeaderboardEntry[]; source: 'global' | 'local' }> {
  const local = loadLocal()[category] ?? []
  try {
    const res = await fetch(`/api/typo-leaderboard?category=${encodeURIComponent(category)}`, {
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { entries?: TypoLeaderboardEntry[] }
    const remote = Array.isArray(data.entries) ? data.entries : []
    return { entries: mergeBoards(remote, local), source: 'global' }
  } catch {
    return { entries: mergeBoards([], local), source: 'local' }
  }
}

export async function submitTypoLeaderboard(params: {
  category: TypoLeaderboardCategory
  playerName: string
  avatar: ShinobiAvatarId
  wpm: number
  accuracy: number
  elapsedSeconds: number
}): Promise<{ ok: boolean; rank: number | null; entries: TypoLeaderboardEntry[] }> {
  const clientId = getMatchClientId()
  const cleanName = saveShinobiCallsign(params.playerName) || 'Shinobi'

  const localEntry: TypoLeaderboardEntry = {
    id: `${params.category}-${clientId}-${Date.now()}`,
    clientId,
    playerName: cleanName,
    avatar: params.avatar,
    category: params.category,
    wpm: Math.max(3, Math.round(params.wpm)),
    accuracy: Math.max(40, Math.min(100, Math.round(params.accuracy))),
    elapsedSeconds: Math.max(1.5, Number(params.elapsedSeconds.toFixed(1))),
    createdAt: Date.now(),
    rank: 1,
  }

  const mergedLocal = mergeBoards([localEntry], loadLocal()[params.category] ?? [])
  saveLocal(params.category, mergedLocal)

  try {
    const res = await fetch('/api/typo-leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: params.category,
        clientId,
        playerName: cleanName,
        avatar: params.avatar,
        wpm: localEntry.wpm,
        accuracy: localEntry.accuracy,
        elapsedSeconds: localEntry.elapsedSeconds,
      }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as {
      rank?: number | null
      board?: { entries?: TypoLeaderboardEntry[] }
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
