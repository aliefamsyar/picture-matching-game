import type {
  SagaElement,
  SagaJutsu,
  SagaMission,
  SagaProfile,
  SagaSummonId,
} from '../types/saga.ts'

export interface ElementMeta {
  id: SagaElement
  label: string
  jp: string
  colorClass: string
  badgeClass: string
  hex: string
}

export const SAGA_ELEMENTS: Record<SagaElement, ElementMeta> = {
  fire: {
    id: 'fire',
    label: 'Fire',
    jp: '火',
    colorClass: 'text-orange-500 dark:text-orange-400',
    badgeClass: 'bg-orange-500/20 border-orange-500/60 text-orange-600 dark:text-orange-300',
    hex: '#f97316',
  },
  lightning: {
    id: 'lightning',
    label: 'Lightning',
    jp: '雷',
    colorClass: 'text-sky-500 dark:text-cyan-400',
    badgeClass: 'bg-cyan-500/20 border-cyan-400/60 text-sky-700 dark:text-cyan-300',
    hex: '#38bdf8',
  },
  wind: {
    id: 'wind',
    label: 'Wind',
    jp: '風',
    colorClass: 'text-emerald-500 dark:text-emerald-400',
    badgeClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-700 dark:text-emerald-300',
    hex: '#34d399',
  },
  water: {
    id: 'water',
    label: 'Water',
    jp: '水',
    colorClass: 'text-blue-500 dark:text-blue-400',
    badgeClass: 'bg-blue-500/20 border-blue-400/60 text-blue-700 dark:text-blue-300',
    hex: '#60a5fa',
  },
  earth: {
    id: 'earth',
    label: 'Earth',
    jp: '土',
    colorClass: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-500/20 border-amber-400/60 text-amber-800 dark:text-amber-300',
    hex: '#f59e0b',
  },
}

export const SAGA_JUTSU_LIST: SagaJutsu[] = [
  // Fire
  {
    id: 'fire_ball',
    name: 'Fireball Jutsu',
    jp: '豪火球',
    element: 'fire',
    effectLabel: '155% DMG · Burn 2T',
    cpCost: 35,
    cooldown: 2,
    powerMultiplier: 1.55,
    applyEnemy: { type: 'burn', turns: 2, value: 0.1, chance: 0.9 },
    vfx: 'fire',
  },
  {
    id: 'fire_nova',
    name: 'Dragon Flame',
    jp: '龍火',
    element: 'fire',
    effectLabel: '215% DMG · +20% Crit · Burn',
    cpCost: 60,
    cooldown: 3,
    powerMultiplier: 2.15,
    bonusCritPct: 20,
    applyEnemy: { type: 'burn', turns: 2, value: 0.12, chance: 0.65 },
    vfx: 'fire',
  },
  // Lightning
  {
    id: 'lightning_blade',
    name: 'Chidori Blade',
    jp: '雷切',
    element: 'lightning',
    effectLabel: '150% DMG · Stun 1T (72%)',
    cpCost: 40,
    cooldown: 2,
    powerMultiplier: 1.5,
    applyEnemy: { type: 'stun', turns: 1, value: 1, chance: 0.72 },
    vfx: 'lightning',
  },
  {
    id: 'lightning_kirin',
    name: 'Kirin Strike',
    jp: '麒麟',
    element: 'lightning',
    effectLabel: '220% Sure-Hit · +25% Crit',
    cpCost: 65,
    cooldown: 3,
    powerMultiplier: 2.2,
    bonusCritPct: 25,
    vfx: 'lightning',
  },
  // Wind
  {
    id: 'wind_rasengan',
    name: 'Gale Rasengan',
    jp: '螺旋丸',
    element: 'wind',
    effectLabel: '170% DMG · +35% Crit · Bleed',
    cpCost: 40,
    cooldown: 2,
    powerMultiplier: 1.7,
    bonusCritPct: 35,
    applyEnemy: { type: 'bleed', turns: 2, value: 0.09, chance: 0.8 },
    vfx: 'wind',
  },
  {
    id: 'wind_evade',
    name: 'Shunshin Step',
    jp: '瞬身',
    element: 'wind',
    effectLabel: 'Evade Next Hit · +28% ATK',
    cpCost: 30,
    cooldown: 3,
    powerMultiplier: 0,
    applySelf: { type: 'dodge', turns: 1, value: 1 },
    vfx: 'wind',
  },
  // Water
  {
    id: 'water_dragon',
    name: 'Water Dragon',
    jp: '水龍弾',
    element: 'water',
    effectLabel: '160% DMG · -25% Enemy ATK',
    cpCost: 40,
    cooldown: 2,
    powerMultiplier: 1.6,
    applyEnemy: { type: 'atkDown', turns: 2, value: 0.25, chance: 0.9 },
    vfx: 'water',
  },
  {
    id: 'water_renewal',
    name: 'Mist Renewal',
    jp: '水療',
    element: 'water',
    effectLabel: '+34% HP · Cleanse Debuffs',
    cpCost: 45,
    cooldown: 3,
    powerMultiplier: 0,
    healPct: 0.34,
    cleanse: true,
    vfx: 'heal',
  },
  // Earth
  {
    id: 'earth_dome',
    name: 'Earth Wall',
    jp: '土流壁',
    element: 'earth',
    effectLabel: '65% DMG · -50% Shield 2T',
    cpCost: 35,
    cooldown: 3,
    powerMultiplier: 0.65,
    applySelf: { type: 'shield', turns: 2, value: 0.5 },
    vfx: 'earth',
  },
  {
    id: 'earth_quake',
    name: 'Quake Slam',
    jp: '地裂',
    element: 'earth',
    effectLabel: '195% DMG · Stun 1T (45%)',
    cpCost: 55,
    cooldown: 3,
    powerMultiplier: 1.95,
    applyEnemy: { type: 'stun', turns: 1, value: 1, chance: 0.45 },
    vfx: 'earth',
  },
]

