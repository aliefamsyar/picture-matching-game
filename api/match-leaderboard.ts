import { getCache } from '@vercel/functions'

export type LeaderboardCategory = 'easy' | 'medium' | 'hard' | 'daily' | 'race'
type ShinobiAvatarId = 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'

const VALID_CATEGORIES = new Set<LeaderboardCategory>(['easy', 'medium', 'hard', 'daily', 'race'])
const VALID_AVATARS = new Set<ShinobiAvatarId>([
  'naruto',
  'sasuke',
  'jiraiya',
  'kakashi',
  'itachi',
  'sakura',
])

const MIN_MOVES_BY_CATEGORY: Record<LeaderboardCategory, number> = {
  easy: 8,
  medium: 12,
  hard: 18,
  daily: 12,
  race: 44,
}

const MAX_SCORE_BY_CATEGORY: Record<LeaderboardCategory, number> = {
  easy: 8000,
  medium: 12000,
  hard: 22000,
  daily: 12000,
  race: 45000,
}

const MAX_SLOTS = 20
const SLOT_INDICES = Array.from({ length: MAX_SLOTS }, (_, i) => i)
const ENTRY_TTL_SECONDS = 2_592_000 // 30 days
const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

interface StoredLeaderboardEntry {
  _ts: number
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: LeaderboardCategory
  dateKey: string | null
  score: number
  elapsedSeconds: number
  accuracy: number
  moves: number
  createdAt: number
}

export interface LeaderboardEntryDTO {
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: LeaderboardCategory
  dateKey: string | null
  score: number
  elapsedSeconds: number
  accuracy: number
  moves: number
  createdAt: number
  rank: number
}

export interface LeaderboardResponseDTO {
  category: LeaderboardCategory
  dateKey: string | null
  entries: LeaderboardEntryDTO[]
  updatedAt: number
}

const localMirror = new Map<string, { value: StoredLeaderboardEntry; expiresAt: number }>()

let lastMonotonicMs = 0
function monotonicNow(): number {
  const n = Date.now()
  lastMonotonicMs = n > lastMonotonicMs ? n : lastMonotonicMs + 0.001
  return lastMonotonicMs
}

function getUtcDateKey(): string {
  const now = new Date()
  const y = now.getUTCFullYear()
  const m = String(now.getUTCMonth() + 1).padStart(2, '0')
  const d = String(now.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function sanitizeName(raw: unknown, fallbackAvatar: ShinobiAvatarId): string {
  const fallback = fallbackAvatar.charAt(0).toUpperCase() + fallbackAvatar.slice(1)
  if (typeof raw !== 'string') return fallback
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16)
  return cleaned.length > 0 ? cleaned : fallback
}

function sanitizeClientId(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36)
}

function sanitizeAvatar(raw: unknown): ShinobiAvatarId {
  if (typeof raw === 'string' && VALID_AVATARS.has(raw as ShinobiAvatarId)) {
    return raw as ShinobiAvatarId
  }
  return 'naruto'
}

function sanitizeCategory(raw: unknown): LeaderboardCategory | null {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw as LeaderboardCategory)) {
    return raw as LeaderboardCategory
  }
  return null
}

function sanitizeDateKey(raw: unknown): string {
  if (typeof raw === 'string' && DATE_KEY_REGEX.test(raw.trim())) {
    return raw.trim()
  }
  return getUtcDateKey()
}

function boardPrefix(category: LeaderboardCategory, dateKey: string | null): string {
  return category === 'daily' ? `lb:daily:${dateKey ?? getUtcDateKey()}` : `lb:${category}`
}

function slotKey(prefix: string, idx: number): string {
  return `${prefix}:s:${idx}`
}

function readMirror(key: string): StoredLeaderboardEntry | null {
  const entry = localMirror.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    localMirror.delete(key)
    return null
  }
  return entry.value
}

