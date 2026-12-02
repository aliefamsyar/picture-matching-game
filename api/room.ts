import { getCache } from '@vercel/functions'

type MultiplayerLevel = 1 | 2 | 3 | 4
type ShinobiAvatarId = 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'

const VALID_AVATARS = new Set<ShinobiAvatarId>([
  'naruto',
  'sasuke',
  'jiraiya',
  'kakashi',
  'itachi',
  'sakura',
])

const MAX_PLAYERS = 6
const SLOT_INDICES = [0, 1, 2, 3, 4, 5] as const
const ROOM_TTL_SECONDS = 1800
const EVENT_TTL_SECONDS = 30
const HEARTBEAT_TTL_SECONDS = 12
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

interface VersionedRecord {
  _ts: number
}

interface PlayerSlot extends VersionedRecord {
  active: boolean
  id: string
  name: string
  avatar: ShinobiAvatarId
  joinedAt: number
}

interface PlayerSlotProgress extends VersionedRecord {
  currentLevel: MultiplayerLevel
  matchedPairs: number
  totalPairs: number
  score: number
  moves: number
  finishedAllLevels: boolean
  finishedAt: number | null
  round: number
}

interface RoomEvent extends VersionedRecord {
  id: string
  fromId: string
  fromName: string
  fromAvatar: ShinobiAvatarId
  kind: 'jutsu' | 'taunt'
  value: string
  createdAt: number
}

interface RoomMeta extends VersionedRecord {
  code: string
  status: 'waiting' | 'racing'
  round: number
  createdAt: number
}

interface HeartbeatRecord extends VersionedRecord {
  at: number
}

export interface RoomPlayerSnapshot {
  id: string
  name: string
  avatar: ShinobiAvatarId
  isHost: boolean
  online: boolean
  currentLevel: MultiplayerLevel
  matchedPairs: number
  totalPairs: number
  score: number
  moves: number
  finishedAllLevels: boolean
  rank: number | null
}

