import type { ShinobiAvatarId } from '../../../types/game'
import { getMatchClientId, saveShinobiCallsign } from '../../../utils/matchLeaderboard'
import { computeProfileStats, upgradeCost, xpForNextLevel } from '../data/sagaData'
import type {
  SagaElement,
  SagaLeaderboardCategory,
  SagaLeaderboardEntry,
  SagaMission,
  SagaProfile,
  SagaSummonId,
} from '../types/saga'
import { isValidElement, isValidSummon } from './combatEngine'

const SAGA_PROFILE_KEY = 'shinobi-saga-profile-v1'
const SAGA_LOCAL_BOARD_KEY = 'shinobi-saga-leaderboard-local-v1'

export function createDefaultSagaProfile(): SagaProfile {
  return {
    level: 1,
    xp: 0,
    ryo: 120,
    primaryElement: 'fire',
    secondaryElement: 'lightning',
    equippedSummon: 'toad',
    weaponUpgrade: 0,
    vesselUpgrade: 0,
    bootsUpgrade: 0,
    missionsCleared: [],
    totalWins: 0,
    pvpWins: 0,
    bestBattleScore: 0,
    bestTowerFloor: 0,
  }
}

export function loadSagaProfile(): SagaProfile {
  try {
    const raw = window.localStorage.getItem(SAGA_PROFILE_KEY)
    if (!raw) return createDefaultSagaProfile()
    const p = JSON.parse(raw) as Record<string, unknown>
    return {
      level: typeof p.level === 'number' && p.level >= 1 ? Math.min(25, Math.floor(p.level)) : 1,
      xp: typeof p.xp === 'number' && p.xp >= 0 ? Math.floor(p.xp) : 0,
      ryo: typeof p.ryo === 'number' && p.ryo >= 0 ? Math.floor(p.ryo) : 120,
      primaryElement: isValidElement(p.primaryElement) ? p.primaryElement : 'fire',
      secondaryElement: isValidElement(p.secondaryElement) ? p.secondaryElement : 'lightning',
      equippedSummon: isValidSummon(p.equippedSummon) ? p.equippedSummon : 'toad',
      weaponUpgrade:
        typeof p.weaponUpgrade === 'number' && p.weaponUpgrade >= 0
          ? Math.min(10, Math.floor(p.weaponUpgrade))
          : 0,
      vesselUpgrade:
        typeof p.vesselUpgrade === 'number' && p.vesselUpgrade >= 0
          ? Math.min(10, Math.floor(p.vesselUpgrade))
          : 0,
      bootsUpgrade:
        typeof p.bootsUpgrade === 'number' && p.bootsUpgrade >= 0
          ? Math.min(10, Math.floor(p.bootsUpgrade))
          : 0,
      missionsCleared: Array.isArray(p.missionsCleared)
        ? p.missionsCleared.filter((x): x is string => typeof x === 'string')
        : [],
      totalWins: typeof p.totalWins === 'number' && p.totalWins >= 0 ? Math.floor(p.totalWins) : 0,
      pvpWins: typeof p.pvpWins === 'number' && p.pvpWins >= 0 ? Math.floor(p.pvpWins) : 0,
      bestBattleScore:
        typeof p.bestBattleScore === 'number' && p.bestBattleScore >= 0
          ? Math.floor(p.bestBattleScore)
          : 0,
      bestTowerFloor:
        typeof p.bestTowerFloor === 'number' && p.bestTowerFloor >= 0
          ? Math.floor(p.bestTowerFloor)
          : 0,
    }
  } catch {
    return createDefaultSagaProfile()
  }
}

