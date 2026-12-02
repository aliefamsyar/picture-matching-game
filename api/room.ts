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

interface PlayerSlotProgress {
  currentLevel: MultiplayerLevel
  matchedPairs: number
  totalPairs: number
  score: number
  moves: number
  finishedAllLevels: boolean
  round: number
}

interface RoomEvent {
  id: string
  fromId: string
  fromName: string
  fromAvatar: ShinobiAvatarId
  kind: 'jutsu' | 'taunt'
  value: string
  createdAt: number
}

interface RoomMeta {
  code: string
  hostId: string
  hostName: string
  hostAvatar: ShinobiAvatarId
  guestId: string | null
  guestName: string | null
  guestAvatar: ShinobiAvatarId
  status: 'waiting' | 'connected' | 'racing' | 'finished'
  round: number
  winnerName: string | null
  updatedAt: number
}

interface RoomSnapshot {
  code: string
  status: RoomMeta['status']
  round: number
  winnerName: string | null
  host: {
    id: string
    name: string
    avatar: ShinobiAvatarId
    currentLevel: MultiplayerLevel
    matchedPairs: number
    totalPairs: number
    score: number
    moves: number
    finishedAllLevels: boolean
  }
  guest: {
    id: string
    name: string
    avatar: ShinobiAvatarId
    currentLevel: MultiplayerLevel
    matchedPairs: number
    totalPairs: number
    score: number
    moves: number
    finishedAllLevels: boolean
  } | null
  hostOnline: boolean
  guestOnline: boolean
  lastEvent: RoomEvent | null
}

const ROOM_TTL_SECONDS = 1800
const EVENT_TTL_SECONDS = 30
const HEARTBEAT_TTL_SECONDS = 12
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

const memoryFallback = new Map<string, unknown>()

async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const cache = getCache({ namespace: 'shinobimatch-rooms' })
    const val = (await cache.get(key)) as T | undefined | null
    return val ?? null
  } catch {
    return (memoryFallback.get(key) as T | undefined) ?? null
  }
}

