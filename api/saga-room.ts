import { getCache } from '@vercel/functions'
import type { ShinobiAvatarId } from '../src/types/game.ts'
import type {
  SagaElement,
  SagaFighter,
  SagaProfile,
  SagaTurnEvent,
} from '../src/games/shinobi-saga/types/saga.ts'
import {
  createPlayerFighter,
  isValidElement,
  resolveSagaTurn,
} from '../src/games/shinobi-saga/utils/combatEngine.ts'

const VALID_AVATARS = new Set<ShinobiAvatarId>([
  'naruto',
  'sasuke',
  'jiraiya',
  'kakashi',
  'itachi',
  'sakura',
])

const ROOM_TTL_SECONDS = 1800
const HEARTBEAT_TTL_SECONDS = 14
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

interface Versioned {
  _ts: number
}

interface SagaRoomState extends Versioned {
  code: string
  status: 'waiting' | 'battling' | 'finished'
  round: number
  turnNumber: number
  activePlayerId: string | null
  winnerId: string | null
  winnerName: string | null
  fighters: SagaFighter[]
  hostId: string
  lastEvent: SagaTurnEvent | null
}

interface Heartbeat extends Versioned {
  at: number
}

const localMirror = new Map<string, { value: Versioned; expiresAt: number }>()
let lastMono = 0
function monoNow(): number {
  const n = Date.now()
  lastMono = n > lastMono ? n : lastMono + 0.001
  return lastMono
}

function readMirror<T extends Versioned>(key: string): T | null {
  const entry = localMirror.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    localMirror.delete(key)
    return null
  }
  return entry.value as T
}

async function cacheGet<T extends Versioned>(key: string): Promise<T | null> {
  const local = readMirror<T>(key)
  try {
    const cache = getCache({ namespace: 'shinobi-saga-pvp-v1' })
    const remote = (await cache.get(key)) as T | undefined | null
    if (remote && typeof remote === 'object' && typeof remote._ts === 'number') {
      if (!local || remote._ts >= local._ts) {
        localMirror.set(key, { value: remote, expiresAt: Date.now() + ROOM_TTL_SECONDS * 1000 })
        return remote
      }
      return local
    }
  } catch {
    // Fallback for Node unit tests
  }
  return local
}

async function cacheSet<T extends Versioned>(
  key: string,
  value: T,
  ttlSeconds: number = ROOM_TTL_SECONDS,
): Promise<void> {
  localMirror.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 })
  try {
    const cache = getCache({ namespace: 'shinobi-saga-pvp-v1' })
    await cache.set(key, value, { ttl: ttlSeconds })
  } catch {
    // Mirror updated
  }
}

function sanitizeCode(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
}

function sanitizeAvatar(raw: unknown): ShinobiAvatarId {
  if (typeof raw === 'string' && VALID_AVATARS.has(raw as ShinobiAvatarId)) {
    return raw as ShinobiAvatarId
  }
  return 'naruto'
}

function sanitizeName(raw: unknown, avatar: ShinobiAvatarId): string {
  const fallback = avatar.charAt(0).toUpperCase() + avatar.slice(1)
  if (typeof raw !== 'string') return fallback
  const clean = raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16)
  return clean.length > 0 ? clean : fallback
}

function sanitizePlayerId(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
}

function makePvpFighter(params: {
  id: string
  name: string
  avatar: ShinobiAvatarId
  primaryElement: SagaElement
  secondaryElement: SagaElement
}): SagaFighter {
  const pseudoProfile: SagaProfile = {
    level: 6,
    xp: 0,
    ryo: 0,
    primaryElement: params.primaryElement,
    secondaryElement: params.secondaryElement,
    weaponUpgrade: 1,
    vesselUpgrade: 1,
    bootsUpgrade: 1,
    missionsCleared: [],
    totalWins: 0,
    pvpWins: 0,
    bestBattleScore: 0,
  }
  return createPlayerFighter({
    id: params.id,
    name: params.name,
    avatar: params.avatar,
    profile: pseudoProfile,
    balancedPvp: true,
  })
}

const kState = (c: string) => `saga:${c}:state`
const kHb = (c: string, id: string) => `saga:${c}:hb:${id}`

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE_HEADERS },
  })
}

