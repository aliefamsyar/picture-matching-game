import { getCache } from '@vercel/functions'

export type ReflexLeaderboardCategory = 'easy' | 'medium' | 'hard' | 'multiplayer'
type ShinobiAvatarId = 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'

const VALID_CATEGORIES = new Set<ReflexLeaderboardCategory>([
  'easy',
  'medium',
  'hard',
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
const ENTRY_TTL_SECONDS = 2_592_000
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

interface StoredReflexEntry {
  _ts: number
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: ReflexLeaderboardCategory
  score: number
  avgReactionMs: number
  fastestReactionMs: number | null
  accuracy: number
  hits: number
  bestStreak: number
  createdAt: number
}

export interface ReflexLeaderboardEntryDTO extends Omit<StoredReflexEntry, '_ts'> {
  rank: number
}

const localMirror = new Map<string, { value: StoredReflexEntry; expiresAt: number }>()
let lastMono = 0
function monoNow(): number {
  const n = Date.now()
  lastMono = n > lastMono ? n : lastMono + 0.001
  return lastMono
}

function readMirror(key: string): StoredReflexEntry | null {
  const entry = localMirror.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    localMirror.delete(key)
    return null
  }
  return entry.value
}

async function cacheGet(key: string): Promise<StoredReflexEntry | null> {
  const local = readMirror(key)
  try {
    const cache = getCache({ namespace: 'shinobi-reflex-leaderboard-v1' })
    const remote = (await cache.get(key)) as StoredReflexEntry | undefined | null
    if (remote && typeof remote === 'object' && typeof remote._ts === 'number') {
      if (!local || remote._ts >= local._ts) {
        localMirror.set(key, { value: remote, expiresAt: Date.now() + ENTRY_TTL_SECONDS * 1000 })
        return remote
      }
      return local
    }
  } catch {
    // Fallback to mirror in Node tests
  }
  return local
}

async function cacheSet(key: string, value: StoredReflexEntry): Promise<void> {
  localMirror.set(key, { value, expiresAt: Date.now() + ENTRY_TTL_SECONDS * 1000 })
  try {
    const cache = getCache({ namespace: 'shinobi-reflex-leaderboard-v1' })
    await cache.set(key, value, { ttl: ENTRY_TTL_SECONDS })
  } catch {
    // Mirror already updated
  }
}

function compareEntries(
  a: Pick<StoredReflexEntry, 'score' | 'avgReactionMs' | 'accuracy' | 'createdAt'>,
  b: Pick<StoredReflexEntry, 'score' | 'avgReactionMs' | 'accuracy' | 'createdAt'>,
): number {
  if (b.score !== a.score) return b.score - a.score
  const aMs = a.avgReactionMs > 0 ? a.avgReactionMs : 9999
  const bMs = b.avgReactionMs > 0 ? b.avgReactionMs : 9999
  if (aMs !== bMs) return aMs - bMs
  if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy
  return a.createdAt - b.createdAt
}

const slotKey = (cat: ReflexLeaderboardCategory, idx: number) => `rfxlb:${cat}:s:${idx}`

async function loadSlots(cat: ReflexLeaderboardCategory): Promise<(StoredReflexEntry | null)[]> {
  return Promise.all(SLOT_INDICES.map((i) => cacheGet(slotKey(cat, i))))
}

function buildBoard(cat: ReflexLeaderboardCategory, slots: (StoredReflexEntry | null)[]) {
  const best = new Map<string, StoredReflexEntry>()
  for (const item of slots) {
    if (!item) continue
    const prev = best.get(item.clientId)
    if (!prev || compareEntries(item, prev) < 0) best.set(item.clientId, item)
  }
  const entries: ReflexLeaderboardEntryDTO[] = [...best.values()]
    .sort(compareEntries)
    .slice(0, MAX_SLOTS)
    .map((e, i) => ({
      id: e.id,
      clientId: e.clientId,
      playerName: e.playerName,
      avatar: e.avatar,
      category: e.category,
      score: e.score,
      avgReactionMs: e.avgReactionMs,
      fastestReactionMs: e.fastestReactionMs,
      accuracy: e.accuracy,
      hits: e.hits,
      bestStreak: e.bestStreak,
      createdAt: e.createdAt,
      rank: i + 1,
    }))
  return { category: cat, entries, updatedAt: Date.now() }
}

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE_HEADERS },
  })
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const rawCat = url.searchParams.get('category') ?? 'easy'
  if (!VALID_CATEGORIES.has(rawCat as ReflexLeaderboardCategory)) {
    return jsonRes({ error: 'Invalid category.' }, 400)
  }
  const cat = rawCat as ReflexLeaderboardCategory
  const slots = await loadSlots(cat)
  return jsonRes(buildBoard(cat, slots), 200)
}

