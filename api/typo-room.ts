import { getCache } from '@vercel/functions'

type ShinobiAvatarId = 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'
type TypoDifficulty = 'easy' | 'medium' | 'hard'
type TypoCategory =
  | 'general'
  | 'anime'
  | 'japanese-culture'
  | 'shinobi'
  | 'technology'
  | 'random'
type ConcreteCategory = Exclude<TypoCategory, 'random'>
type RoomStatus = 'lobby' | 'countdown' | 'racing' | 'finished'

interface ServerPassage {
  id: string
  category: ConcreteCategory
  difficulty: TypoDifficulty
  title: string
  text: string
}

interface VersionedRecord {
  _ts: number
}

interface RoomMeta extends VersionedRecord {
  code: string
  status: 'lobby' | 'active'
  round: number
  difficulty: TypoDifficulty
  category: TypoCategory
  passageId: string | null
  passageTitle: string | null
  passageCategory: ConcreteCategory | null
  passageText: string | null
  countdownStartAt: number | null
  raceStartAt: number | null
  createdAt: number
}

interface PlayerSlot extends VersionedRecord {
  active: boolean
  id: string
  name: string
  avatar: ShinobiAvatarId
  ready: boolean
  joinedAt: number
}

interface PlayerProgress extends VersionedRecord {
  progress: number
  correctChars: number
  wpm: number
  accuracy: number
  errors: number
  finished: boolean
  finishTimeSeconds: number | null
  finishedAt: number | null
}

interface HeartbeatRecord extends VersionedRecord {
  at: number
}

export interface TypoRoomPlayerSnapshot {
  id: string
  name: string
  avatar: ShinobiAvatarId
  isHost: boolean
  ready: boolean
  online: boolean
  progress: number
  wpm: number
  accuracy: number
  errors: number
  finished: boolean
  rank: number | null
  finishTimeSeconds: number | null
}

export interface TypoRoomSnapshot {
  code: string
  hostId: string
  status: RoomStatus
  round: number
  difficulty: TypoDifficulty
  category: TypoCategory
  maxPlayers: number
  serverNow: number
  countdownStartAt: number | null
  raceStartAt: number | null
  passage: {
    id: string
    title: string
    category: ConcreteCategory
    difficulty: TypoDifficulty
    text: string
  } | null
  winnerId: string | null
  winnerName: string | null
  players: TypoRoomPlayerSnapshot[]
}

const MAX_PLAYERS = 4
const SLOT_INDICES = [0, 1, 2, 3] as const
const MIN_PLAYERS_TO_START = 2
const COUNTDOWN_MS = 3500
const ROOM_TTL_SECONDS = 1800
const HEARTBEAT_TTL_SECONDS = 12
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

const VALID_AVATARS = new Set<ShinobiAvatarId>([
  'naruto',
  'sasuke',
  'jiraiya',
  'kakashi',
  'itachi',
  'sakura',
])
const VALID_DIFFICULTIES = new Set<TypoDifficulty>(['easy', 'medium', 'hard'])
const VALID_CATEGORIES = new Set<TypoCategory>([
  'general',
  'anime',
  'japanese-culture',
  'shinobi',
  'technology',
  'random',
])

