import { getCache } from '@vercel/functions'

type ReflexDifficulty = 'easy' | 'medium' | 'hard'
type ReflexSkillType = 'smoke' | 'trap'
type ShinobiAvatarId = 'naruto' | 'sasuke' | 'jiraiya' | 'kakashi' | 'itachi' | 'sakura'

const VALID_DIFFICULTIES = new Set<ReflexDifficulty>(['easy', 'medium', 'hard'])
const VALID_SKILLS = new Set<ReflexSkillType>(['smoke', 'trap'])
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
const HEARTBEAT_TTL_SECONDS = 12
const COUNTDOWN_MS = 3500
const ROUND_DURATION_MS = 30_000
const SMOKE_MS = 2000
const TRAP_MS = 3000
const SKILL_COOLDOWN_MS = 6000
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

interface Versioned {
  _ts: number
}

interface ReflexMeta extends Versioned {
  code: string
  status: 'waiting' | 'countdown' | 'playing' | 'finished'
  round: number
  difficulty: ReflexDifficulty
  roundSeed: number
  countdownEndsAt: number | null
  startedAt: number | null
  endsAt: number | null
  createdAt: number
}

interface ReflexSlot extends Versioned {
  active: boolean
  id: string
  name: string
  avatar: ShinobiAvatarId
  joinedAt: number
}

interface ReflexProgress extends Versioned {
  round: number
  score: number
  hits: number
  misses: number
  decoyHits: number
  streak: number
  bestStreak: number
  avgReactionMs: number
  accuracy: number
  finished: boolean
}

interface ReflexSkillState extends Versioned {
  round: number
  usedCount: number
  bonusClaimed: boolean
  cooldownUntil: number
}

interface ReflexEffectState extends Versioned {
  round: number
  smokeUntil: number
  trapUntil: number
}

interface ReflexEvent extends Versioned {
  id: string
  fromId: string
  fromName: string
  fromAvatar: ShinobiAvatarId
  skill: ReflexSkillType
  createdAt: number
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
    const cache = getCache({ namespace: 'shinobi-reflex-rooms-v1' })
    const remote = (await cache.get(key)) as T | undefined | null
    if (remote && typeof remote === 'object' && typeof remote._ts === 'number') {
      if (!local || remote._ts >= local._ts) {
        localMirror.set(key, { value: remote, expiresAt: Date.now() + ROOM_TTL_SECONDS * 1000 })
        return remote
      }
      return local
    }
  } catch {
    // Node tests / offline fallback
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
    const cache = getCache({ namespace: 'shinobi-reflex-rooms-v1' })
    await cache.set(key, value, { ttl: ttlSeconds })
  } catch {
    // Already updated local mirror.
  }
}

function sanitizeCode(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
}

function sanitizeName(raw: unknown, fallbackAvatar: ShinobiAvatarId): string {
  const fallback = fallbackAvatar.charAt(0).toUpperCase() + fallbackAvatar.slice(1)
  if (typeof raw !== 'string') return fallback
  const clean = raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16)
  return clean.length > 0 ? clean : fallback
}

function sanitizeAvatar(raw: unknown): ShinobiAvatarId {
  if (typeof raw === 'string' && VALID_AVATARS.has(raw as ShinobiAvatarId)) {
    return raw as ShinobiAvatarId
  }
  return 'naruto'
}

function sanitizeDifficulty(raw: unknown): ReflexDifficulty {
  if (typeof raw === 'string' && VALID_DIFFICULTIES.has(raw as ReflexDifficulty)) {
    return raw as ReflexDifficulty
  }
  return 'medium'
}

function sanitizePlayerId(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
}

const kMeta = (c: string) => `rfx:${c}:meta`
const kSlot = (c: string, i: number) => `rfx:${c}:slot:${i}`
const kProg = (c: string, id: string) => `rfx:${c}:prog:${id}`
const kSkill = (c: string, id: string) => `rfx:${c}:sk:${id}`
const kFx = (c: string, id: string) => `rfx:${c}:fx:${id}`
const kHb = (c: string, id: string) => `rfx:${c}:hb:${id}`
const kEv = (c: string) => `rfx:${c}:ev`

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...NO_STORE_HEADERS },
  })
}

async function loadActiveSlots(code: string): Promise<{ idx: number; slot: ReflexSlot }[]> {
  const slots = await Promise.all(SLOT_INDICES.map((i) => cacheGet<ReflexSlot>(kSlot(code, i))))
  const active: { idx: number; slot: ReflexSlot }[] = []
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]
    if (s && s.active) active.push({ idx: i, slot: s })
  }
  active.sort((a, b) => a.slot.joinedAt - b.slot.joinedAt)
  return active
}