async function buildSnapshot(state: SagaRoomState) {
  const now = Date.now()
  const hbs = await Promise.all(
    state.fighters.map((f) => cacheGet<Heartbeat>(kHb(state.code, f.id))),
  )
  return {
    code: state.code,
    status: state.status,
    round: state.round,
    turnNumber: state.turnNumber,
    activePlayerId: state.activePlayerId,
    winnerId: state.winnerId,
    winnerName: state.winnerName,
    players: state.fighters.map((f, i) => ({
      ...f,
      isHost: f.id === state.hostId,
      online: Boolean(hbs[i] && now - hbs[i]!.at <= HEARTBEAT_TTL_SECONDS * 1000),
    })),
    lastEvent: state.lastEvent,
    serverNow: now,
  }
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const code = sanitizeCode(url.searchParams.get('code'))
  const playerId = sanitizePlayerId(url.searchParams.get('playerId'))
  if (code.length < 4) return jsonRes({ error: 'Invalid room code.' }, 400)

  const state = await cacheGet<SagaRoomState>(kState(code))
  if (!state) return jsonRes({ error: 'Arena room not found.' }, 404)

  if (playerId) {
    if (!state.fighters.some((f) => f.id === playerId)) {
      return jsonRes({ error: 'Not a member of this arena.' }, 403)
    }
    await cacheSet<Heartbeat>(kHb(code, playerId), { _ts: monoNow(), at: Date.now() }, HEARTBEAT_TTL_SECONDS)
  }

  return jsonRes(await buildSnapshot(state), 200)
}