const SERVER_PASSAGES: ServerPassage[] = [
  {
    id: 'shinobi-easy-1',
    category: 'shinobi',
    difficulty: 'easy',
    title: 'Silent Footsteps',
    text: 'A true shinobi moves across rooftops without making a single sound beneath the pale moon.',
  },
  {
    id: 'shinobi-easy-2',
    category: 'shinobi',
    difficulty: 'easy',
    title: 'Kunai Focus',
    text: 'Steady breathing and sharp eyes turn every kunai throw into a clean strike on target.',
  },
  {
    id: 'shinobi-medium-1',
    category: 'shinobi',
    difficulty: 'medium',
    title: 'Shadow Clone Discipline',
    text: 'Mastering the shadow clone technique requires balance, patience, and exact chakra control. When your mind stays calm under pressure, even the fastest rival cannot break your rhythm.',
  },
  {
    id: 'shinobi-medium-2',
    category: 'shinobi',
    difficulty: 'medium',
    title: 'Scroll of the Hidden Leaf',
    text: 'Every ninja carries a secret scroll filled with hand seals, escape routes, and field notes. Speed matters in combat, yet one careless error can reveal your hiding spot in an instant.',
  },
  {
    id: 'shinobi-hard-1',
    category: 'shinobi',
    difficulty: 'hard',
    title: 'Midnight Infiltration',
    text: 'Beneath the crimson moonlight, four elite shinobi raced along the cedar ridge toward the fortress gate. Each warrior balanced raw velocity against razor-sharp accuracy: one slipped boot on wet slate would trigger the perimeter bells, alert the samurai watchtower, and turn a silent mission into a fierce battle.',
  },
  {
    id: 'shinobi-hard-2',
    category: 'shinobi',
    difficulty: 'hard',
    title: 'Path of the Kage',
    text: 'Becoming a village leader is never decided by brute strength alone. True mastery comes from thousands of quiet training hours, disciplined focus during chaos, and unwavering loyalty to your squad. When the countdown hits zero, breathe once, lock your gaze ahead, and let every keystroke strike like lightning.',
  },
  {
    id: 'anime-easy-1',
    category: 'anime',
    difficulty: 'easy',
    title: 'Opening Arc',
    text: 'Every legendary anime rival starts as an underdog who refuses to quit after defeat.',
  },
  {
    id: 'anime-easy-2',
    category: 'anime',
    difficulty: 'easy',
    title: 'Tournament Finals',
    text: 'The stadium falls silent as two fighters power up before the final round begins.',
  },
  {
    id: 'anime-medium-1',
    category: 'anime',
    difficulty: 'medium',
    title: 'Spirit of Shonen',
    text: 'Classic shonen tournaments prove that grit and clever strategy beat raw talent every time. When the theme song swells in the background, heroes push past exhaustion to unlock a brand new move.',
  },
  {
    id: 'anime-hard-1',
    category: 'anime',
    difficulty: 'hard',
    title: 'Frame by Frame Mastery',
    text: 'Behind every breathtaking sakuga battle sequence stands a team of key animators sketching hundreds of dynamic poses by hand. Smear frames, dramatic camera sweeps, and stark ink shadows transform ink and paper into kinetic energy that makes an entire audience hold its breath.',
  },
  {
    id: 'jp-easy-1',
    category: 'japanese-culture',
    difficulty: 'easy',
    title: 'Red Torii Gate',
    text: 'A vermilion torii gate marks the peaceful path leading toward a quiet mountain shrine.',
  },
  {
    id: 'jp-medium-1',
    category: 'japanese-culture',
    difficulty: 'medium',
    title: 'Art of Calligraphy',
    text: 'Traditional brush calligraphy treats every ink stroke as a reflection of posture and clarity. Once the bamboo brush touches rice paper, there is no undo, so artists practice each line with care.',
  },
  {
    id: 'jp-hard-1',
    category: 'japanese-culture',
    difficulty: 'hard',
    title: 'Harmony of Kaizen',
    text: 'Rooted in Japanese craftsmanship, the spirit of kaizen teaches that remarkable mastery grows from tiny daily improvements. Whether forging a folded steel blade, brewing ceremonial matcha, or refining your typing precision, steady discipline outlasts sudden bursts of frantic effort.',
  },
  {
    id: 'tech-easy-1',
    category: 'technology',
    difficulty: 'easy',
    title: 'Clean Code',
    text: 'Clear variable names and small functions make modern software much easier to debug.',
  },
  {
    id: 'tech-medium-1',
    category: 'technology',
    difficulty: 'medium',
    title: 'Real-Time Sync',
    text: 'Multiplayer web games rely on server clocks, strict input validation, and lightweight packets so players across different cities can compete on the exact same scoreboard without lag.',
  },
  {
    id: 'tech-hard-1',
    category: 'technology',
    difficulty: 'hard',
    title: 'Distributed Systems',
    text: 'Designing resilient cloud software means assuming networks will drop packets, clocks will drift slightly, and servers will restart without warning. By pairing stateless APIs with atomic caches, strict schema validation, and automated tests, engineers keep live apps dependable under heavy traffic.',
  },
  {
    id: 'general-easy-1',
    category: 'general',
    difficulty: 'easy',
    title: 'Ocean Tides',
    text: 'The pull of the moon gently raises and lowers ocean tides along every coastline on Earth.',
  },
  {
    id: 'general-medium-1',
    category: 'general',
    difficulty: 'medium',
    title: 'Speed of Light',
    text: 'Sunlight takes roughly eight minutes to travel across empty space and warm our planet. Every time you glance up at distant stars at night, you are actually peering back into ancient history.',
  },
  {
    id: 'general-hard-1',
    category: 'general',
    difficulty: 'hard',
    title: 'Navigation by the Stars',
    text: 'Long before satellites orbited the globe, skilled navigators crossed vast Pacific waters using star paths, ocean swell angles, and migratory bird flights. Their mental maps combined sharp memory with real-time observation, proving how extraordinary human pattern recognition can become.',
  },
]

