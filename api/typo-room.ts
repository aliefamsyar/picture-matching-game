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

type TypoSkillId = 'blind' | 'tsukuyomi' | 'freeze' | 'clone'

interface PlayerSkillState extends VersionedRecord {
  uses: number
  cooldownUntil: number
}

interface PlayerEffects extends VersionedRecord {
  blindUntil: number
  blindBy: string | null
  tsukuyomiUntil: number
  tsukuyomiBy: string | null
  freezeUntil: number
  freezeBy: string | null
  shieldUntil: number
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
  blindedUntil: number | null
  blindedBy: string | null
  tsukuyomiUntil: number | null
  tsukuyomiBy: string | null
  frozenUntil: number | null
  frozenBy: string | null
  shieldUntil: number | null
  skillCharges: number
  skillCooldownUntil: number | null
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

const MAX_PLAYERS = 6
const SLOT_INDICES = [0, 1, 2, 3, 4, 5] as const
const MIN_PLAYERS_TO_START = 2
const COUNTDOWN_MS = 3500
const BLIND_DURATION_MS = 2000
const TSUKUYOMI_DURATION_MS = 2500
const FREEZE_DURATION_MS = 1500
const SHIELD_DURATION_MS = 3000
const CLONE_BONUS_CHARS = 10
const SKILL_COOLDOWN_MS = 5000
const MAX_SKILL_USES = 3
const ROOM_TTL_SECONDS = 1800
const HEARTBEAT_TTL_SECONDS = 12
const EFFECT_TTL_SECONDS = 20
const VALID_SKILLS = new Set<TypoSkillId>(['blind', 'tsukuyomi', 'freeze', 'clone'])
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
  // SHINOBI
  { id: 'shinobi-easy-1', category: 'shinobi', difficulty: 'easy', title: 'Silent Footsteps', text: 'A true shinobi moves across rooftops without making a single sound beneath the pale moon.' },
  { id: 'shinobi-easy-2', category: 'shinobi', difficulty: 'easy', title: 'Kunai Focus', text: 'Steady breathing and sharp eyes turn every kunai throw into a clean strike on target.' },
  { id: 'shinobi-easy-3', category: 'shinobi', difficulty: 'easy', title: 'Hidden Mist', text: 'Cold mist rolls across the quiet valley as two ninja vanish behind tall bamboo stalks.' },
  { id: 'shinobi-easy-4', category: 'shinobi', difficulty: 'easy', title: 'Smoke Bomb Escape', text: 'A sudden flash of silver smoke hides every trail before the guards can turn around.' },
  { id: 'shinobi-medium-1', category: 'shinobi', difficulty: 'medium', title: 'Shadow Clone Discipline', text: 'Mastering the shadow clone technique requires balance, patience, and exact chakra control. When your mind stays calm under pressure, even the fastest rival cannot break your rhythm.' },
  { id: 'shinobi-medium-2', category: 'shinobi', difficulty: 'medium', title: 'Scroll of the Hidden Leaf', text: 'Every ninja carries a secret scroll filled with hand seals, escape routes, and field notes. Speed matters in combat, yet one careless error can reveal your hiding spot in an instant.' },
  { id: 'shinobi-medium-3', category: 'shinobi', difficulty: 'medium', title: 'Chunin Forest Sprint', text: 'Six young shinobi leaped from branch to branch across the towering cedar canopy with sealed scrolls tucked inside their vests. Only the squad with steady nerves and sharp reflexes reaches the central tower first.' },
  { id: 'shinobi-hard-1', category: 'shinobi', difficulty: 'hard', title: 'Midnight Infiltration', text: 'Beneath the crimson moonlight, four elite shinobi raced along the cedar ridge toward the fortress gate. Each warrior balanced raw velocity against razor-sharp accuracy: one slipped boot on wet slate would trigger the perimeter bells, alert the samurai watchtower, and turn a silent mission into a fierce battle.' },
  { id: 'shinobi-hard-2', category: 'shinobi', difficulty: 'hard', title: 'Path of the Kage', text: 'Becoming a village leader is never decided by brute strength alone. True mastery comes from thousands of quiet training hours, disciplined focus during chaos, and unwavering loyalty to your squad. When the countdown hits zero, breathe once, lock your gaze ahead, and let every keystroke strike like lightning.' },
  { id: 'shinobi-hard-3', category: 'shinobi', difficulty: 'hard', title: 'Illusion of the Crimson Moon', text: 'When a master of illusion weaves chakra into the night air, familiar rooftops twist like smoke and rivals lose sight of the path ahead for precious seconds. Elite shinobi never panic when vision fades; they trust muscle memory, keep their cadence unbroken, and surge past the fog before the spell dissolves.' },
  // ANIME
  { id: 'anime-easy-1', category: 'anime', difficulty: 'easy', title: 'Opening Arc', text: 'Every legendary anime rival starts as an underdog who refuses to quit after defeat.' },
  { id: 'anime-easy-2', category: 'anime', difficulty: 'easy', title: 'Tournament Finals', text: 'The stadium falls silent as two fighters power up before the final round begins.' },
  { id: 'anime-easy-3', category: 'anime', difficulty: 'easy', title: 'Ramen Reward', text: 'After a tough training arc, nothing beats a steaming bowl of pork ramen with friends.' },
  { id: 'anime-easy-4', category: 'anime', difficulty: 'easy', title: 'Final Technique', text: 'Sparks dance along the blade as the hero calls out one last signature technique.' },
  { id: 'anime-medium-1', category: 'anime', difficulty: 'medium', title: 'Spirit of Shonen', text: 'Classic shonen tournaments prove that grit and clever strategy beat raw talent every time. When the theme song swells in the background, heroes push past exhaustion to unlock a brand new move.' },
  { id: 'anime-medium-2', category: 'anime', difficulty: 'medium', title: 'Sakura Petals at Dusk', text: 'Across rooftop duels and midnight ramen stands, anime storytelling turns small moments of friendship into unforgettable memories that stay with viewers long after the final credits roll.' },
  { id: 'anime-medium-3', category: 'anime', difficulty: 'medium', title: 'Training Montage', text: 'From sunrise sprints up endless shrine stairs to balancing wooden poles over rushing waterfalls, classic training arcs show that greatness is built through stubborn daily effort rather than overnight luck.' },
  { id: 'anime-hard-1', category: 'anime', difficulty: 'hard', title: 'Frame by Frame Mastery', text: 'Behind every breathtaking sakuga battle sequence stands a team of key animators sketching hundreds of dynamic poses by hand. Smear frames, dramatic camera sweeps, and stark ink shadows transform ink and paper into kinetic energy that makes an entire audience hold its breath.' },
  { id: 'anime-hard-2', category: 'anime', difficulty: 'hard', title: 'Rivalry Beneath the Moon', text: 'From quiet training montages in misty mountains to high-stakes arena clashes watched by thousands, the greatest anime rivalries push both characters to evolve. Neither warrior asks for mercy; instead, each strike becomes a silent promise to meet again at full strength.' },
  { id: 'anime-hard-3', category: 'anime', difficulty: 'hard', title: 'Soundtrack of Victory', text: 'Great anime composers weave traditional bamboo flutes, booming taiko drums, and electric guitars into themes that fans recognize within three notes. The moment that melody cuts through silence during a cliffhanger duel, every viewer knows the tide of battle is about to turn.' },
  // JAPANESE CULTURE
  { id: 'jp-easy-1', category: 'japanese-culture', difficulty: 'easy', title: 'Red Torii Gate', text: 'A vermilion torii gate marks the peaceful path leading toward a quiet mountain shrine.' },
  { id: 'jp-easy-2', category: 'japanese-culture', difficulty: 'easy', title: 'Spring Hanami', text: 'Families gather beneath blooming cherry trees each spring to welcome warmer breezes.' },
  { id: 'jp-easy-3', category: 'japanese-culture', difficulty: 'easy', title: 'Bamboo Grove', text: 'Tall green bamboo stalks sway softly when mountain wind sweeps through Arashiyama.' },
  { id: 'jp-easy-4', category: 'japanese-culture', difficulty: 'easy', title: 'Origami Crane', text: 'Careful folds turn a single square sheet of bright paper into a graceful crane.' },
  { id: 'jp-medium-1', category: 'japanese-culture', difficulty: 'medium', title: 'Art of Calligraphy', text: 'Traditional brush calligraphy treats every ink stroke as a reflection of posture and clarity. Once the bamboo brush touches rice paper, there is no undo, so artists practice each line with care.' },
  { id: 'jp-medium-2', category: 'japanese-culture', difficulty: 'medium', title: 'Kyoto Lantern Alley', text: 'Wooden townhouses glow softly at dusk as paper lanterns sway along stone walkways in Kyoto. The scent of roasted green tea drifts out from quiet corners shaped by centuries of craft.' },
  { id: 'jp-medium-3', category: 'japanese-culture', difficulty: 'medium', title: 'Samurai Swordsmith', text: 'Master bladesmiths fold glowing red steel again and again over charcoal fire to remove impurities. The finished katana balances flexible strength along its spine with a razor edge built to last.' },
  { id: 'jp-hard-1', category: 'japanese-culture', difficulty: 'hard', title: 'Harmony of Kaizen', text: 'Rooted in Japanese craftsmanship, the spirit of kaizen teaches that remarkable mastery grows from tiny daily improvements. Whether forging a folded steel blade, brewing ceremonial matcha, or refining your typing precision, steady discipline outlasts sudden bursts of frantic effort.' },
  { id: 'jp-hard-2', category: 'japanese-culture', difficulty: 'hard', title: 'Temple Gardens in Autumn', text: 'When crimson maple leaves drift across raked gravel gardens in late autumn, visitors pause to notice the quiet balance between stone, moss, and shadow. Traditional Japanese architecture frames nature like a living painting, reminding every traveler to slow down and observe closely.' },
  { id: 'jp-hard-3', category: 'japanese-culture', difficulty: 'hard', title: 'Bullet Trains of Japan', text: 'Gliding past snow-capped Mount Fuji at over three hundred kilometers per hour, the Shinkansen network represents decades of meticulous safety engineering and punctuality. Station crews inspect every car with clockwork rhythm so millions of passengers travel smoothly across islands each day.' },
  // TECHNOLOGY
  { id: 'tech-easy-1', category: 'technology', difficulty: 'easy', title: 'Clean Code', text: 'Clear variable names and small functions make modern software much easier to debug.' },
  { id: 'tech-easy-2', category: 'technology', difficulty: 'easy', title: 'Fast Networks', text: 'Fiber cables carry light pulses across oceans in fractions of a single second.' },
  { id: 'tech-easy-3', category: 'technology', difficulty: 'easy', title: 'Version Control', text: 'Small descriptive commits help developers track bugs and ship updates with confidence.' },
  { id: 'tech-easy-4', category: 'technology', difficulty: 'easy', title: 'Pixel Shaders', text: 'Graphics chips run thousands of tiny math instructions together to paint smooth frames.' },
  { id: 'tech-medium-1', category: 'technology', difficulty: 'medium', title: 'Real-Time Sync', text: 'Multiplayer web games rely on server clocks, strict input validation, and lightweight packets so players across different cities can compete on the exact same scoreboard without lag.' },
  { id: 'tech-medium-2', category: 'technology', difficulty: 'medium', title: 'Browser Engines', text: 'Modern JavaScript engines compile hot functions on the fly while GPU pipelines render smooth sixty-frame animations, turning an ordinary browser tab into a responsive game console.' },
  { id: 'tech-medium-3', category: 'technology', difficulty: 'medium', title: 'Automated Testing', text: 'Running fast unit tests before every deploy catches edge cases long before real players encounter them. Reliable test suites give engineering teams the freedom to refactor boldly without fear.' },
  { id: 'tech-hard-1', category: 'technology', difficulty: 'hard', title: 'Distributed Systems', text: 'Designing resilient cloud software means assuming networks will drop packets, clocks will drift slightly, and servers will restart without warning. By pairing stateless APIs with atomic caches, strict schema validation, and automated tests, engineers keep live apps dependable under heavy traffic.' },
  { id: 'tech-hard-2', category: 'technology', difficulty: 'hard', title: 'Keyboard Ergonomics', text: 'Touch typists build muscle memory by anchoring their index fingers on the home row keys F and J. Over time, neural pathways shift from hunting individual letters to flowing across entire words, slashing error rates while maintaining effortless speed during long coding sessions.' },
  { id: 'tech-hard-3', category: 'technology', difficulty: 'hard', title: 'Edge Computing', text: 'Instead of forcing every web request to cross an entire continent to reach one central server, global edge networks execute lightweight functions close to the user. Cutting round-trip travel time by even fifty milliseconds makes interactive apps feel crisp, immediate, and effortlessly responsive.' },
  // GENERAL
  { id: 'general-easy-1', category: 'general', difficulty: 'easy', title: 'Ocean Tides', text: 'The pull of the moon gently raises and lowers ocean tides along every coastline on Earth.' },
  { id: 'general-easy-2', category: 'general', difficulty: 'easy', title: 'Golden Ratio', text: 'Spiral patterns appear across seashells, sunflower seeds, and distant swirling galaxies.' },
  { id: 'general-easy-3', category: 'general', difficulty: 'easy', title: 'Northern Lights', text: 'Charged solar winds paint ribbons of green and violet light across arctic winter skies.' },
  { id: 'general-easy-4', category: 'general', difficulty: 'easy', title: 'Honeybee Dance', text: 'Scout bees perform precise figure-eight dances to share the exact direction of flowers.' },
  { id: 'general-medium-1', category: 'general', difficulty: 'medium', title: 'Speed of Light', text: 'Sunlight takes roughly eight minutes to travel across empty space and warm our planet. Every time you glance up at distant stars at night, you are actually peering back into ancient history.' },
  { id: 'general-medium-2', category: 'general', difficulty: 'medium', title: 'Memory and Practice', text: 'Cognitive science shows that short, focused training bursts improve recall far better than hours of distracted cramming. Active testing strengthens neural links and sharpens reaction speed.' },
  { id: 'general-medium-3', category: 'general', difficulty: 'medium', title: 'Deep Ocean Trenches', text: 'Miles beneath sunlit coral reefs, strange bioluminescent creatures thrive in crushing pressure and total darkness. Scientists still discover brand new deep-sea species on nearly every expedition.' },
  { id: 'general-hard-1', category: 'general', difficulty: 'hard', title: 'Navigation by the Stars', text: 'Long before satellites orbited the globe, skilled navigators crossed vast Pacific waters using star paths, ocean swell angles, and migratory bird flights. Their mental maps combined sharp memory with real-time observation, proving how extraordinary human pattern recognition can become.' },
  { id: 'general-hard-2', category: 'general', difficulty: 'hard', title: 'Architecture of Sound', text: 'Sound travels faster through solid wood and water than through open air because tightly packed molecules pass vibrations along with less delay. Concert hall designers measure every angle and surface texture carefully so a single whispered violin note reaches the highest balcony clearly.' },
  { id: 'general-hard-3', category: 'general', difficulty: 'hard', title: 'Power of Focus', text: 'Human attention works like a spotlight rather than a floodlight: switching rapidly between five noisy tasks burns mental energy and multiplies small mistakes. Athletes, musicians, and champion typists train themselves to block distractions completely so clarity and velocity rise together.' },
]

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
    const cache = getCache({ namespace: 'shinobibrain-typo-v3' })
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
    const cache = getCache({ namespace: 'shinobibrain-typo-v3' })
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