export interface RoomSnapshot {
  code: string
  status: 'waiting' | 'connected' | 'racing' | 'finished'
  round: number
  maxPlayers: number
  winnerName: string | null
  host: RoomPlayerSnapshot
  guest: RoomPlayerSnapshot | null
  hostOnline: boolean
  guestOnline: boolean
  players: RoomPlayerSnapshot[]
  lastEvent: RoomEvent | null
}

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
    const cache = getCache({ namespace: 'shinobimatch-rooms-v2' })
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
  ttl: number = ROOM_TTL_SECONDS,
): Promise<void> {
  localMirror.set(key, { value, expiresAt: Date.now() + ttl * 1000 })
  try {
    const cache = getCache({ namespace: 'shinobimatch-rooms-v2' })
    await cache.set(key, value, { ttl })
  } catch {
    // Fallback mirror already set.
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
  const cleaned = raw.trim().slice(0, 20)
  return cleaned || fallback
}

function sanitizeAvatar(raw: unknown, fallback: ShinobiAvatarId): ShinobiAvatarId {
  if (typeof raw === 'string' && VALID_AVATARS.has(raw as ShinobiAvatarId)) {
    return raw as ShinobiAvatarId
  }
  return fallback
}

function defaultProgress(round: number, ts: number): PlayerSlotProgress {
  return {
    _ts: ts,
    currentLevel: 1,
    matchedPairs: 0,
    totalPairs: 6,
    score: 0,
    moves: 0,
    finishedAllLevels: false,
    finishedAt: null,
    round,
  }
}

function metaKey(code: string): string {
  return `room:${code}:meta`
}

function slotKey(code: string, index: number): string {
  return `room:${code}:slot:${index}`
}

function progressKey(code: string, round: number, playerId: string): string {
  return `room:${code}:p:${round}:${playerId}`
}

function eventKey(code: string): string {
  return `room:${code}:evt`
}

function heartbeatKey(code: string, playerId: string): string {
  return `room:${code}:hb:${playerId}`
}

async function touchHeartbeat(code: string, playerId: string): Promise<void> {
  const now = monotonicNow()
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

async function buildSnapshot(
  meta: RoomMeta,
  preloadedSlots?: (PlayerSlot | null)[],
): Promise<RoomSnapshot> {
  const now = monotonicNow()
  const slots = preloadedSlots ?? (await readAllSlots(meta.code))
  const activeSlots = getActiveSlots(slots)
  const hostId = activeSlots[0]?.slot.id ?? ''

  const [progresses, heartbeats, lastEvent] = await Promise.all([
    Promise.all(
      activeSlots.map(({ slot }) =>
        cacheGet<PlayerSlotProgress>(progressKey(meta.code, meta.round, slot.id)),
      ),
    ),
    Promise.all(
      activeSlots.map(({ slot }) => cacheGet<HeartbeatRecord>(heartbeatKey(meta.code, slot.id))),
    ),
    cacheGet<RoomEvent>(eventKey(meta.code)),
  ])

  const finishers: { id: string; name: string; finishedAt: number; index: number }[] = []
  for (let i = 0; i < activeSlots.length; i++) {
    const p = progresses[i]
    if (p && p.round === meta.round && p.finishedAllLevels && p.finishedAt !== null) {
      finishers.push({
        id: activeSlots[i].slot.id,
        name: activeSlots[i].slot.name,
        finishedAt: p.finishedAt,
        index: i,
      })
    }
  }
  finishers.sort((a, b) => a.finishedAt - b.finishedAt || a.index - b.index)
  const rankMap = new Map<string, number>()
  finishers.forEach((f, idx) => rankMap.set(f.id, idx + 1))

  const players: RoomPlayerSnapshot[] = activeSlots.map(({ slot }, i) => {
    const rawProg = progresses[i]
    const prog =
      rawProg && rawProg.round === meta.round ? rawProg : defaultProgress(meta.round, now)
    const hb = heartbeats[i]
    const online = Boolean(hb && now - hb.at < HEARTBEAT_TTL_SECONDS * 1000)

    return {
      id: slot.id,
      name: slot.name,
      avatar: slot.avatar,
      isHost: slot.id === hostId,
      online,
      currentLevel: prog.currentLevel,
      matchedPairs: prog.matchedPairs,
      totalPairs: prog.totalPairs,
      score: prog.score,
      moves: prog.moves,
      finishedAllLevels: prog.finishedAllLevels,
      rank: rankMap.get(slot.id) ?? null,
    }
  })

  const hostPlayer: RoomPlayerSnapshot = players[0] ?? {
    id: 'host',
    name: 'Shinobi 1',
    avatar: 'naruto',
    isHost: true,
    online: false,
    currentLevel: 1,
    matchedPairs: 0,
    totalPairs: 6,
    score: 0,
    moves: 0,
    finishedAllLevels: false,
    rank: null,
  }
  const guestPlayer = players[1] ?? null
  const winnerName = finishers[0]?.name ?? null

  let effectiveStatus: RoomSnapshot['status'] = 'waiting'
  if (winnerName) {
    effectiveStatus = 'finished'
  } else if (meta.status === 'racing') {
    effectiveStatus = 'racing'
  } else if (players.length >= 2) {
    effectiveStatus = 'connected'
  }

  return {
    code: meta.code,
    status: effectiveStatus,
    round: meta.round,
    maxPlayers: MAX_PLAYERS,
    winnerName,
    host: hostPlayer,
    guest: guestPlayer,
    hostOnline: hostPlayer.online,
    guestOnline: players.slice(1).some((p) => p.online),
    players,
    lastEvent: lastEvent ?? null,
  }
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const code = sanitizeCode(url.searchParams.get('code'))
    const playerId = sanitizePlayerId(url.searchParams.get('playerId'))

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
        { error: 'Room not found.' },
        { status: 404, headers: NO_STORE_HEADERS },
      )
    }

    const activeSlots = getActiveSlots(slots)
    if (playerId && activeSlots.some(({ slot }) => slot.id === playerId)) {
      await touchHeartbeat(code, playerId)
    }

    const room = await buildSnapshot(meta, slots)
    return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
  } catch (error) {
    console.error('GET /api/room failed:', error)
    return Response.json(
      { error: 'Could not read room state.' },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>
    const action = typeof body.action === 'string' ? body.action : ''
    const code = sanitizeCode(body.code)
    const playerId = sanitizePlayerId(body.playerId)

    if (code.length < 4 || playerId.length < 4) {
      return Response.json(
        { error: 'Invalid room code or player ID.' },
        { status: 400, headers: NO_STORE_HEADERS },
      )
    }

    const now = monotonicNow()

    if (action === 'join') {
      const playerName = sanitizePlayerName(body.playerName, 'Shinobi')
      const playerAvatar = sanitizeAvatar(body.avatar, 'naruto')
      const [existingMeta, existingSlots] = await Promise.all([
        cacheGet<RoomMeta>(metaKey(code)),
        readAllSlots(code),
      ])

      if (!existingMeta || now - existingMeta.createdAt > 25 * 60 * 1000) {
        const freshMeta: RoomMeta = {
          _ts: now,
          code,
          status: 'waiting',
          round: 0,
          createdAt: now,
        }
        const hostSlot: PlayerSlot = {
          _ts: now,
          active: true,
          id: playerId,
          name: playerName,
          avatar: playerAvatar,
          joinedAt: now,
        }
        const emptySlot = (idx: number): PlayerSlot => ({
          _ts: now,
          active: false,
          id: `empty_${idx}`,
          name: '',
          avatar: 'sasuke',
          joinedAt: 0,
        })

        await Promise.all([
          cacheSet(metaKey(code), freshMeta),
          cacheSet(slotKey(code, 0), hostSlot),
          ...SLOT_INDICES.slice(1).map((idx) => cacheSet(slotKey(code, idx), emptySlot(idx))),
          cacheSet(progressKey(code, 0, playerId), defaultProgress(0, now)),
          touchHeartbeat(code, playerId),
        ])

        const room = await buildSnapshot(freshMeta, [hostSlot, null, null, null, null, null])
        return Response.json({ role: 'host', room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      const activeSlots = getActiveSlots(existingSlots)
      const myEntry = activeSlots.find(({ slot }) => slot.id === playerId)

      if (myEntry) {
        const updatedSlot: PlayerSlot = {
          ...myEntry.slot,
          _ts: now,
          name: playerName,
          avatar: playerAvatar,
        }
        const nextSlots = [...existingSlots]
        nextSlots[myEntry.index] = updatedSlot
        await Promise.all([
          cacheSet(slotKey(code, myEntry.index), updatedSlot),
          touchHeartbeat(code, playerId),
        ])
        const room = await buildSnapshot(existingMeta, nextSlots)
        const role = room.host.id === playerId ? 'host' : 'guest'
        return Response.json({ role, room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      const openIndex = SLOT_INDICES.find(
        (idx) => !existingSlots[idx] || !existingSlots[idx]?.active,
      )
      if (openIndex === undefined) {
        return Response.json(
          { error: `This room already has ${MAX_PLAYERS} shinobi. Create a new scroll code!` },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const newSlot: PlayerSlot = {
        _ts: now,
        active: true,
        id: playerId,
        name: playerName,
        avatar: sanitizeAvatar(body.avatar, 'sasuke'),
        joinedAt: now,
      }
      const nextSlots = [...existingSlots]
      nextSlots[openIndex] = newSlot

      await Promise.all([
        cacheSet(slotKey(code, openIndex), newSlot),
        cacheSet(
          progressKey(code, existingMeta.round, playerId),
          defaultProgress(existingMeta.round, now),
        ),
        touchHeartbeat(code, playerId),
      ])

      const room = await buildSnapshot(existingMeta, nextSlots)
      const role = room.host.id === playerId ? 'host' : 'guest'
      return Response.json({ role, room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    const [meta, slots] = await Promise.all([
      cacheGet<RoomMeta>(metaKey(code)),
      readAllSlots(code),
    ])
    if (!meta) {
      return Response.json(
        { error: 'Room expired or not found.' },
        { status: 404, headers: NO_STORE_HEADERS },
      )
    }

    const activeSlots = getActiveSlots(slots)
    const myEntry = activeSlots.find(({ slot }) => slot.id === playerId)
    if (!myEntry) {
      return Response.json(
        { error: 'You are not a member of this room.' },
        { status: 403, headers: NO_STORE_HEADERS },
      )
    }

    await touchHeartbeat(code, playerId)

    if (action === 'start' || action === 'rematch') {
      if (activeSlots.length < 2) {
        return Response.json(
          { error: 'Waiting for at least 2 shinobi to join first.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const nextRound = meta.round + 1
      const updatedMeta: RoomMeta = {
        ...meta,
        _ts: now,
        status: 'racing',
        round: nextRound,
      }

      await Promise.all([
        cacheSet(metaKey(code), updatedMeta),
        ...activeSlots.map(({ slot }) =>
          cacheSet(progressKey(code, nextRound, slot.id), defaultProgress(nextRound, now)),
        ),
      ])

      const room = await buildSnapshot(updatedMeta, slots)
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    if (action === 'progress') {
      const levelRaw = Number(body.currentLevel)
      const currentLevel: MultiplayerLevel =
        levelRaw === 2 || levelRaw === 3 || levelRaw === 4 ? levelRaw : 1
      const matchedPairs = Math.max(0, Math.min(24, Number(body.matchedPairs) || 0))
      const totalPairs = Math.max(1, Math.min(24, Number(body.totalPairs) || 6))
      const score = Math.max(0, Math.floor(Number(body.score) || 0))
      const moves = Math.max(0, Math.floor(Number(body.moves) || 0))
      const finishedAllLevels = Boolean(body.finishedAllLevels)

      const prevProg = await cacheGet<PlayerSlotProgress>(
        progressKey(code, meta.round, playerId),
      )

      const slotProg: PlayerSlotProgress = {
        _ts: now,
        currentLevel,
        matchedPairs,
        totalPairs,
        score,
        moves,
        finishedAllLevels,
        finishedAt: finishedAllLevels ? (prevProg?.finishedAt ?? now) : null,
        round: meta.round,
      }

      await cacheSet(progressKey(code, meta.round, playerId), slotProg)
      const room = await buildSnapshot(meta, slots)
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    if (action === 'event') {
      const kind = body.kind === 'jutsu' || body.kind === 'taunt' ? body.kind : null
      const value = typeof body.value === 'string' ? body.value.trim().slice(0, 24) : ''
      if (!kind || !value) {
        return Response.json(
          { error: 'Invalid event payload.' },
          { status: 400, headers: NO_STORE_HEADERS },
        )
      }

      const evt: RoomEvent = {
        _ts: now,
        id: `${Math.floor(now)}-${Math.random().toString(36).slice(2, 8)}`,
        fromId: playerId,
        fromName: myEntry.slot.name,
        fromAvatar: myEntry.slot.avatar,
        kind,
        value,
        createdAt: now,
      }

      await cacheSet(eventKey(code), evt, EVENT_TTL_SECONDS)
      const room = await buildSnapshot(meta, slots)
      return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
    }

    return Response.json(
      { error: 'Unknown action.' },
      { status: 400, headers: NO_STORE_HEADERS },
    )
  } catch (error) {
    console.error('POST /api/room failed:', error)
    return Response.json(
      { error: 'Room update failed.' },
      { status: 500, headers: NO_STORE_HEADERS },
    )
  }
}