// Monotonic write-through mirror prevents stale reads on warm Fluid Compute instances
// AND serves as clean in-memory storage during local unit tests.
const localMirror = new Map<string, { value: VersionedRecord; expiresAt: number }>()

let lastMonotonicMs = 0
function monotonicNow(): number {
  const n = Date.now()
  lastMonotonicMs = n > lastMonotonicMs ? n : lastMonotonicMs + 0.001
  return lastMonotonicMs
}

function readMirror<T extends VersionedRecord>(key: string): T | null {
  const entry = localMirror.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    localMirror.delete(key)
    return null
  }
  return entry.value as T
}

async function cacheGet<T extends VersionedRecord>(key: string): Promise<T | null> {
  const local = readMirror<T>(key)
  try {
    const cache = getCache({ namespace: 'shinobibrain-typo-v2' })
    const remote = (await cache.get(key)) as T | undefined | null
    if (remote && local) {
      return remote._ts >= local._ts ? remote : local
    }
    return remote ?? local ?? null
  } catch {
    return local
  }
}

async function cacheSet<T extends VersionedRecord>(
  key: string,
  value: T,
  ttlSeconds: number = ROOM_TTL_SECONDS,
): Promise<void> {
  localMirror.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 })
  try {
    const cache = getCache({ namespace: 'shinobibrain-typo-v2' })
    await cache.set(key, value, { ttl: ttlSeconds })
  } catch {
    // Fallback mirror already populated.
  }
}

function sanitizeCode(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
}

function sanitizePlayerId(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
}

function sanitizePlayerName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 18)
  return cleaned || fallback
}

function sanitizeAvatar(raw: unknown, fallback: ShinobiAvatarId): ShinobiAvatarId {
  if (typeof raw === 'string' && VALID_AVATARS.has(raw as ShinobiAvatarId)) {
    return raw as ShinobiAvatarId
  }
  return fallback
}

function sanitizeDifficulty(raw: unknown, fallback: TypoDifficulty): TypoDifficulty {
  if (typeof raw === 'string' && VALID_DIFFICULTIES.has(raw as TypoDifficulty)) {
    return raw as TypoDifficulty
  }
  return fallback
}

function sanitizeCategory(raw: unknown, fallback: TypoCategory): TypoCategory {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw as TypoCategory)) {
    return raw as TypoCategory
  }
  return fallback
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

function pickServerPassage(
  category: TypoCategory,
  difficulty: TypoDifficulty,
  excludeId?: string | null,
): ServerPassage {
  const matching = SERVER_PASSAGES.filter(
    (p) =>
      p.difficulty === difficulty &&
      (category === 'random' || p.category === category),
  )
  const pool =
    excludeId && matching.length > 1
      ? matching.filter((p) => p.id !== excludeId)
      : matching
  const source = pool.length > 0 ? pool : SERVER_PASSAGES
  return source[Math.floor(Math.random() * source.length)]
}