async function cacheGet(key: string): Promise<StoredLeaderboardEntry | null> {
  const local = readMirror(key)
  try {
    const cache = getCache({ namespace: 'shinobimatch-leaderboard-v1' })
    const remote = (await cache.get(key)) as StoredLeaderboardEntry | undefined | null
    if (remote && typeof remote === 'object' && typeof remote._ts === 'number') {
      if (!local || remote._ts >= local._ts) {
        localMirror.set(key, { value: remote, expiresAt: Date.now() + ENTRY_TTL_SECONDS * 1000 })
        return remote
      }
      return local
    }
  } catch {
    // Fallback to local mirror in Node tests or offline dev.
  }
  return local
}

async function cacheSet(key: string, value: StoredLeaderboardEntry): Promise<void> {
  localMirror.set(key, { value, expiresAt: Date.now() + ENTRY_TTL_SECONDS * 1000 })
  try {
    const cache = getCache({ namespace: 'shinobimatch-leaderboard-v1' })
    await cache.set(key, value, { ttl: ENTRY_TTL_SECONDS })
  } catch {
    // Mirror already updated.
  }
}

export function compareLeaderboardEntries(
  a: Pick<StoredLeaderboardEntry, 'score' | 'elapsedSeconds' | 'accuracy' | 'createdAt'>,
  b: Pick<StoredLeaderboardEntry, 'score' | 'elapsedSeconds' | 'accuracy' | 'createdAt'>,
): number {
  if (b.score !== a.score) return b.score - a.score
  if (a.elapsedSeconds !== b.elapsedSeconds) return a.elapsedSeconds - b.elapsedSeconds
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy
  return a.createdAt - b.createdAt
}

async function loadSlots(prefix: string): Promise<(StoredLeaderboardEntry | null)[]> {
  return Promise.all(SLOT_INDICES.map((i) => cacheGet(slotKey(prefix, i))))
}

function buildRankedDTO(
  category: LeaderboardCategory,
  dateKey: string | null,
  slots: (StoredLeaderboardEntry | null)[],
): LeaderboardResponseDTO {
  // Deduplicate by clientId (keep best run if concurrent writes ever occurred)
  const bestByClient = new Map<string, StoredLeaderboardEntry>()
  for (const entry of slots) {
    if (!entry) continue
    const existing = bestByClient.get(entry.clientId)
    if (!existing || compareLeaderboardEntries(entry, existing) < 0) {
      bestByClient.set(entry.clientId, entry)
    }
  }

  const sorted = [...bestByClient.values()].sort(compareLeaderboardEntries).slice(0, MAX_SLOTS)

  const entries: LeaderboardEntryDTO[] = sorted.map((item, idx) => ({
    id: item.id,
    clientId: item.clientId,
    playerName: item.playerName,
    avatar: item.avatar,
    category: item.category,
    dateKey: item.dateKey,
    score: item.score,
    elapsedSeconds: item.elapsedSeconds,
    accuracy: item.accuracy,
    moves: item.moves,
    createdAt: item.createdAt,
    rank: idx + 1,
  }))

  return {
    category,
    dateKey,
    entries,
    updatedAt: Date.now(),
  }
}

function jsonResponse(body: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...NO_STORE_HEADERS,
    },
  })
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const category = sanitizeCategory(url.searchParams.get('category') ?? 'easy')
  if (!category) {
    return jsonResponse({ error: 'Invalid leaderboard category.' }, 400)
  }

  const dateKey = category === 'daily' ? sanitizeDateKey(url.searchParams.get('date')) : null
  const prefix = boardPrefix(category, dateKey)
  const slots = await loadSlots(prefix)
  return jsonResponse(buildRankedDTO(category, dateKey, slots), 200)
}