function skillKey(code: string, round: number, playerId: string): string {
  return `typo:${code}:skill:${round}:${playerId}`
}

function effectKey(code: string, round: number, playerId: string): string {
  return `typo:${code}:fx:${round}:${playerId}`
}

function emptyEffects(ts: number): PlayerEffects {
  return {
    _ts: ts,
    blindUntil: 0,
    blindBy: null,
    tsukuyomiUntil: 0,
    tsukuyomiBy: null,
    freezeUntil: 0,
    freezeBy: null,
    shieldUntil: 0,
  }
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

function computeAvailableCharges(progress: number, uses: number): number {
  const earned = progress >= 75 ? 3 : progress >= 40 ? 2 : 1
  return Math.max(0, Math.min(MAX_SKILL_USES, earned - uses))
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

function deriveHostId(activeSlots: { index: number; slot: PlayerSlot }[]): string {
  return activeSlots[0]?.slot.id ?? ''
}

function evaluateAuthoritativeProgress(
  targetText: string,
  typedText: string,
  clientKeystrokes: number,
  clientErrors: number,
  raceStartAt: number,
  now: number,
) {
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
  const now = monotonicNow()
  const slots = preloadedSlots ?? (await readAllSlots(meta.code))
  const activeSlots = getActiveSlots(slots)
  const hostId = deriveHostId(activeSlots)

  const [progresses, heartbeats, skills, effects] = await Promise.all([
    Promise.all(
      activeSlots.map(({ slot }) =>
        cacheGet<PlayerProgress>(progressKey(meta.code, meta.round, slot.id)),
      ),
    ),
    Promise.all(
      activeSlots.map(({ slot }) => cacheGet<HeartbeatRecord>(heartbeatKey(meta.code, slot.id))),
    ),
    Promise.all(
      activeSlots.map(({ slot }) =>
        cacheGet<PlayerSkillState>(skillKey(meta.code, meta.round, slot.id)),
      ),
    ),
    Promise.all(
      activeSlots.map(({ slot }) =>
        cacheGet<PlayerEffects>(effectKey(meta.code, meta.round, slot.id)),
      ),
    ),
  ])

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
    const sk = skills[i]
    const fx = effects[i]
    const online = Boolean(hb && now - hb.at < HEARTBEAT_TTL_SECONDS * 1000)
    const rank = rankById.get(slot.id) ?? null

    if (online) {
      onlineCount += 1
      if (prog.finished) {
        onlineFinishedCount += 1
      }
    }

    const blindActive = fx && fx.blindUntil > now && !prog.finished
    const tsukuyomiActive = fx && fx.tsukuyomiUntil > now && !prog.finished
    const freezeActive = fx && fx.freezeUntil > now && !prog.finished
    const shieldActive = fx && fx.shieldUntil > now && !prog.finished
    const activeCooldown = sk && sk.cooldownUntil > now ? sk.cooldownUntil : null
    const charges = computeAvailableCharges(prog.progress, sk?.uses ?? 0)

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
      blindedUntil: blindActive ? fx.blindUntil : null,
      blindedBy: blindActive ? fx.blindBy : null,
      tsukuyomiUntil: tsukuyomiActive ? fx.tsukuyomiUntil : null,
      tsukuyomiBy: tsukuyomiActive ? fx.tsukuyomiBy : null,
      frozenUntil: freezeActive ? fx.freezeUntil : null,
      frozenBy: freezeActive ? fx.freezeBy : null,
      shieldUntil: shieldActive ? fx.shieldUntil : null,
      skillCharges: charges,
      skillCooldownUntil: activeCooldown,
    })
  }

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

      const emptySlot = (idx: number): PlayerSlot => ({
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
        ...SLOT_INDICES.slice(1).map((idx) => cacheSet(slotKey(code, idx), emptySlot(idx))),
        touchHeartbeat(code, playerId),
      ])

      const room = await buildSnapshot(meta, [hostSlot, null, null, null, null, null])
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
        ...activeSlots.map(({ slot }) =>
          cacheSet<PlayerSkillState>(skillKey(code, nextRound, slot.id), {
            _ts: now,
            uses: 0,
            cooldownUntil: 0,
          }),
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

    // ==================== CAST SKILL: BLIND / TSUKUYOMI / FREEZE / CLONE ====================
    if (action === 'skill') {
      if (meta.status !== 'active' || meta.raceStartAt === null || now + 150 < meta.raceStartAt) {
        return Response.json(
          { error: 'Skills can only be cast once the race begins.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const rawSkill = typeof body.skill === 'string' ? body.skill.trim().toLowerCase() : 'blind'
      if (!VALID_SKILLS.has(rawSkill as TypoSkillId)) {
        return Response.json(
          { error: 'Unknown shinobi skill.' },
          { status: 400, headers: NO_STORE_HEADERS },
        )
      }
      const skill = rawSkill as TypoSkillId

      const [myProg, mySkill] = await Promise.all([
        cacheGet<PlayerProgress>(progressKey(code, meta.round, playerId)),
        cacheGet<PlayerSkillState>(skillKey(code, meta.round, playerId)),
      ])

      if (myProg?.finished) {
        return Response.json(
          { error: 'You have already finished the race.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const currentUses = mySkill?.uses ?? 0
      const charges = computeAvailableCharges(myProg?.progress ?? 0, currentUses)
      if (charges <= 0) {
        return Response.json(
          { error: 'No Jutsu charges left! Reach 40% or 75% progress for bonus charges.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      if (mySkill && mySkill.cooldownUntil > now) {
        return Response.json(
          { error: 'Jutsu is cooling down.' },
          { status: 429, headers: NO_STORE_HEADERS },
        )
      }

      const nextSkill: PlayerSkillState = {
        _ts: now,
        uses: currentUses + 1,
        cooldownUntil: now + SKILL_COOLDOWN_MS,
      }

      // Self-buff: Shadow Clone Boost (+10 chars helper + 3s Chakra Shield that blocks enemy skills!)
      if (skill === 'clone') {
        const prevSelfFx =
          (await cacheGet<PlayerEffects>(effectKey(code, meta.round, playerId))) ??
          emptyEffects(now)
        const nextSelfFx: PlayerEffects = {
          ...prevSelfFx,
          _ts: now,
          shieldUntil: now + SHIELD_DURATION_MS,
          // Casting Shadow Clone also cleanses active smoke/tsukuyomi/freeze on self!
          blindUntil: 0,
          blindBy: null,
          tsukuyomiUntil: 0,
          tsukuyomiBy: null,
          freezeUntil: 0,
          freezeBy: null,
        }

        await Promise.all([
          cacheSet(skillKey(code, meta.round, playerId), nextSkill),
          cacheSet(effectKey(code, meta.round, playerId), nextSelfFx, EFFECT_TTL_SECONDS),
        ])

        const room = await buildSnapshot(meta, slots)
        return Response.json(
          {
            room,
            skill: 'clone',
            cloneBonusChars: CLONE_BONUS_CHARS,
            shieldDurationMs: SHIELD_DURATION_MS,
          },
          { status: 200, headers: NO_STORE_HEADERS },
        )
      }

      // Offensive Jutsu (blind 2.0s | tsukuyomi 2.5s | freeze 1.5s) — blocked by rival Chakra Shield!
      const targetId = typeof body.targetId === 'string' ? sanitizePlayerId(body.targetId) : ''
      const rivals = activeSlots.filter(({ slot }) => {
        if (slot.id === playerId) return false
        if (targetId && targetId !== 'all') return slot.id === targetId
        return true
      })

      const rivalFxList = await Promise.all(
        rivals.map(({ slot }) => cacheGet<PlayerEffects>(effectKey(code, meta.round, slot.id))),
      )

      let hitCount = 0
      let blockedCount = 0
      const durationMs =
        skill === 'blind'
          ? BLIND_DURATION_MS
          : skill === 'tsukuyomi'
            ? TSUKUYOMI_DURATION_MS
            : FREEZE_DURATION_MS

      const writes: Promise<void>[] = [
        cacheSet(skillKey(code, meta.round, playerId), nextSkill),
      ]

      rivals.forEach(({ slot }, idx) => {
        const cur = rivalFxList[idx] ?? emptyEffects(now)
        if (cur.shieldUntil > now) {
          blockedCount += 1
          return
        }
        hitCount += 1
        const nextFx: PlayerEffects = {
          ...cur,
          _ts: now,
          ...(skill === 'blind'
            ? { blindUntil: now + BLIND_DURATION_MS, blindBy: myEntry.slot.name }
            : skill === 'tsukuyomi'
              ? { tsukuyomiUntil: now + TSUKUYOMI_DURATION_MS, tsukuyomiBy: myEntry.slot.name }
              : { freezeUntil: now + FREEZE_DURATION_MS, freezeBy: myEntry.slot.name }),
        }
        writes.push(cacheSet(effectKey(code, meta.round, slot.id), nextFx, EFFECT_TTL_SECONDS))
      })

      await Promise.all(writes)

      const room = await buildSnapshot(meta, slots)
      return Response.json(
        {
          room,
          skill,
          affectedCount: hitCount,
          blockedCount,
          durationMs,
          blindDurationMs: skill === 'blind' ? BLIND_DURATION_MS : undefined,
        },
        { status: 200, headers: NO_STORE_HEADERS },
      )
    }

    // ==================== SERVER-AUTHORITATIVE PROGRESS ====================
    if (action === 'progress') {
      if (meta.status !== 'active' || !meta.passageText || meta.raceStartAt === null) {
        const room = await buildSnapshot(meta, slots)
        return Response.json({ room }, { status: 200, headers: NO_STORE_HEADERS })
      }

      if (now + 200 < meta.raceStartAt) {
        return Response.json(
          { error: 'Countdown still active — race has not started yet.' },
          { status: 409, headers: NO_STORE_HEADERS },
        )
      }

      const existingProg = await cacheGet<PlayerProgress>(
        progressKey(code, meta.round, playerId),
      )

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
