import { getCache } from '@vercel/functions'

export type TypoLeaderboardCategory = 'easy' | 'medium' | 'hard' | 'seals' | 'multiplayer'
type ShinobiAvatarId = 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'

const VALID_CATEGORIES = new Set<TypoLeaderboardCategory>([
  'easy',
  'medium',
  'hard',
  'seals',
  'multiplayer',
])
const VALID_AVATARS = new Set<ShinobiAvatarId>([
  'naruto',
  'sasuke',
  'jiraiya',
  'kakashi',
  'itachi',
  'sakura',
])

const MAX_SLOTS = 20
const SLOT_INDICES = Array.from({ length: MAX_SLOTS }, (_, i) => i)
const ENTRY_TTL_SECONDS = 2_592_000 // 30 days
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

interface StoredTypoEntry {
  _ts: number
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: TypoLeaderboardCategory
  wpm: number
  accuracy: number
  elapsedSeconds: number
  createdAt: number
}

export interface TypoLeaderboardEntryDTO {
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

const localMirror = new Map<string, { value: StoredTypoEntry; expiresAt: number }>()

let lastMonotonicMs = 0
function monotonicNow(): number {
  const n = Date.now()
  lastMonotonicMs = n > lastMonotonicMs ? n : lastMonotonicMs + 0.001
  return lastMonotonicMs
}

function sanitizeCategory(raw: unknown): TypoLeaderboardCategory | null {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw as TypoLeaderboardCategory)) {
    return raw as TypoLeaderboardCategory
  }
  return null
}

function sanitizeAvatar(raw: unknown): ShinobiAvatarId {
  if (typeof raw === 'string' && VALID_AVATARS.has(raw as ShinobiAvatarId)) {
    return raw as ShinobiAvatarId
  }
  return 'naruto'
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

function slotKey(category: TypoLeaderboardCategory, idx: number): string {
  return `typolb:${category}:s:${idx}`
}

export function compareTypoEntries(
  a: Pick<StoredTypoEntry, 'wpm' | 'accuracy' | 'elapsedSeconds' | 'createdAt'>,
  b: Pick<StoredTypoEntry, 'wpm' | 'accuracy' | 'elapsedSeconds' | 'createdAt'>,
): number {
  if (b.wpm !== a.wpm) return b.wpm - a.wpm
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy
  if (a.elapsedSeconds !== b.elapsedSeconds) return a.elapsedSeconds - b.elapsedSeconds
  return a.createdAt - b.createdAt
}

async function cacheGet(key: string): Promise<StoredTypoEntry | null> {
  const local = localMirror.get(key)
  const validLocal = local && Date.now() <= local.expiresAt ? local.value : null
  try {
    const cache = getCache({ namespace: 'shinobi-typo-leaderboard-v1' })
    const remote = (await cache.get(key)) as StoredTypoEntry | undefined | null
    if (remote && typeof remote === 'object' && typeof remote._ts === 'number') {
      if (!validLocal || remote._ts >= validLocal._ts) {
        localMirror.set(key, { value: remote, expiresAt: Date.now() + ENTRY_TTL_SECONDS * 1000 })
        return remote
      }
      return validLocal
    }
  } catch {
    // Fallback in dev/test
  }
  return validLocal
}

async function cacheSet(key: string, value: StoredTypoEntry): Promise<void> {
  localMirror.set(key, { value, expiresAt: Date.now() + ENTRY_TTL_SECONDS * 1000 })
  try {
    const cache = getCache({ namespace: 'shinobi-typo-leaderboard-v1' })
    await cache.set(key, value, { ttl: ENTRY_TTL_SECONDS })
  } catch {
    // Mirror already set
  }
}

async function loadSlots(category: TypoLeaderboardCategory): Promise<(StoredTypoEntry | null)[]> {
  return Promise.all(SLOT_INDICES.map((i) => cacheGet(slotKey(category, i))))
}

function buildRanked(category: TypoLeaderboardCategory, slots: (StoredTypoEntry | null)[]) {
  const bestByClient = new Map<string, StoredTypoEntry>()
  for (const item of slots) {
    if (!item) continue
    const prev = bestByClient.get(item.clientId)
    if (!prev || compareTypoEntries(item, prev) < 0) {
      bestByClient.set(item.clientId, item)
    }
  }
  const entries: TypoLeaderboardEntryDTO[] = [...bestByClient.values()]
    .sort(compareTypoEntries)
    .slice(0, MAX_SLOTS)
    .map((e, idx) => ({
      id: e.id,
      clientId: e.clientId,
      playerName: e.playerName,
      avatar: e.avatar,
      category: e.category,
      wpm: e.wpm,
      accuracy: e.accuracy,
      elapsedSeconds: e.elapsedSeconds,
      createdAt: e.createdAt,
      rank: idx + 1,
    }))
  return { category, entries, updatedAt: Date.now() }
}

function jsonResponse(body: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE_HEADERS },
  })
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const category = sanitizeCategory(url.searchParams.get('category') ?? 'easy')
  if (!category) return jsonResponse({ error: 'Invalid category.' }, 400)
  const slots = await loadSlots(category)
  return jsonResponse(buildRanked(category, slots), 200)
}