export const SAGA_JUTSU_BY_ID: Record<string, SagaJutsu> = Object.fromEntries(
  SAGA_JUTSU_LIST.map((j) => [j.id, j]),
)

export interface SagaUltimateMeta {
  element: SagaElement
  name: string
  jp: string
  effectLabel: string
  status: 'burn' | 'stun' | 'bleed' | 'atkDown'
}

export const SAGA_ULTIMATES: Record<SagaElement, SagaUltimateMeta> = {
  fire: {
    element: 'fire',
    name: 'Amaterasu Flame',
    jp: '天照・秘奥義!!',
    effectLabel: '285% Unblockable · Burn 2T',
    status: 'burn',
  },
  lightning: {
    element: 'lightning',
    name: 'Indra Kirin',
    jp: '雷遁・麒麟!!',
    effectLabel: '285% Unblockable · Stun 1T',
    status: 'stun',
  },
  wind: {
    element: 'wind',
    name: 'Sage Rasenshuriken',
    jp: '風遁・螺旋手裏剣!!',
    effectLabel: '285% Unblockable · Bleed 2T',
    status: 'bleed',
  },
  water: {
    element: 'water',
    name: 'Great Shark Bomb',
    jp: '水遁・大鮫弾!!',
    effectLabel: '285% Unblockable · ATK- 2T',
    status: 'atkDown',
  },
  earth: {
    element: 'earth',
    name: 'Chibaku Meteor',
    jp: '地爆天星!!',
    effectLabel: '285% Unblockable · Stun 1T',
    status: 'stun',
  },
}

export interface SagaSummonMeta {
  id: SagaSummonId
  name: string
  jp: string
  badge: string
  effectLabel: string
  element: SagaElement
}

export const SAGA_SUMMONS: Record<SagaSummonId, SagaSummonMeta> = {
  toad: {
    id: 'toad',
    name: 'Gamabunta',
    jp: '口寄せ・蝦蟇文太!!',
    badge: '蝦蟇',
    effectLabel: '195% Oil Flame · Burn 2T',
    element: 'fire',
  },
  snake: {
    id: 'snake',
    name: 'Manda',
    jp: '口寄せ・万蛇!!',
    badge: '万蛇',
    effectLabel: '210% Fang · Bleed + ATK+',
    element: 'lightning',
  },
  slug: {
    id: 'slug',
    name: 'Katsuyu',
    jp: '口寄せ・蛞蝓!!',
    badge: '蛞蝓',
    effectLabel: '+45% HP · Cleanse + Shield',
    element: 'water',
  },
}