function metaKey(code: string): string {
  return `typo:${code}:meta`
}

function slotKey(code: string, index: number): string {
  return `typo:${code}:slot:${index}`
}

function progressKey(code: string, round: number, playerId: string): string {
  return `typo:${code}:prog:${round}:${playerId}`
}

function heartbeatKey(code: string, playerId: string): string {
  return `typo:${code}:hb:${playerId}`
}

function emptyProgress(ts: number): PlayerProgress {
  return {
    _ts: ts,
    progress: 0,
    correctChars: 0,
    wpm: 0,
    accuracy: 100,
    errors: 0,
    finished: false,
    finishTimeSeconds: null,
    finishedAt: null,
  }
}

async function touchHeartbeat(code: string, playerId: string): Promise<void> {
  const now = Date.now()
  await cacheSet<HeartbeatRecord>(
    heartbeatKey(code, playerId),
    { _ts: now, at: now },
    HEARTBEAT_TTL_SECONDS,
  )
}

async function readAllSlots(code: string): Promise<(PlayerSlot | null)[]> {
  return Promise.all(SLOT_INDICES.map((idx) => cacheGet<PlayerSlot>(slotKey(code, idx))))
}

function getActiveSlots(slots: (PlayerSlot | null)[]): { index: number; slot: PlayerSlot }[] {
  const active: { index: number; slot: PlayerSlot }[] = []
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]
    if (s && s.active) {
      active.push({ index: i, slot: s })
    }
  }
  active.sort((a, b) => a.slot.joinedAt - b.slot.joinedAt || a.index - b.index)
  return active
}

function deriveHostId(activeSlots: { index: number; slot: PlayerSlot }[]): string {
  return activeSlots[0]?.slot.id ?? ''
}

/**
 * Server-authoritative prefix evaluator & WPM/accuracy calculator.
 * Never trusts client-submitted WPM, progress, or completion flags.
 */
function evaluateAuthoritativeProgress(
  targetText: string,
  typedText: string,
  clientKeystrokes: number,
  clientErrors: number,
  raceStartAt: number,
  now: number,
): {
  correctPrefixLength: number
  progress: number
  wpm: number
  accuracy: number
  errors: number
  finished: boolean
  elapsedSeconds: number
} {
  const safeTyped = typedText.slice(0, targetText.length + 12)
  let correctPrefixLength = 0
  const maxCheck = Math.min(safeTyped.length, targetText.length)
  for (let i = 0; i < maxCheck; i++) {
    if (safeTyped[i] === targetText[i]) {
      correctPrefixLength += 1
    } else {
      break
    }
  }

  const finished = targetText.length > 0 && safeTyped === targetText
  const progress =
    targetText.length === 0
      ? 0
      : Math.min(100, Math.round((correctPrefixLength / targetText.length) * 100))

  const elapsedMs = Math.max(500, now - raceStartAt)
  const elapsedSeconds = Number((elapsedMs / 1000).toFixed(1))

  const rawWpm = Math.round(correctPrefixLength / 5 / (elapsedMs / 60000))
  const wpm = Math.max(0, Math.min(260, rawWpm))

  const safeErrors = Math.max(0, Math.min(2000, Math.floor(clientErrors || 0)))
  const safeKeystrokes = Math.max(
    correctPrefixLength + safeErrors,
    Math.min(5000, Math.floor(clientKeystrokes || 0)),
  )
  const accuracy =
    safeKeystrokes <= 0
      ? 100
      : Math.max(0, Math.min(100, Math.round(((safeKeystrokes - safeErrors) / safeKeystrokes) * 100)))

  return {
    correctPrefixLength,
    progress,
    wpm,
    accuracy,
    errors: safeErrors,
    finished,
    elapsedSeconds,
  }
}