export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonResponse({ error: 'Invalid JSON.' }, 400)
  }

  const category = sanitizeCategory(body.category)
  if (!category) return jsonResponse({ error: 'Invalid category.' }, 400)

  const avatar = sanitizeAvatar(body.avatar)
  const playerName = sanitizeName(body.playerName, avatar)
  const clientId = sanitizeClientId(body.clientId) || `anon_${Math.floor(monotonicNow())}`
  const wpm = Number(body.wpm)
  const accuracy = Number(body.accuracy)
  const elapsedSeconds = Number(body.elapsedSeconds)

  if (!Number.isFinite(wpm) || wpm < 3 || wpm > 320) {
    return jsonResponse({ error: 'WPM out of valid bounds.' }, 400)
  }
  if (!Number.isFinite(accuracy) || accuracy < 40 || accuracy > 100) {
    return jsonResponse({ error: 'Accuracy out of valid bounds.' }, 400)
  }
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 1.5 || elapsedSeconds > 1200) {
    return jsonResponse({ error: 'Time out of valid bounds.' }, 400)
  }

  const now = monotonicNow()
  const candidate: StoredTypoEntry = {
    _ts: now,
    id: `${category}-${clientId}-${Math.floor(now)}`,
    clientId,
    playerName,
    avatar,
    category,
    wpm: Math.round(wpm),
    accuracy: Math.round(accuracy),
    elapsedSeconds: Number(elapsedSeconds.toFixed(1)),
    createdAt: Math.floor(now),
  }

  const slots = await loadSlots(category)
  const existingIdx = slots.findIndex((s) => s?.clientId === clientId)
  let updated = false
  let targetSlot = -1

  if (existingIdx !== -1) {
    const existing = slots[existingIdx]!
    if (compareTypoEntries(candidate, existing) < 0) {
      targetSlot = existingIdx
      updated = true
    } else if (existing.playerName !== playerName || existing.avatar !== avatar) {
      const refreshed: StoredTypoEntry = { ...existing, _ts: now, playerName, avatar }
      slots[existingIdx] = refreshed
      await cacheSet(slotKey(category, existingIdx), refreshed)
    }
  } else {
    const openIdx = slots.findIndex((s) => s === null)
    if (openIdx !== -1) {
      targetSlot = openIdx
      updated = true
    } else {
      let worstIdx = 0
      for (let i = 1; i < slots.length; i++) {
        if (compareTypoEntries(slots[i]!, slots[worstIdx]!) > 0) worstIdx = i
      }
      if (compareTypoEntries(candidate, slots[worstIdx]!) < 0) {
        targetSlot = worstIdx
        updated = true
      }
    }
  }

  if (updated && targetSlot !== -1) {
    slots[targetSlot] = candidate
    await cacheSet(slotKey(category, targetSlot), candidate)
  }

  const board = buildRanked(category, slots)
  const entry = board.entries.find((e) => e.clientId === clientId) ?? null
  return jsonResponse({ ok: true, accepted: updated, rank: entry?.rank ?? null, entry, board }, 200)
}

export function __clearTypoLeaderboardMirrorForTests(): void {
  localMirror.clear()
}