function computeSkillCharges(skill: ReflexSkillState | null, prog: ReflexProgress | null, round: number): number {
  const used = skill && skill.round === round ? skill.usedCount : 0
  const bestStreak = prog && prog.round === round ? prog.bestStreak : 0
  const earned = 1 + (bestStreak >= 10 ? 1 : 0) + (bestStreak >= 20 ? 1 : 0)
  return Math.max(0, earned - used)
}

async function buildSnapshot(code: string) {
  const meta = await cacheGet<ReflexMeta>(kMeta(code))
  if (!meta) return null

  const now = Date.now()
  let status = meta.status
  if (status === 'countdown' && meta.countdownEndsAt && now >= meta.countdownEndsAt) {
    status = 'playing'
  }
  if (status === 'playing' && meta.endsAt && now >= meta.endsAt) {
    status = 'finished'
  }

  const activeSlots = await loadActiveSlots(code)
  const hostId = activeSlots[0]?.slot.id ?? null

  const [progs, skills, fxs, hbs, ev] = await Promise.all([
    Promise.all(activeSlots.map((a) => cacheGet<ReflexProgress>(kProg(code, a.slot.id)))),
    Promise.all(activeSlots.map((a) => cacheGet<ReflexSkillState>(kSkill(code, a.slot.id)))),
    Promise.all(activeSlots.map((a) => cacheGet<ReflexEffectState>(kFx(code, a.slot.id)))),
    Promise.all(activeSlots.map((a) => cacheGet<Heartbeat>(kHb(code, a.slot.id)))),
    cacheGet<ReflexEvent>(kEv(code)),
  ])

  const players = activeSlots.map(({ slot }, i) => {
    const p = progs[i] && progs[i]!.round === meta.round ? progs[i]! : null
    const sk = skills[i] && skills[i]!.round === meta.round ? skills[i]! : null
    const fx = fxs[i] && fxs[i]!.round === meta.round ? fxs[i]! : null
    const hb = hbs[i]
    return {
      id: slot.id,
      name: slot.name,
      avatar: slot.avatar,
      isHost: slot.id === hostId,
      online: Boolean(hb && now - hb.at <= HEARTBEAT_TTL_SECONDS * 1000),
      score: p?.score ?? 0,
      hits: p?.hits ?? 0,
      misses: p?.misses ?? 0,
      decoyHits: p?.decoyHits ?? 0,
      streak: p?.streak ?? 0,
      bestStreak: p?.bestStreak ?? 0,
      avgReactionMs: p?.avgReactionMs ?? 0,
      accuracy: p?.accuracy ?? 100,
      finished: status === 'finished' || Boolean(p?.finished),
      rank: null as number | null,
      skillCharges: computeSkillCharges(sk, p, meta.round),
      skillCooldownUntil: sk?.cooldownUntil ?? 0,
      smokeUntil: fx?.smokeUntil ?? 0,
      trapUntil: fx?.trapUntil ?? 0,
    }
  })

  // Rank players whenever playing or finished
  if (status === 'playing' || status === 'finished') {
    const ranked = [...players].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      const aMs = a.avgReactionMs > 0 ? a.avgReactionMs : 9999
      const bMs = b.avgReactionMs > 0 ? b.avgReactionMs : 9999
      if (aMs !== bMs) return aMs - bMs
      return b.hits - a.hits
    })
    ranked.forEach((pl, idx) => {
      pl.rank = idx + 1
    })
  }

  return {
    code: meta.code,
    status,
    round: meta.round,
    maxPlayers: MAX_PLAYERS,
    difficulty: meta.difficulty,
    durationMs: ROUND_DURATION_MS,
    roundSeed: meta.roundSeed,
    countdownEndsAt: meta.countdownEndsAt,
    startedAt: meta.startedAt,
    endsAt: meta.endsAt,
    serverNow: now,
    players,
    lastEvent: ev && now - ev.createdAt <= 15_000 ? ev : null,
  }
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const code = sanitizeCode(url.searchParams.get('code'))
  const playerId = sanitizePlayerId(url.searchParams.get('playerId'))
  if (code.length < 4) return jsonRes({ error: 'Invalid room code.' }, 400)

  const snap = await buildSnapshot(code)
  if (!snap) return jsonRes({ error: 'Room not found.' }, 404)

  if (playerId) {
    const isMember = snap.players.some((p) => p.id === playerId)
    if (!isMember) return jsonRes({ error: 'Player is not a member of this room.' }, 403)
    await cacheSet<Heartbeat>(kHb(code, playerId), { _ts: monoNow(), at: Date.now() }, HEARTBEAT_TTL_SECONDS)
    const me = snap.players.find((p) => p.id === playerId)
    if (me) me.online = true
  }

  return jsonRes(snap, 200)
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
    const difficulty = sanitizeDifficulty(body.difficulty)
    const playerId = sanitizePlayerId(body.playerId) || `rfx_${Math.floor(monoNow())}`

    const meta: ReflexMeta = {
      _ts: monoNow(),
      code,
      status: 'waiting',
      round: 1,
      difficulty,
      roundSeed: Math.floor(Math.random() * 1_000_000_000) + 1,
      countdownEndsAt: null,
      startedAt: null,
      endsAt: null,
      createdAt: now,
    }
    const slot0: ReflexSlot = {
      _ts: monoNow(),
      active: true,
      id: playerId,
      name,
      avatar,
      joinedAt: monoNow(),
    }

    await Promise.all([
      cacheSet(kMeta(code), meta),
      cacheSet(kSlot(code, 0), slot0),
      ...SLOT_INDICES.slice(1).map((i) =>
        cacheSet<ReflexSlot>(kSlot(code, i), {
          _ts: monoNow(),
          active: false,
          id: '',
          name: '',
          avatar: 'naruto',
          joinedAt: 0,
        }),
      ),
      cacheSet<Heartbeat>(kHb(code, playerId), { _ts: monoNow(), at: now }, HEARTBEAT_TTL_SECONDS),
    ])

    const room = await buildSnapshot(code)
    return jsonRes({ playerId, room }, 200)
  }

  if (action === 'join') {
    const meta = await cacheGet<ReflexMeta>(kMeta(code))
    if (!meta) return jsonRes({ error: 'Room not found.' }, 404)

    const avatar = sanitizeAvatar(body.avatar)
    const name = sanitizeName(body.name, avatar)
    const requestedId = sanitizePlayerId(body.playerId)
    const slots = await Promise.all(SLOT_INDICES.map((i) => cacheGet<ReflexSlot>(kSlot(code, i))))

    // Reconnect existing member
    if (requestedId) {
      const existingIdx = slots.findIndex((s) => s?.active && s.id === requestedId)
      if (existingIdx !== -1) {
        const updated: ReflexSlot = { ...slots[existingIdx]!, _ts: monoNow(), name, avatar }
        await Promise.all([
          cacheSet(kSlot(code, existingIdx), updated),
          cacheSet<Heartbeat>(kHb(code, requestedId), { _ts: monoNow(), at: now }, HEARTBEAT_TTL_SECONDS),
        ])
        return jsonRes({ playerId: requestedId, room: await buildSnapshot(code) }, 200)
      }
    }

    const openIdx = slots.findIndex((s) => !s || !s.active)
    if (openIdx === -1) {
      return jsonRes({ error: `Room is full (max ${MAX_PLAYERS} players).` }, 409)
    }

    const playerId = requestedId || `rfx_${openIdx}_${Math.floor(monoNow())}`
    const newSlot: ReflexSlot = {
      _ts: monoNow(),
      active: true,
      id: playerId,
      name,
      avatar,
      joinedAt: monoNow(),
    }
    await Promise.all([
      cacheSet(kSlot(code, openIdx), newSlot),
      cacheSet<Heartbeat>(kHb(code, playerId), { _ts: monoNow(), at: now }, HEARTBEAT_TTL_SECONDS),
    ])

    return jsonRes({ playerId, room: await buildSnapshot(code) }, 200)
  }

  // Remaining actions require valid room + membership
  const meta = await cacheGet<ReflexMeta>(kMeta(code))
  if (!meta) return jsonRes({ error: 'Room not found.' }, 404)

  const playerId = sanitizePlayerId(body.playerId)
  const activeSlots = await loadActiveSlots(code)
  const member = activeSlots.find((a) => a.slot.id === playerId)
  if (!member) return jsonRes({ error: 'Player is not in this room.' }, 403)
  const isHost = activeSlots[0]?.slot.id === playerId

  if (action === 'leave') {
    await cacheSet<ReflexSlot>(kSlot(code, member.idx), {
      ...member.slot,
      _ts: monoNow(),
      active: false,
    })
    return jsonRes({ ok: true, room: await buildSnapshot(code) }, 200)
  }

  if (action === 'config') {
    if (!isHost) return jsonRes({ error: 'Only host can change difficulty.' }, 403)
    const nextDiff = sanitizeDifficulty(body.difficulty)
    await cacheSet<ReflexMeta>(kMeta(code), { ...meta, _ts: monoNow(), difficulty: nextDiff })
    return jsonRes({ ok: true, room: await buildSnapshot(code) }, 200)
  }

  if (action === 'start' || action === 'rematch') {
    if (!isHost) return jsonRes({ error: 'Only host can start the duel.' }, 403)
    if (activeSlots.length < 2) {
      return jsonRes({ error: 'Need at least 2 players to start.' }, 400)
    }
    const nextRound = action === 'rematch' ? meta.round + 1 : meta.round
    const countdownEndsAt = now + COUNTDOWN_MS
    const nextMeta: ReflexMeta = {
      ...meta,
      _ts: monoNow(),
      status: 'countdown',
      round: nextRound,
      roundSeed: Math.floor(Math.random() * 1_000_000_000) + 1,
      countdownEndsAt,
      startedAt: countdownEndsAt,
      endsAt: countdownEndsAt + ROUND_DURATION_MS,
    }
    await cacheSet(kMeta(code), nextMeta)
    return jsonRes({ ok: true, room: await buildSnapshot(code) }, 200)
  }

  if (action === 'progress') {
    const score = Math.max(0, Math.min(60_000, Math.round(Number(body.score) || 0)))
    const hits = Math.max(0, Math.min(250, Math.round(Number(body.hits) || 0)))
    const misses = Math.max(0, Math.min(250, Math.round(Number(body.misses) || 0)))
    const decoyHits = Math.max(0, Math.min(100, Math.round(Number(body.decoyHits) || 0)))
    const streak = Math.max(0, Math.min(250, Math.round(Number(body.streak) || 0)))
    const bestStreak = Math.max(streak, Math.min(250, Math.round(Number(body.bestStreak) || 0)))
    const avgReactionMs = Math.max(0, Math.min(5000, Math.round(Number(body.avgReactionMs) || 0)))
    const accuracy = Math.max(0, Math.min(100, Math.round(Number(body.accuracy) || 100)))
    const finished = Boolean(body.finished)

    await Promise.all([
      cacheSet<ReflexProgress>(kProg(code, playerId), {
        _ts: monoNow(),
        round: meta.round,
        score,
        hits,
        misses,
        decoyHits,
        streak,
        bestStreak,
        avgReactionMs,
        accuracy,
        finished,
      }),
      cacheSet<Heartbeat>(kHb(code, playerId), { _ts: monoNow(), at: now }, HEARTBEAT_TTL_SECONDS),
    ])

    return jsonRes({ ok: true, room: await buildSnapshot(code) }, 200)
  }

  if (action === 'skill') {
    const skill = body.skill as ReflexSkillType
    if (!VALID_SKILLS.has(skill)) return jsonRes({ error: 'Invalid skill.' }, 400)
    if (!meta.startedAt || now < meta.startedAt || (meta.endsAt && now >= meta.endsAt)) {
      return jsonRes({ error: 'Skills can only be used during active duel.' }, 400)
    }

    const [curSk, curProg] = await Promise.all([
      cacheGet<ReflexSkillState>(kSkill(code, playerId)),
      cacheGet<ReflexProgress>(kProg(code, playerId)),
    ])

    const charges = computeSkillCharges(curSk, curProg, meta.round)
    const cooldownUntil = curSk && curSk.round === meta.round ? curSk.cooldownUntil : 0
    if (charges <= 0) return jsonRes({ error: 'No skill charges left.' }, 400)
    if (now < cooldownUntil) return jsonRes({ error: 'Skill cooling down.' }, 429)

    const nextSk: ReflexSkillState = {
      _ts: monoNow(),
      round: meta.round,
      usedCount: (curSk && curSk.round === meta.round ? curSk.usedCount : 0) + 1,
      bonusClaimed: true,
      cooldownUntil: now + SKILL_COOLDOWN_MS,
    }

    // Apply effect to every rival in the room
    const rivals = activeSlots.filter((a) => a.slot.id !== playerId)
    const rivalFxUpdates = rivals.map(async ({ slot }) => {
      const existing = await cacheGet<ReflexEffectState>(kFx(code, slot.id))
      const base =
        existing && existing.round === meta.round
          ? existing
          : { _ts: monoNow(), round: meta.round, smokeUntil: 0, trapUntil: 0 }
      const nextFx: ReflexEffectState = {
        ...base,
        _ts: monoNow(),
        smokeUntil: skill === 'smoke' ? Math.max(base.smokeUntil, now + SMOKE_MS) : base.smokeUntil,
        trapUntil: skill === 'trap' ? Math.max(base.trapUntil, now + TRAP_MS) : base.trapUntil,
      }
      await cacheSet(kFx(code, slot.id), nextFx)
    })

    const event: ReflexEvent = {
      _ts: monoNow(),
      id: `ev_${Math.floor(monoNow())}`,
      fromId: playerId,
      fromName: member.slot.name,
      fromAvatar: member.slot.avatar,
      skill,
      createdAt: now,
    }

    await Promise.all([
      cacheSet(kSkill(code, playerId), nextSk),
      cacheSet(kEv(code), event, 30),
      ...rivalFxUpdates,
    ])

    return jsonRes({ ok: true, room: await buildSnapshot(code) }, 200)
  }

  return jsonRes({ error: 'Unknown action.' }, 400)
}

export function __clearReflexRoomMirrorForTests(): void {
  localMirror.clear()
}