export function getLoadoutSkillIds(primary: SagaElement, secondary: SagaElement): string[] {
  const prim = SAGA_JUTSU_LIST.filter((j) => j.element === primary).map((j) => j.id)
  const secEl = secondary === primary ? (primary === 'fire' ? 'lightning' : 'fire') : secondary
  const sec = SAGA_JUTSU_LIST.filter((j) => j.element === secEl).map((j) => j.id)
  return [...prim.slice(0, 2), ...sec.slice(0, 2)]
}

export const SAGA_MISSIONS: SagaMission[] = [
  {
    id: 'm1_rogue',
    rank: 'D',
    title: 'Forest Ambush',
    bossName: 'Rogue Genin',
    bossAvatar: 'sakura',
    level: 1,
    primaryElement: 'wind',
    secondaryElement: 'earth',
    hpMultiplier: 0.92,
    atkMultiplier: 0.85,
    xpReward: 70,
    ryoReward: 90,
    arenaTheme: 'forest',
  },
  {
    id: 'm2_mist',
    rank: 'C',
    title: 'Bridge of Mist',
    bossName: 'Mist Assassin',
    bossAvatar: 'kakashi',
    level: 3,
    primaryElement: 'water',
    secondaryElement: 'wind',
    hpMultiplier: 1.05,
    atkMultiplier: 0.95,
    xpReward: 130,
    ryoReward: 150,
    arenaTheme: 'mist',
  },
  {
    id: 'm3_uchiha',
    rank: 'B',
    title: 'Crimson Shrine',
    bossName: 'Uchiha Duelist',
    bossAvatar: 'sasuke',
    level: 5,
    primaryElement: 'fire',
    secondaryElement: 'lightning',
    hpMultiplier: 1.15,
    atkMultiplier: 1.04,
    xpReward: 210,
    ryoReward: 240,
    arenaTheme: 'shrine',
  },
  {
    id: 'm4_storm',
    rank: 'A',
    title: 'Thunder Peak',
    bossName: 'Storm Jonin',
    bossAvatar: 'jiraiya',
    level: 8,
    primaryElement: 'lightning',
    secondaryElement: 'earth',
    hpMultiplier: 1.24,
    atkMultiplier: 1.12,
    xpReward: 320,
    ryoReward: 360,
    arenaTheme: 'storm',
  },
  {
    id: 'm5_akatsuki',
    rank: 'S',
    title: 'Crimson Moon',
    bossName: 'Akatsuki Itachi',
    bossAvatar: 'itachi',
    level: 11,
    primaryElement: 'fire',
    secondaryElement: 'water',
    hpMultiplier: 1.32,
    atkMultiplier: 1.2,
    xpReward: 480,
    ryoReward: 520,
    arenaTheme: 'shrine',
  },
  {
    id: 'm6_kage',
    rank: 'KAGE',
    title: 'Valley of Legend',
    bossName: 'Six Paths Kage',
    bossAvatar: 'naruto',
    level: 15,
    primaryElement: 'wind',
    secondaryElement: 'lightning',
    hpMultiplier: 1.45,
    atkMultiplier: 1.28,
    xpReward: 750,
    ryoReward: 850,
    arenaTheme: 'storm',
  },
]

export function xpForNextLevel(level: number): number {
  return Math.round(100 + (level - 1) * 75 + Math.pow(level - 1, 1.4) * 28)
}

export function upgradeCost(currentRank: number): number {
  return 100 + currentRank * 110
}

export function computeProfileStats(profile: Pick<
  SagaProfile,
  'level' | 'weaponUpgrade' | 'vesselUpgrade' | 'bootsUpgrade'
>): { maxHp: number; maxCp: number; atk: number; agility: number; powerRating: number } {
  const lv = Math.max(1, Math.min(25, profile.level))
  const maxHp = 260 + (lv - 1) * 42 + profile.vesselUpgrade * 38
  const maxCp = 120 + (lv - 1) * 14 + profile.vesselUpgrade * 16
  const atk = 34 + (lv - 1) * 6 + profile.weaponUpgrade * 7
  const agility = 18 + (lv - 1) * 3 + profile.bootsUpgrade * 5
  const powerRating = Math.round(maxHp * 0.8 + maxCp * 1.1 + atk * 12 + agility * 9)
  return { maxHp, maxCp, atk, agility, powerRating }
}
