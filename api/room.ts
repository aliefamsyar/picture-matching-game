import { getCache } from '@vercel/functions'

type MultiplayerLevel = 1 | 2 | 3 | 4

interface PlayerSlotProgress {
  currentLevel: MultiplayerLevel
  matchedPairs: number
  totalPairs: number
  score: number
  moves: number
  finishedAllLevels: boolean
  round: number
}

interface RoomMeta {
  code: string
  hostId: string
  hostName: string
  guestId: string | null
  guestName: string | null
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
    currentLevel: MultiplayerLevel
    matchedPairs: number
    totalPairs: number
    score: number
    moves: number
    finishedAllLevels: boolean
  } | null
}

const ROOM_TTL_SECONDS = 1800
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

async function cacheSet(key: string, value: unknown): Promise<void> {
  try {
    const cache = getCache({ namespace: 'shinobimatch-rooms' })
    await cache.set(key, value, { ttl: ROOM_TTL_SECONDS })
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

async function buildSnapshot(meta: RoomMeta): Promise<RoomSnapshot> {
  const [hostRaw, guestRaw] = await Promise.all([
    cacheGet<PlayerSlotProgress>(progressKey(meta.code, meta.hostId)),
    meta.guestId
      ? cacheGet<PlayerSlotProgress>(progressKey(meta.code, meta.guestId))
      : Promise.resolve(null),
  ])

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
          currentLevel: guestProg.currentLevel,
          matchedPairs: guestProg.matchedPairs,
          totalPairs: guestProg.totalPairs,
          score: guestProg.score,
          moves: guestProg.moves,
          finishedAllLevels: guestProg.finishedAllLevels,
        }
      : null,
  }
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const code = sanitizeCode(url.searchParams.get('code'))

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

    if (action === 'join') {
      const playerName = sanitizePlayerName(body.playerName, 'Shinobi')
      const existing = await cacheGet<RoomMeta>(metaKey(code))

      // Create fresh room if none exists or previous room expired (>25 min idle)
      if (!existing || now - existing.updatedAt > 25 * 60 * 1000) {
        const fresh: RoomMeta = {
          code,
          hostId: playerId,
          hostName: playerName,
          guestId: null,
          guestName: null,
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

      // Host re-joining their own room
      if (existing.hostId === playerId) {
        const updated: RoomMeta = { ...existing, hostName: playerName, updatedAt: now }
        await cacheSet(metaKey(code), updated)
        const room = await buildSnapshot(updated)
        return Response.json({ role: 'host', room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      // Guest re-joining their own seat
      if (existing.guestId === playerId) {
        const updated: RoomMeta = { ...existing, guestName: playerName, updatedAt: now }
        await cacheSet(metaKey(code), updated)
        const room = await buildSnapshot(updated)
        return Response.json({ role: 'guest', room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      // Second player joins open guest slot
      if (!existing.guestId) {
        const updated: RoomMeta = {
          ...existing,
          guestId: playerId,
          guestName: playerName,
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

    const isMember = meta.hostId === playerId || meta.guestId === playerId
    if (!isMember) {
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
        const winnerName = meta.hostId === playerId ? meta.hostName : meta.guestName ?? 'Rival'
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