export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonRes({ error: 'Invalid JSON.' }, 400)
  }

  const rawCat = body.category
  if (typeof rawCat !== 'string' || !VALID_CATEGORIES.has(rawCat as ReflexLeaderboardCategory)) {
    return jsonRes({ error: 'Invalid category.' }, 400)
  }
  const cat = rawCat as ReflexLeaderboardCategory

  const avatar =
    typeof body.avatar === 'string' && VALID_AVATARS.has(body.avatar as ShinobiAvatarId)
      ? (body.avatar as ShinobiAvatarId)
      : 'naruto'
  const fallbackName = avatar.charAt(0).toUpperCase() + avatar.slice(1)
  const playerName =
    typeof body.playerName === 'string'
      ? body.playerName.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) ||
        fallbackName
      : fallbackName
  const clientId =
    typeof body.clientId === 'string'
      ? body.clientId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36) || `anon_${Math.floor(monoNow())}`
      : `anon_${Math.floor(monoNow())}`

  const score = Number(body.score)
  const avgReactionMs = Number(body.avgReactionMs)
  const fastestReactionMs = body.fastestReactionMs === null || body.fastestReactionMs === undefined
    ? null
    : Number(body.fastestReactionMs)
  const accuracy = Number(body.accuracy)
  const hits = Number(body.hits)
  const bestStreak = Number(body.bestStreak ?? 0)

  if (!Number.isFinite(score) || score < 50 || score > 60_000) {
    return jsonRes({ error: 'Score out of bounds.' }, 400)
  }
  if (!Number.isFinite(avgReactionMs) || avgReactionMs < 80 || avgReactionMs > 5000) {
    return jsonRes({ error: 'Reaction ms out of bounds.' }, 400)
  }
  if (!Number.isFinite(accuracy) || accuracy < 1 || accuracy > 100) {
    return jsonRes({ error: 'Accuracy out of bounds.' }, 400)
  }
  if (!Number.isFinite(hits) || hits < 1 || hits > 200) {
    return jsonRes({ error: 'Hits out of bounds.' }, 400)
  }

  const now = monoNow()
  const candidate: StoredReflexEntry = {
    _ts: now,
    id: `${cat}-${clientId}-${Math.floor(now)}`,
    clientId,
    playerName,
    avatar,
    category: cat,
    score: Math.round(score),
    avgReactionMs: Math.round(avgReactionMs),
    fastestReactionMs:
      fastestReactionMs !== null && Number.isFinite(fastestReactionMs) && fastestReactionMs >= 80
        ? Math.round(fastestReactionMs)
        : null,
    accuracy: Math.round(accuracy),
    hits: Math.round(hits),
    bestStreak: Math.max(0, Math.min(200, Math.round(bestStreak))),
    createdAt: Math.floor(now),
  }

  const slots = await loadSlots(cat)
  const existingIdx = slots.findIndex((s) => s?.clientId === clientId)
  let accepted = false
  let targetSlot = -1

  if (existingIdx !== -1) {
    if (compareEntries(candidate, slots[existingIdx]!) < 0) {
      targetSlot = existingIdx
      accepted = true
    }
  } else {
    const openIdx = slots.findIndex((s) => s === null)
    if (openIdx !== -1) {
      targetSlot = openIdx
      accepted = true
    } else {
      let worstIdx = 0
      for (let i = 1; i < slots.length; i++) {
        if (compareEntries(slots[i]!, slots[worstIdx]!) > 0) worstIdx = i
      }
      if (compareEntries(candidate, slots[worstIdx]!) < 0) {
        targetSlot = worstIdx
        accepted = true
      }
    }
  }

  if (accepted && targetSlot !== -1) {
    slots[targetSlot] = candidate
    await cacheSet(slotKey(cat, targetSlot), candidate)
  }

  const board = buildBoard(cat, slots)
  const own = board.entries.find((e) => e.clientId === clientId) ?? null
  return jsonRes({ ok: true, accepted, rank: own?.rank ?? null, board }, 200)
}

export function __clearReflexLeaderboardMirrorForTests(): void {
  localMirror.clear()
}