export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return jsonRes({ error: 'Invalid JSON.' }, 400)
  }

  const action = typeof body.action === 'string' ? body.action : ''
  const code = sanitizeCode(body.code)
  if (code.length < 4) return jsonRes({ error: 'Invalid room code.' }, 400)

  const now = Date.now()

  if (action === 'create') {
    const avatar = sanitizeAvatar(body.avatar)
    const name = sanitizeName(body.name, avatar)
    const primary: SagaElement = isValidElement(body.primaryElement) ? body.primaryElement : 'fire'
    const secondary: SagaElement = isValidElement(body.secondaryElement)
      ? body.secondaryElement
      : 'lightning'
    const playerId = sanitizePlayerId(body.playerId) || `saga_${Math.floor(monoNow())}`

    const hostFighter = makePvpFighter({
      id: playerId,
      name,
      avatar,
      primaryElement: primary,
      secondaryElement: secondary,
    })

    const state: SagaRoomState = {
      _ts: monoNow(),
      code,
      status: 'waiting',
      round: 1,
      turnNumber: 1,
      activePlayerId: null,
      winnerId: null,
      winnerName: null,
      fighters: [hostFighter],
      hostId: playerId,
      lastEvent: null,
    }

    await Promise.all([
      cacheSet(kState(code), state),
      cacheSet<Heartbeat>(kHb(code, playerId), { _ts: monoNow(), at: now }, HEARTBEAT_TTL_SECONDS),
    ])

    return jsonRes({ playerId, room: await buildSnapshot(state) }, 200)
  }

  const state = await cacheGet<SagaRoomState>(kState(code))
  if (!state) return jsonRes({ error: 'Arena room not found.' }, 404)

  if (action === 'join') {
    const avatar = sanitizeAvatar(body.avatar)
    const name = sanitizeName(body.name, avatar)
    const primary: SagaElement = isValidElement(body.primaryElement) ? body.primaryElement : 'wind'
    const secondary: SagaElement = isValidElement(body.secondaryElement)
      ? body.secondaryElement
      : 'water'
    const requestedId = sanitizePlayerId(body.playerId)

    if (requestedId) {
      const idx = state.fighters.findIndex((f) => f.id === requestedId)
      if (idx !== -1) {
        await cacheSet<Heartbeat>(kHb(code, requestedId), { _ts: monoNow(), at: now }, HEARTBEAT_TTL_SECONDS)
        return jsonRes({ playerId: requestedId, room: await buildSnapshot(state) }, 200)
      }
    }

    if (state.fighters.length >= 2) {
      return jsonRes({ error: 'Arena is full (1v1 PvP).' }, 409)
    }

    const playerId = requestedId || `saga_p2_${Math.floor(monoNow())}`
    const guestFighter = makePvpFighter({
      id: playerId,
      name,
      avatar,
      primaryElement: primary,
      secondaryElement: secondary,
    })

    const nextState: SagaRoomState = {
      ...state,
      _ts: monoNow(),
      fighters: [...state.fighters, guestFighter],
    }

    await Promise.all([
      cacheSet(kState(code), nextState),
      cacheSet<Heartbeat>(kHb(code, playerId), { _ts: monoNow(), at: now }, HEARTBEAT_TTL_SECONDS),
    ])

    return jsonRes({ playerId, room: await buildSnapshot(nextState) }, 200)
  }

  // Remaining actions require membership
  const playerId = sanitizePlayerId(body.playerId)
  const myIdx = state.fighters.findIndex((f) => f.id === playerId)
  if (myIdx === -1) return jsonRes({ error: 'Not a member of this arena.' }, 403)

  if (action === 'leave') {
    const remaining = state.fighters.filter((f) => f.id !== playerId)
    const nextState: SagaRoomState = {
      ...state,
      _ts: monoNow(),
      fighters: remaining,
      hostId: remaining[0]?.id ?? state.hostId,
      status: remaining.length < 2 ? 'waiting' : state.status,
      activePlayerId: null,
    }
    await cacheSet(kState(code), nextState)
    return jsonRes({ ok: true, room: await buildSnapshot(nextState) }, 200)
  }

  if (action === 'start' || action === 'rematch') {
    if (playerId !== state.hostId) {
      return jsonRes({ error: 'Only host can start the duel.' }, 403)
    }
    if (state.fighters.length < 2) {
      return jsonRes({ error: 'Waiting for opponent to join.' }, 400)
    }

    const resetFighters = state.fighters.map((f) =>
      makePvpFighter({
        id: f.id,
        name: f.name,
        avatar: f.avatar,
        primaryElement: f.primaryElement,
        secondaryElement: f.secondaryElement,
      }),
    )

    const nextRound = action === 'rematch' ? state.round + 1 : state.round
    const firstActor = nextRound % 2 === 1 ? resetFighters[0].id : resetFighters[1].id

    const nextState: SagaRoomState = {
      ...state,
      _ts: monoNow(),
      status: 'battling',
      round: nextRound,
      turnNumber: 1,
      activePlayerId: firstActor,
      winnerId: null,
      winnerName: null,
      fighters: resetFighters,
      lastEvent: null,
    }

    await cacheSet(kState(code), nextState)
    return jsonRes({ ok: true, room: await buildSnapshot(nextState) }, 200)
  }

  if (action === 'act') {
    if (state.status !== 'battling') {
      return jsonRes({ error: 'Duel is not active.' }, 400)
    }
    if (state.activePlayerId !== playerId) {
      return jsonRes({ error: 'Not your turn.' }, 409)
    }
    const moveId = typeof body.moveId === 'string' ? body.moveId.trim() : 'attack'
    const oppIdx = myIdx === 0 ? 1 : 0
    const actor = state.fighters[myIdx]
    const target = state.fighters[oppIdx]

    const resolved = resolveSagaTurn({
      actor,
      target,
      moveId,
      eventId: `pvp_${state.round}_${state.turnNumber}_${Math.floor(monoNow())}`,
    })

    const updatedFighters = [...state.fighters]
    updatedFighters[myIdx] = resolved.actor
    updatedFighters[oppIdx] = resolved.target

    let nextStatus: SagaRoomState['status'] = 'battling'
    let winnerId: string | null = null
    let winnerName: string | null = null
    let nextActive: string | null = resolved.target.id

    if (resolved.target.hp <= 0) {
      nextStatus = 'finished'
      winnerId = resolved.actor.id
      winnerName = resolved.actor.name
      nextActive = null
    } else if (resolved.actor.hp <= 0) {
      nextStatus = 'finished'
      winnerId = resolved.target.id
      winnerName = resolved.target.name
      nextActive = null
    }

    const nextState: SagaRoomState = {
      ...state,
      _ts: monoNow(),
      status: nextStatus,
      turnNumber: state.turnNumber + 1,
      activePlayerId: nextActive,
      winnerId,
      winnerName,
      fighters: updatedFighters,
      lastEvent: resolved.event,
    }

    await Promise.all([
      cacheSet(kState(code), nextState),
      cacheSet<Heartbeat>(kHb(code, playerId), { _ts: monoNow(), at: now }, HEARTBEAT_TTL_SECONDS),
    ])

    return jsonRes({ ok: true, room: await buildSnapshot(nextState) }, 200)
  }

  return jsonRes({ error: 'Unknown action.' }, 400)
}

export function __clearSagaRoomMirrorForTests(): void {
  localMirror.clear()
}