export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400)
  }

  const category = sanitizeCategory(body.category)
  if (!category) {
    return jsonResponse({ error: 'Invalid leaderboard category.' }, 400)
  }

  const avatar = sanitizeAvatar(body.avatar)
  const playerName = sanitizeName(body.playerName, avatar)
  const clientId = sanitizeClientId(body.clientId) || `anon_${Math.floor(monotonicNow())}`
  const dateKey = category === 'daily' ? sanitizeDateKey(body.dateKey) : null

  const rawScore = Number(body.score)
  const rawElapsed = Number(body.elapsedSeconds)
  const rawAccuracy = Number(body.accuracy)
  const rawMoves = Number(body.moves)

  if (!Number.isFinite(rawScore) || rawScore < 100 || rawScore > MAX_SCORE_BY_CATEGORY[category]) {
    return jsonResponse({ error: 'Score out of valid bounds.' }, 400)
  }
  if (!Number.isFinite(rawElapsed) || rawElapsed < 3 || rawElapsed > 3600) {
    return jsonResponse({ error: 'Elapsed time out of valid bounds.' }, 400)
  }
  if (!Number.isFinite(rawAccuracy) || rawAccuracy < 1 || rawAccuracy > 100) {
    return jsonResponse({ error: 'Accuracy out of valid bounds.' }, 400)
  }
  if (!Number.isFinite(rawMoves) || rawMoves < MIN_MOVES_BY_CATEGORY[category] || rawMoves > 2000) {
    return jsonResponse({ error: 'Moves out of valid bounds.' }, 400)
  }

  const now = monotonicNow()
  const candidate: StoredLeaderboardEntry = {
    _ts: now,
    id: `${category}-${clientId}-${Math.floor(now)}`,
    clientId,
    playerName,
    avatar,
    category,
    dateKey,
    score: Math.round(rawScore),
    elapsedSeconds: Math.round(rawElapsed),
    accuracy: Math.round(rawAccuracy),
    moves: Math.round(rawMoves),
    createdAt: Math.floor(now),
  }

  const prefix = boardPrefix(category, dateKey)
  const slots = await loadSlots(prefix)

  // 1. Check if this player already has a slot on this board
  const existingIdx = slots.findIndex((s) => s?.clientId === clientId)
  let updated = false
  let targetSlot = -1

  if (existingIdx !== -1) {
    const existing = slots[existingIdx]!
    if (compareLeaderboardEntries(candidate, existing) < 0) {
      targetSlot = existingIdx
      updated = true
    } else if (existing.playerName !== playerName || existing.avatar !== avatar) {
      // Update player callsign/avatar without lowering their high score
      const refreshed: StoredLeaderboardEntry = {
        ...existing,
        _ts: now,
        playerName,
        avatar,
      }
      slots[existingIdx] = refreshed
      await cacheSet(slotKey(prefix, existingIdx), refreshed)
    }
  } else {
    // 2. Pick first open slot
    const openIdx = slots.findIndex((s) => s === null)
    if (openIdx !== -1) {
      targetSlot = openIdx
      updated = true
    } else {
      // 3. Board full (20 slots): replace lowest-ranked entry if candidate beats it
      let worstIdx = 0
      for (let i = 1; i < slots.length; i++) {
        if (compareLeaderboardEntries(slots[i]!, slots[worstIdx]!) > 0) {
          worstIdx = i
        }
      }
      if (compareLeaderboardEntries(candidate, slots[worstIdx]!) < 0) {
        targetSlot = worstIdx
        updated = true
      }
    }
  }

  if (updated && targetSlot !== -1) {
    slots[targetSlot] = candidate
    await cacheSet(slotKey(prefix, targetSlot), candidate)
  }

  const board = buildRankedDTO(category, dateKey, slots)
  const playerRow = board.entries.find((e) => e.clientId === clientId) ?? null

  return jsonResponse(
    {
      ok: true,
      accepted: updated,
      rank: playerRow?.rank ?? null,
      entry: playerRow,
      board,
    },
    200,
  )
}

export function __clearMatchLeaderboardMirrorForTests(): void {
  localMirror.clear()
}
