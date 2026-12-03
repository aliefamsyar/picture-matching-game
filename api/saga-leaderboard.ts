import { getCache } from '@vercel/functions'

export type SagaLeaderboardCategory = 'power' | 'boss' | 'pvp'
type SagaElement = 'fire' | 'lightning' | 'wind' | 'water' | 'earth'
type ShinobiAvatarId = 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'

const VALID_CATEGORIES = new Set<SagaLeaderboardCategory>(['power', 'boss', 'pvp'])
const VALID_ELEMENTS = new Set<SagaElement>(['fire', 'lightning', 'wind', 'water', 'earth'])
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

interface StoredSagaEntry {
  _ts: number
  id: string
  clientId: string
  playerName: string
  avatar: ShinobiAvatarId
  category: SagaLeaderboardCategory
  primaryElement: SagaElement
  level: number
  score: number
  bossesCleared: number
  pvpWins: number
  createdAt: number
}

const localMirror = new Map<string, { value: StoredSagaEntry; expiresAt: number }>()
let lastMono = 0
function monoNow(): number {
  const n = Date.now()
  lastMono = n > lastMono ? n : lastMono + 0.001
  return lastMono
}

function readMirror(key: string): StoredSagaEntry | null {
  const entry = localMirror.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    localMirror.delete(key)
    return null
  }
  return entry.value
}

async function cacheGet(key: string): Promise<StoredSagaEntry | null> {
  const local = readMirror(key)
  try {
    const cache = getCache({ namespace: 'shinobi-saga-leaderboard-v1' })
    const remote = (await cache.get(key)) as StoredSagaEntry | undefined | null
    if (remote && typeof remote === 'object' && typeof remote._ts === 'number') {
      if (!local || remote._ts >= local._ts) {
        localMirror.set(key, { value: remote, expiresAt: Date.now() + ENTRY_TTL_SECONDS * 1000 })
        return remote
      }
      return local
    }
  } catch {
    // Fallback in Node tests
  }
  return local
}

async function cacheSet(key: string, value: StoredSagaEntry): Promise<void> {
  localMirror.set(key, { value, expiresAt: Date.now() + ENTRY_TTL_SECONDS * 1000 })
  try {
    const cache = getCache({ namespace: 'shinobi-saga-leaderboard-v1' })
    await cache.set(key, value, { ttl: ENTRY_TTL_SECONDS })
  } catch {
    // Mirror already updated
  }
}

function compareEntries(
  a: Pick<StoredSagaEntry, 'score' | 'level' | 'createdAt'>,
  b: Pick<StoredSagaEntry, 'score' | 'level' | 'createdAt'>,
): number {
  if (b.score !== a.score) return b.score - a.score
  if (b.level !== a.level) return b.level - a.level
  return a.createdAt - b.createdAt
}

const slotKey = (cat: SagaLeaderboardCategory, idx: number) => `sagalb:${cat}:s:${idx}`

async function loadSlots(cat: SagaLeaderboardCategory): Promise<(StoredSagaEntry | null)[]> {
  return Promise.all(SLOT_INDICES.map((i) => cacheGet(slotKey(cat, i))))
}

function buildBoard(cat: SagaLeaderboardCategory, slots: (StoredSagaEntry | null)[]) {
  const best = new Map<string, StoredSagaEntry>()
  for (const item of slots) {
    if (!item) continue
    const prev = best.get(item.clientId)
    if (!prev || compareEntries(item, prev) < 0) best.set(item.clientId, item)
  }
  const entries = [...best.values()]
    .sort(compareEntries)
    .slice(0, MAX_SLOTS)
    .map((e, i) => ({
      id: e.id,
      clientId: e.clientId,
      playerName: e.playerName,
      avatar: e.avatar,
      category: e.category,
      primaryElement: e.primaryElement,
      level: e.level,
      score: e.score,
      bossesCleared: e.bossesCleared,
      pvpWins: e.pvpWins,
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
  const rawCat = url.searchParams.get('category') ?? 'power'
  if (!VALID_CATEGORIES.has(rawCat as SagaLeaderboardCategory)) {
    return jsonRes({ error: 'Invalid category.' }, 400)
  }
  const cat = rawCat as SagaLeaderboardCategory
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
  if (typeof rawCat !== 'string' || !VALID_CATEGORIES.has(rawCat as SagaLeaderboardCategory)) {
    return jsonRes({ error: 'Invalid category.' }, 400)
  }
  const cat = rawCat as SagaLeaderboardCategory

  const avatar =
    typeof body.avatar === 'string' && VALID_AVATARS.has(body.avatar as ShinobiAvatarId)
      ? (body.avatar as ShinobiAvatarId)
      : 'naruto'
  const primaryElement =
    typeof body.primaryElement === 'string' && VALID_ELEMENTS.has(body.primaryElement as SagaElement)
      ? (body.primaryElement as SagaElement)
      : 'fire'
  const fallback = avatar.charAt(0).toUpperCase() + avatar.slice(1)
  const playerName =
    typeof body.playerName === 'string'
      ? body.playerName.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) ||
        fallback
      : fallback
  const clientId =
    typeof body.clientId === 'string'
      ? body.clientId.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36) || `anon_${Math.floor(monoNow())}`
      : `anon_${Math.floor(monoNow())}`

  const score = Number(body.score)
  const level = Number(body.level ?? 1)
  const bossesCleared = Number(body.bossesCleared ?? 0)
  const pvpWins = Number(body.pvpWins ?? 0)

  if (!Number.isFinite(score) || score < 100 || score > 99_999) {
    return jsonRes({ error: 'Score out of bounds.' }, 400)
  }
  if (!Number.isFinite(level) || level < 1 || level > 25) {
    return jsonRes({ error: 'Level out of bounds.' }, 400)
  }
  if (!Number.isFinite(bossesCleared) || bossesCleared < 0 || bossesCleared > 6) {
    return jsonRes({ error: 'Bosses count out of bounds.' }, 400)
  }
  if (!Number.isFinite(pvpWins) || pvpWins < 0 || pvpWins > 5000) {
    return jsonRes({ error: 'PvP wins out of bounds.' }, 400)
  }

  const now = monoNow()
  const candidate: StoredSagaEntry = {
    _ts: now,
    id: `${cat}-${clientId}-${Math.floor(now)}`,
    clientId,
    playerName,
    avatar,
    category: cat,
    primaryElement,
    level: Math.round(level),
    score: Math.round(score),
    bossesCleared: Math.round(bossesCleared),
    pvpWins: Math.round(pvpWins),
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

export function __clearSagaLeaderboardMirrorForTests(): void {
  localMirror.clear()
}