async function buildSnapshot(
  meta: RoomMeta,
  preloadedSlots?: (PlayerSlot | null)[],
): Promise<TypoRoomSnapshot> {
  const now = Date.now()
  const slots = preloadedSlots ?? (await readAllSlots(meta.code))
  const activeSlots = getActiveSlots(slots)
  const hostId = deriveHostId(activeSlots)

  const [progresses, heartbeats] = await Promise.all([
    Promise.all(
      activeSlots.map(({ slot }) =>
        cacheGet<PlayerProgress>(progressKey(meta.code, meta.round, slot.id)),
      ),
    ),
    Promise.all(
      activeSlots.map(({ slot }) => cacheGet<HeartbeatRecord>(heartbeatKey(meta.code, slot.id))),
    ),
  ])

  // Derive finish order purely from immutable per-player finishedAt timestamps (zero meta contention)
  const finishers: { id: string; name: string; finishedAt: number; index: number }[] = []
  for (let i = 0; i < activeSlots.length; i++) {
    const prog = progresses[i]
    if (prog?.finished && prog.finishedAt !== null) {
      finishers.push({
        id: activeSlots[i].slot.id,
        name: activeSlots[i].slot.name,
        finishedAt: prog.finishedAt,
        index: i,
      })
    }
  }
  finishers.sort((a, b) => a.finishedAt - b.finishedAt || a.index - b.index)

  const rankById = new Map<string, number>()
  finishers.forEach((f, idx) => rankById.set(f.id, idx + 1))

  const winner = finishers[0] ?? null

  const players: TypoRoomPlayerSnapshot[] = []
  let onlineCount = 0
  let onlineFinishedCount = 0

  for (let i = 0; i < activeSlots.length; i++) {
    const { slot } = activeSlots[i]
    const prog = progresses[i] ?? emptyProgress(now)
    const hb = heartbeats[i]
    const online = Boolean(hb && now - hb.at < HEARTBEAT_TTL_SECONDS * 1000)
    const rank = rankById.get(slot.id) ?? null

    if (online) {
      onlineCount += 1
      if (prog.finished) {
        onlineFinishedCount += 1
      }
    }

    players.push({
      id: slot.id,
      name: slot.name,
      avatar: slot.avatar,
      isHost: slot.id === hostId,
      ready: slot.ready,
      online,
      progress: prog.progress,
      wpm: prog.wpm,
      accuracy: prog.accuracy,
      errors: prog.errors,
      finished: prog.finished,
      rank,
      finishTimeSeconds: prog.finishTimeSeconds,
    })
  }

  // Derive authoritative room status from clock + per-player completion
  let effectiveStatus: RoomStatus = 'lobby'
  if (meta.status === 'active' && meta.raceStartAt !== null) {
    if (now < meta.raceStartAt) {
      effectiveStatus = 'countdown'
    } else if (
      finishers.length > 0 &&
      ((onlineCount > 0 && onlineFinishedCount >= onlineCount) ||
        finishers.length >= activeSlots.length)
    ) {
      effectiveStatus = 'finished'
    } else {
      effectiveStatus = 'racing'
    }
  }

  // Never leak the typing passage while in lobby
  const revealPassage =
    effectiveStatus !== 'lobby' &&
    meta.passageId &&
    meta.passageTitle &&
    meta.passageCategory &&
    meta.passageText
      ? {
          id: meta.passageId,
          title: meta.passageTitle,
          category: meta.passageCategory,
          difficulty: meta.difficulty,
          text: meta.passageText,
        }
      : null

  return {
    code: meta.code,
    hostId,
    status: effectiveStatus,
    round: meta.round,
    difficulty: meta.difficulty,
    category: meta.category,
    maxPlayers: MAX_PLAYERS,
    serverNow: now,
    countdownStartAt: meta.countdownStartAt,
    raceStartAt: meta.raceStartAt,
    passage: revealPassage,
    winnerId: winner?.id ?? null,
    winnerName: winner?.name ?? null,
    players,
  }
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const code = sanitizeCode(url.searchParams.get('code'))
    const playerId = sanitizePlayerId(url.searchParams.get('playerId'))

    if (code.length < 4 || playerId.length < 4) {
      return Response.json(
        { error: 'Valid room code and player ID required.' },
        { status: 400, headers: NO_STORE_HEADERS },
      )
    }

    const [meta, slots] = await Promise.all([
      cacheGet<RoomMeta>(metaKey(code)),
      readAllSlots(code),
    ])
    if (!meta) {
      return Response.json(
        { error: 'Race room not found or expired.' },
        { status: 404, headers: NO_STORE_HEADERS },
      )
    }

    const activeSlots = getActiveSlots(slots)
    if (!activeSlots.some(({ slot }) => slot.id === playerId)) {
      return Response.json(
        { error: 'You are not a member of this race room.' },
        { status: 403, headers: NO_STORE_HEADERS },
      )
    }

    await touchHeartbeat(code, playerId)
    const room = await buildSnapshot(meta, slots)
    return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
  } catch (error) {
    console.error('GET /api/typo-room failed:', error)
    return Response.json(
      { error: 'Could not read race room state.' },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>
    const action = typeof body.action === 'string' ? body.action : ''
    const playerId = sanitizePlayerId(body.playerId)

    if (playerId.length < 4) {
      return Response.json(
        { error: 'Valid player ID is required.' },
        { status: 400, headers: NO_STORE_HEADERS },
      )
    }

    const now = monotonicNow()

    // ==================== CREATE ROOM ====================
    if (action === 'create') {
      const requestedCode = sanitizeCode(body.code)
      let code = requestedCode.length >= 4 ? requestedCode : generateRoomCode()

      for (let attempt = 0; attempt < 4; attempt++) {
        const collision = await cacheGet<RoomMeta>(metaKey(code))
        if (!collision || now - collision.createdAt > 25 * 60 * 1000) break
        code = generateRoomCode()
      }

      const playerName = sanitizePlayerName(body.playerName, 'Shinobi 1')
      const avatar = sanitizeAvatar(body.avatar, 'naruto')
      const difficulty = sanitizeDifficulty(body.difficulty, 'medium')
      const category = sanitizeCategory(body.category, 'shinobi')

      const meta: RoomMeta = {
        _ts: now,
        code,
        status: 'lobby',
        round: 0,
        difficulty,
        category,
        passageId: null,
        passageTitle: null,
        passageCategory: null,
        passageText: null,
        countdownStartAt: null,
        raceStartAt: null,
        createdAt: now,
      }

      const hostSlot: PlayerSlot = {
        _ts: now,
        active: true,
        id: playerId,
        name: playerName,
        avatar,
        ready: true,
        joinedAt: now,
      }

      const inactiveSlot = (idx: number): PlayerSlot => ({
        _ts: now,
        active: false,
        id: `empty_${idx}`,
        name: '',
        avatar: 'sasuke',
        ready: false,
        joinedAt: 0,
      })

      await Promise.all([
        cacheSet(metaKey(code), meta),
        cacheSet(slotKey(code, 0), hostSlot),
        cacheSet(slotKey(code, 1), inactiveSlot(1)),
        cacheSet(slotKey(code, 2), inactiveSlot(2)),
        cacheSet(slotKey(code, 3), inactiveSlot(3)),
        touchHeartbeat(code, playerId),
      ])

      const room = await buildSnapshot(meta, [hostSlot, null, null, null])
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    const code = sanitizeCode(body.code)
    if (code.length < 4) {
      return Response.json(
        { error: 'Valid 4–8 character room code required.' },
        { status: 400, headers: NO_STORE_HEADERS },
      )
    }

    const [meta, slots] = await Promise.all([
      cacheGet<RoomMeta>(metaKey(code)),
      readAllSlots(code),
    ])

    if (!meta) {
      return Response.json(
        { error: 'Race room not found. Check the room code and try again.' },
        { status: 404, headers: NO_STORE_HEADERS },
      )
    }

    const activeSlots = getActiveSlots(slots)
    const myEntry = activeSlots.find(({ slot }) => slot.id === playerId)

    // ==================== JOIN / RECONNECT ROOM ====================
    if (action === 'join') {
      const fallbackName = `Shinobi ${activeSlots.length + 1}`
      const playerName = sanitizePlayerName(body.playerName, fallbackName)
      const avatar = sanitizeAvatar(body.avatar, 'sasuke')

      if (myEntry) {
        const updatedSlot: PlayerSlot = {
          ...myEntry.slot,
          _ts: now,
          name: playerName || myEntry.slot.name,
          avatar,
        }
        const nextSlots = [...slots]
        nextSlots[myEntry.index] = updatedSlot
        await Promise.all([
          cacheSet(slotKey(code, myEntry.index), updatedSlot),
          touchHeartbeat(code, playerId),
        ])
        const room = await buildSnapshot(meta, nextSlots)
        return Response.json({ room, reconnected: true }, { status: 200, headers: NO_STORE_HEADERS })
      }

      if (meta.status !== 'lobby') {
        return Response.json(
          { error: 'This race has already started. Wait for the next round or create a new room.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const openIndex = SLOT_INDICES.find((idx) => !slots[idx] || !slots[idx]?.active)
      if (openIndex === undefined) {
        return Response.json(
          { error: `Room ${code} is full (maximum ${MAX_PLAYERS} shinobi).` },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const newSlot: PlayerSlot = {
        _ts: now,
        active: true,
        id: playerId,
        name: playerName,
        avatar,
        ready: false,
        joinedAt: now,
      }
      const nextSlots = [...slots]
      nextSlots[openIndex] = newSlot

      await Promise.all([
        cacheSet(slotKey(code, openIndex), newSlot),
        touchHeartbeat(code, playerId),
      ])

      const room = await buildSnapshot(meta, nextSlots)
      return Response.json({ room, reconnected: false }, { status: 200, headers: NO_STORE_HEADERS })
    }

    // All remaining actions strictly require active room membership
    if (!myEntry) {
      return Response.json(
        { error: 'You are not a member of this race room.' },
        { status: 403, headers: NO_STORE_HEADERS },
      )
    }

    const hostId = deriveHostId(activeSlots)
    await touchHeartbeat(code, playerId)

    // ==================== TOGGLE READY ====================
    if (action === 'ready') {
      if (meta.status !== 'lobby') {
        return Response.json(
          { error: 'Ready status can only be changed in the lobby.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const nextReady = typeof body.ready === 'boolean' ? body.ready : !myEntry.slot.ready
      const updatedSlot: PlayerSlot = {
        ...myEntry.slot,
        _ts: now,
        ready: nextReady,
      }
      const nextSlots = [...slots]
      nextSlots[myEntry.index] = updatedSlot
      await cacheSet(slotKey(code, myEntry.index), updatedSlot)

      const room = await buildSnapshot(meta, nextSlots)
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    // ==================== HOST SETTINGS ====================
    if (action === 'settings') {
      if (hostId !== playerId) {
        return Response.json(
          { error: 'Only the room host can update race settings.' },
          { status: 403, headers: NO_STORE_HEADERS },
        )
      }
      if (meta.status !== 'lobby') {
        return Response.json(
          { error: 'Settings can only be updated while in the lobby.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const updatedMeta: RoomMeta = {
        ...meta,
        _ts: now,
        difficulty: sanitizeDifficulty(body.difficulty, meta.difficulty),
        category: sanitizeCategory(body.category, meta.category),
      }
      await cacheSet(metaKey(code), updatedMeta)
      const room = await buildSnapshot(updatedMeta, slots)
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    // ==================== START RACE / REMATCH ====================
    if (action === 'start' || action === 'rematch') {
      if (hostId !== playerId) {
        return Response.json(
          { error: 'Only the room host can start the race.' },
          { status: 403, headers: NO_STORE_HEADERS },
        )
      }

      if (activeSlots.length < MIN_PLAYERS_TO_START) {
        return Response.json(
          { error: `Need at least ${MIN_PLAYERS_TO_START} shinobi in the room to start.` },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const nextDifficulty = sanitizeDifficulty(body.difficulty, meta.difficulty)
      const nextCategory = sanitizeCategory(body.category, meta.category)
      const passage = pickServerPassage(nextCategory, nextDifficulty, meta.passageId)
      const nextRound = meta.round + 1
      const raceStartAt = now + COUNTDOWN_MS

      const updatedMeta: RoomMeta = {
        ...meta,
        _ts: now,
        status: 'active',
        round: nextRound,
        difficulty: nextDifficulty,
        category: nextCategory,
        passageId: passage.id,
        passageTitle: passage.title,
        passageCategory: passage.category,
        passageText: passage.text,
        countdownStartAt: now,
        raceStartAt,
      }

      await Promise.all([
        cacheSet(metaKey(code), updatedMeta),
        ...activeSlots.map(({ slot }) =>
          cacheSet(progressKey(code, nextRound, slot.id), emptyProgress(now)),
        ),
      ])

      const room = await buildSnapshot(updatedMeta, slots)
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    // ==================== RETURN TO LOBBY ====================
    if (action === 'lobby') {
      if (hostId !== playerId) {
        return Response.json(
          { error: 'Only the room host can reset to lobby.' },
          { status: 403, headers: NO_STORE_HEADERS },
        )
      }

      const updatedMeta: RoomMeta = {
        ...meta,
        _ts: now,
        status: 'lobby',
        countdownStartAt: null,
        raceStartAt: null,
        passageId: null,
        passageTitle: null,
        passageCategory: null,
        passageText: null,
      }
      await cacheSet(metaKey(code), updatedMeta)
      const room = await buildSnapshot(updatedMeta, slots)
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    // ==================== SERVER-AUTHORITATIVE PROGRESS ====================
    if (action === 'progress') {
      if (meta.status !== 'active' || !meta.passageText || meta.raceStartAt === null) {
        const room = await buildSnapshot(meta, slots)
        return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      // Reject typing before server raceStartAt (200ms network tolerance)
      if (now + 200 < meta.raceStartAt) {
        return Response.json(
          { error: 'Countdown still active — race has not started yet.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const existingProg = await cacheGet<PlayerProgress>(
        progressKey(code, meta.round, playerId),
      )

      // Once finished, progress & finish timestamp are immutable for this round
      if (existingProg?.finished) {
        const room = await buildSnapshot(meta, slots)
        return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      const typedText = typeof body.typedText === 'string' ? body.typedText : ''
      const clientKeystrokes = Number(body.totalKeystrokes) || 0
      const clientErrors = Number(body.totalErrors) || 0

      const evalResult = evaluateAuthoritativeProgress(
        meta.passageText,
        typedText,
        clientKeystrokes,
        clientErrors,
        meta.raceStartAt,
        now,
      )

      const nextProg: PlayerProgress = {
        _ts: now,
        progress: evalResult.progress,
        correctChars: evalResult.correctPrefixLength,
        wpm: evalResult.wpm,
        accuracy: evalResult.accuracy,
        errors: evalResult.errors,
        finished: evalResult.finished,
        finishTimeSeconds: evalResult.finished ? evalResult.elapsedSeconds : null,
        finishedAt: evalResult.finished ? now : null,
      }

      // Writes ONLY this player's own progress key — ZERO contention across 4 concurrent racers
      await cacheSet(progressKey(code, meta.round, playerId), nextProg)
      const room = await buildSnapshot(meta, slots)
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    // ==================== LEAVE ROOM ====================
    if (action === 'leave') {
      const deactivated: PlayerSlot = {
        ...myEntry.slot,
        _ts: now,
        active: false,
      }
      await cacheSet(slotKey(code, myEntry.index), deactivated)
      const remainingCount = Math.max(0, activeSlots.length - 1)
      return Response.json({ ok: true, remainingCount }, { status: 200, headers: NO_STORE_HEADERS })
    }

    return Response.json(
      { error: 'Unknown action.' },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  } catch (error) {
    console.error('POST /api/typo-room failed:', error)
    return Response.json(
      { error: 'Race room update failed.' },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}