export function saveSagaProfile(profile: SagaProfile): void {
  try {
    window.localStorage.setItem(SAGA_PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // Ignore storage quota errors.
  }
}

export function resetSagaProfile(): SagaProfile {
  const fresh = createDefaultSagaProfile()
  saveSagaProfile(fresh)
  return fresh
}

export function applyMissionVictory(
  current: SagaProfile,
  mission: SagaMission,
  battleScore: number,
): { profile: SagaProfile; leveledUp: boolean } {
  let level = current.level
  let xp = current.xp + mission.xpReward
  let leveledUp = false

  while (level < 25 && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level)
    level += 1
    leveledUp = true
  }

  const missionsCleared = current.missionsCleared.includes(mission.id)
    ? current.missionsCleared
    : [...current.missionsCleared, mission.id]

  const updated: SagaProfile = {
    ...current,
    level,
    xp,
    ryo: current.ryo + mission.ryoReward,
    missionsCleared,
    totalWins: current.totalWins + 1,
    bestBattleScore: Math.max(current.bestBattleScore, battleScore),
  }
  saveSagaProfile(updated)
  return { profile: updated, leveledUp }
}

export function applyPvpVictory(
  current: SagaProfile,
  battleScore: number,
): { profile: SagaProfile; leveledUp: boolean } {
  let level = current.level
  let xp = current.xp + 160
  let leveledUp = false
  while (level < 25 && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level)
    level += 1
    leveledUp = true
  }
  const updated: SagaProfile = {
    ...current,
    level,
    xp,
    ryo: current.ryo + 180,
    totalWins: current.totalWins + 1,
    pvpWins: current.pvpWins + 1,
    bestBattleScore: Math.max(current.bestBattleScore, battleScore),
  }
  saveSagaProfile(updated)
  return { profile: updated, leveledUp }
}

export function buyDojoUpgrade(
  current: SagaProfile,
  kind: 'weapon' | 'vessel' | 'boots',
): SagaProfile | null {
  const key =
    kind === 'weapon' ? 'weaponUpgrade' : kind === 'vessel' ? 'vesselUpgrade' : 'bootsUpgrade'
  const rank = current[key]
  if (rank >= 10) return null
  const cost = upgradeCost(rank)
  if (current.ryo < cost) return null
  const updated: SagaProfile = {
    ...current,
    ryo: current.ryo - cost,
    [key]: rank + 1,
  }
  saveSagaProfile(updated)
  return updated
}

export function setProfileElements(
  current: SagaProfile,
  primary: SagaElement,
  secondary: SagaElement,
): SagaProfile {
  const resolvedSec = secondary === primary ? (primary === 'fire' ? 'lightning' : 'fire') : secondary
  const updated: SagaProfile = {
    ...current,
    primaryElement: primary,
    secondaryElement: resolvedSec,
  }
  saveSagaProfile(updated)
  return updated
}

export function setEquippedSummon(
  current: SagaProfile,
  summon: SagaSummonId,
): SagaProfile {
  const updated: SagaProfile = {
    ...current,
    equippedSummon: summon,
  }
  saveSagaProfile(updated)
  return updated
}

export function applyTowerFloorVictory(
  current: SagaProfile,
  floorCleared: number,
  battleScore: number,
): { profile: SagaProfile; leveledUp: boolean; xpGain: number; ryoGain: number } {
  const xpGain = 55 + floorCleared * 28
  const ryoGain = 65 + floorCleared * 32
  let level = current.level
  let xp = current.xp + xpGain
  let leveledUp = false
  while (level < 25 && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level)
    level += 1
    leveledUp = true
  }
  const updated: SagaProfile = {
    ...current,
    level,
    xp,
    ryo: current.ryo + ryoGain,
    totalWins: current.totalWins + 1,
    bestBattleScore: Math.max(current.bestBattleScore, battleScore),
    bestTowerFloor: Math.max(current.bestTowerFloor ?? 0, floorCleared),
  }
  saveSagaProfile(updated)
  return { profile: updated, leveledUp, xpGain, ryoGain }
}

// ── Leaderboard Client Helpers ────────────────────────────────────────────────
function compareRows(
  a: Pick<SagaLeaderboardEntry, 'score' | 'level' | 'createdAt'>,
  b: Pick<SagaLeaderboardEntry, 'score' | 'level' | 'createdAt'>,
): number {
  if (b.score !== a.score) return b.score - a.score
  if (b.level !== a.level) return b.level - a.level
  return a.createdAt - b.createdAt
}