async function cacheSet(key: string, value: unknown, ttl: number = ROOM_TTL_SECONDS): Promise<void> {
  try {
    const cache = getCache({ namespace: 'shinobimatch-rooms' })
    await cache.set(key, value, { ttl })
  } catch {
    memoryFallback.set(key, value)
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

function defaultProgress(round: number): PlayerSlotProgress {
  return {
    currentLevel: 1,
    matchedPairs: 0,
    totalPairs: 6,
    score: 0,
    moves: 0,
    finishedAllLevels: false,
    round,
  }
}

function metaKey(code: string): string {
  return `room:${code}:meta`
}

function progressKey(code: string, playerId: string): string {
  return `room:${code}:p:${playerId}`
}

function eventKey(code: string): string {
  return `room:${code}:evt`
}

function heartbeatKey(code: string, playerId: string): string {
  return `room:${code}:hb:${playerId}`
}

async function touchHeartbeat(code: string, playerId: string): Promise<void> {
  await cacheSet(heartbeatKey(code, playerId), Date.now(), HEARTBEAT_TTL_SECONDS)
}

async function buildSnapshot(meta: RoomMeta): Promise<RoomSnapshot> {
  const [hostRaw, guestRaw, lastEvent, hostHb, guestHb] = await Promise.all([
    cacheGet<PlayerSlotProgress>(progressKey(meta.code, meta.hostId)),
    meta.guestId
      ? cacheGet<PlayerSlotProgress>(progressKey(meta.code, meta.guestId))
      : Promise.resolve(null),
    cacheGet<RoomEvent>(eventKey(meta.code)),
    cacheGet<number>(heartbeatKey(meta.code, meta.hostId)),
    meta.guestId
      ? cacheGet<number>(heartbeatKey(meta.code, meta.guestId))
      : Promise.resolve(null),
  ])

  const now = Date.now()
  const hostOnline =
    typeof hostHb === 'number' && now - hostHb < HEARTBEAT_TTL_SECONDS * 1000
  const guestOnline =
    Boolean(meta.guestId) &&
    typeof guestHb === 'number' &&
    now - guestHb < HEARTBEAT_TTL_SECONDS * 1000

  const hostProg =
    hostRaw && hostRaw.round === meta.round ? hostRaw : defaultProgress(meta.round)
  const guestProg =
    guestRaw && guestRaw.round === meta.round ? guestRaw : defaultProgress(meta.round)

  return {
    code: meta.code,
    status: meta.status,
    round: meta.round,
    winnerName: meta.winnerName,
    host: {
      id: meta.hostId,
      name: meta.hostName,
      avatar: meta.hostAvatar ?? 'naruto',
      currentLevel: hostProg.currentLevel,
      matchedPairs: hostProg.matchedPairs,
      totalPairs: hostProg.totalPairs,
      score: hostProg.score,
      moves: hostProg.moves,
      finishedAllLevels: hostProg.finishedAllLevels,
    },
    guest: meta.guestId
      ? {
          id: meta.guestId,
          name: meta.guestName ?? 'Rival',
          avatar: meta.guestAvatar ?? 'sasuke',
          currentLevel: guestProg.currentLevel,
          matchedPairs: guestProg.matchedPairs,
          totalPairs: guestProg.totalPairs,
          score: guestProg.score,
          moves: guestProg.moves,
          finishedAllLevels: guestProg.finishedAllLevels,
        }
      : null,
    hostOnline,
    guestOnline,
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

    const meta = await cacheGet<RoomMeta>(metaKey(code))
    if (!meta) {
      return Response.json(
        { error: 'Room not found.' },
        { status: 404, headers: NO_STORE_HEADERS },
      )
    }

    if (playerId && (meta.hostId === playerId || meta.guestId === playerId)) {
      await touchHeartbeat(code, playerId)
    }

    const room = await buildSnapshot(meta)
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

    const now = Date.now()
    await touchHeartbeat(code, playerId)

    if (action === 'join') {
      const playerName = sanitizePlayerName(body.playerName, 'Shinobi')
      const playerAvatar = sanitizeAvatar(body.avatar, 'naruto')
      const existing = await cacheGet<RoomMeta>(metaKey(code))

      if (!existing || now - existing.updatedAt > 25 * 60 * 1000) {
        const fresh: RoomMeta = {
          code,
          hostId: playerId,
          hostName: playerName,
          hostAvatar: playerAvatar,
          guestId: null,
          guestName: null,
          guestAvatar: 'sasuke',
          status: 'waiting',
          round: 0,
          winnerName: null,
          updatedAt: now,
        }
        await Promise.all([
          cacheSet(metaKey(code), fresh),
          cacheSet(progressKey(code, playerId), defaultProgress(0)),
        ])
        const room = await buildSnapshot(fresh)
        return Response.json({ role: 'host', room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      if (existing.hostId === playerId) {
        const updated: RoomMeta = {
          ...existing,
          hostName: playerName,
          hostAvatar: playerAvatar,
          updatedAt: now,
        }
        await cacheSet(metaKey(code), updated)
        const room = await buildSnapshot(updated)
        return Response.json({ role: 'host', room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      if (existing.guestId === playerId) {
        const updated: RoomMeta = {
          ...existing,
          guestName: playerName,
          guestAvatar: playerAvatar,
          updatedAt: now,
        }
        await cacheSet(metaKey(code), updated)
        const room = await buildSnapshot(updated)
        return Response.json({ role: 'guest', room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      if (!existing.guestId) {
        const updated: RoomMeta = {
          ...existing,
          guestId: playerId,
          guestName: playerName,
          guestAvatar: sanitizeAvatar(body.avatar, 'sasuke'),
          status: 'connected',
          updatedAt: now,
        }
        await Promise.all([
          cacheSet(metaKey(code), updated),
          cacheSet(progressKey(code, playerId), defaultProgress(updated.round)),
        ])
        const room = await buildSnapshot(updated)
        return Response.json({ role: 'guest', room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      return Response.json(
        { error: 'This room already has 2 shinobi. Create a new scroll code!' },
        { status: 409, headers: NO_STORE_HEADERS },
      )
    }

    const meta = await cacheGet<RoomMeta>(metaKey(code))
    if (!meta) {
      return Response.json(
        { error: 'Room expired or not found.' },
        { status: 404, headers: NO_STORE_HEADERS },
      )
    }

    const isHost = meta.hostId === playerId
    const isGuest = meta.guestId === playerId
    if (!isHost && !isGuest) {
      return Response.json(
        { error: 'You are not a member of this room.' },
        { status: 403, headers: NO_STORE_HEADERS },
      )
    }

    if (action === 'start' || action === 'rematch') {
      if (!meta.guestId) {
        return Response.json(
          { error: 'Waiting for a second shinobi to join first.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const nextRound = meta.round + 1
      const updated: RoomMeta = {
        ...meta,
        status: 'racing',
        round: nextRound,
        winnerName: null,
        updatedAt: now,
      }

      await Promise.all([
        cacheSet(metaKey(code), updated),
        cacheSet(progressKey(code, meta.hostId), defaultProgress(nextRound)),
        cacheSet(progressKey(code, meta.guestId), defaultProgress(nextRound)),
      ])

      const room = await buildSnapshot(updated)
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

      const slot: PlayerSlotProgress = {
        currentLevel,
        matchedPairs,
        totalPairs,
        score,
        moves,
        finishedAllLevels,
        round: meta.round,
      }

      await cacheSet(progressKey(code, playerId), slot)

      let latestMeta = meta
      if (finishedAllLevels && !meta.winnerName) {
        const winnerName = isHost ? meta.hostName : meta.guestName ?? 'Rival'
        latestMeta = {
          ...meta,
          status: 'finished',
          winnerName,
          updatedAt: now,
        }
        await cacheSet(metaKey(code), latestMeta)
      }

      const room = await buildSnapshot(latestMeta)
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
        id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
        fromId: playerId,
        fromName: isHost ? meta.hostName : meta.guestName ?? 'Rival',
        fromAvatar: isHost ? meta.hostAvatar ?? 'naruto' : meta.guestAvatar ?? 'sasuke',
        kind,
        value,
        createdAt: now,
      }

      await cacheSet(eventKey(code), evt, EVENT_TTL_SECONDS)
      const room = await buildSnapshot(meta)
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