function mergeBoards(
  remote: SagaLeaderboardEntry[],
  local: SagaLeaderboardEntry[],
): SagaLeaderboardEntry[] {
  const best = new Map<string, SagaLeaderboardEntry>()
  for (const item of [...local, ...remote]) {
    if (!item || typeof item.score !== 'number') continue
    const prev = best.get(item.clientId)
    if (!prev || compareRows(item, prev) < 0) best.set(item.clientId, item)
  }
  return [...best.values()]
    .sort(compareRows)
    .slice(0, 20)
    .map((e, i) => ({ ...e, rank: i + 1 }))
}

function loadLocalBoards(): Record<string, SagaLeaderboardEntry[]> {
  try {
    const raw = window.localStorage.getItem(SAGA_LOCAL_BOARD_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, SagaLeaderboardEntry[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveLocalBoard(cat: SagaLeaderboardCategory, rows: SagaLeaderboardEntry[]): void {
  try {
    const all = loadLocalBoards()
    all[cat] = rows.slice(0, 20)
    window.localStorage.setItem(SAGA_LOCAL_BOARD_KEY, JSON.stringify(all))
  } catch {
    // Ignore storage errors.
  }
}

export async function fetchSagaLeaderboard(
  category: SagaLeaderboardCategory,
): Promise<{ entries: SagaLeaderboardEntry[]; source: 'global' | 'local' }> {
  const local = loadLocalBoards()[category] ?? []
  try {
    const res = await fetch(`/api/saga-leaderboard?category=${encodeURIComponent(category)}`, {
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { entries?: SagaLeaderboardEntry[] }
    const remote = Array.isArray(data.entries) ? data.entries : []
    return { entries: mergeBoards(remote, local), source: 'global' }
  } catch {
    return { entries: mergeBoards([], local), source: 'local' }
  }
}

export async function submitSagaLeaderboard(params: {
  category: SagaLeaderboardCategory
  playerName: string
  avatar: ShinobiAvatarId
  profile: SagaProfile
  scoreOverride?: number
}): Promise<{ ok: boolean; rank: number | null; entries: SagaLeaderboardEntry[] }> {
  const clientId = getMatchClientId()
  const cleanName = saveShinobiCallsign(params.playerName) || 'Shinobi'
  const stats = computeProfileStats(params.profile)

  const score =
    params.scoreOverride ??
    (params.category === 'pvp'
      ? Math.max(100, params.profile.pvpWins * 500 + stats.powerRating)
      : params.category === 'boss'
        ? Math.max(params.profile.bestBattleScore, stats.powerRating)
        : stats.powerRating + params.profile.missionsCleared.length * 350)

  const localEntry: SagaLeaderboardEntry = {
    id: `${params.category}-${clientId}-${Date.now()}`,
    clientId,
    playerName: cleanName,
    avatar: params.avatar,
    category: params.category,
    primaryElement: params.profile.primaryElement,
    level: params.profile.level,
    score: Math.round(score),
    bossesCleared: params.profile.missionsCleared.length,
    pvpWins: params.profile.pvpWins,
    createdAt: Date.now(),
    rank: 1,
  }

  const mergedLocal = mergeBoards([localEntry], loadLocalBoards()[params.category] ?? [])
  saveLocalBoard(params.category, mergedLocal)

  try {
    const res = await fetch('/api/saga-leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: params.category,
        clientId,
        playerName: cleanName,
        avatar: params.avatar,
        primaryElement: params.profile.primaryElement,
        level: params.profile.level,
        score: localEntry.score,
        bossesCleared: params.profile.missionsCleared.length,
        pvpWins: params.profile.pvpWins,
      }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as {
      rank?: number | null
      board?: { entries?: SagaLeaderboardEntry[] }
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
