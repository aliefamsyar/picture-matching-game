import type { ShinobiAvatarId } from '../../../types/game.ts'
import {
  computeProfileStats,
  getLoadoutSkillIds,
  SAGA_JUTSU_BY_ID,
  SAGA_SUMMONS,
  SAGA_ULTIMATES,
} from '../data/sagaData.ts'
import type {
  SagaEffectType,
  SagaElement,
  SagaFighter,
  SagaMission,
  SagaProfile,
  SagaSummonId,
  SagaTurnEvent,
} from '../types/saga.ts'

export function createPlayerFighter(params: {
  id: string
  name: string
  avatar: ShinobiAvatarId
  profile: SagaProfile
  balancedPvp?: boolean
}): SagaFighter {
  const { id, name, avatar, profile, balancedPvp = false } = params
  const stats = balancedPvp
    ? computeProfileStats({ level: 6, weaponUpgrade: 1, vesselUpgrade: 1, bootsUpgrade: 1 })
    : computeProfileStats(profile)

  return {
    id,
    name,
    avatar,
    level: balancedPvp ? 6 : profile.level,
    primaryElement: profile.primaryElement,
    secondaryElement: profile.secondaryElement,
    maxHp: stats.maxHp,
    hp: stats.maxHp,
    maxCp: stats.maxCp,
    cp: stats.maxCp,
    ougi: 0,
    atk: stats.atk,
    agility: stats.agility,
    skills: getLoadoutSkillIds(profile.primaryElement, profile.secondaryElement),
    cooldowns: {},
    statuses: [],
    healScrolls: 1,
    summonId: profile.equippedSummon ?? 'toad',
    summonUsed: false,
    weaponTier: balancedPvp ? 1 : profile.weaponUpgrade,
  }
}

export function createBossFighter(mission: SagaMission): SagaFighter {
  const base = computeProfileStats({
    level: mission.level,
    weaponUpgrade: Math.floor(mission.level / 3),
    vesselUpgrade: Math.floor(mission.level / 3),
    bootsUpgrade: Math.floor(mission.level / 4),
  })
  const maxHp = Math.round(base.maxHp * mission.hpMultiplier)
  return {
    id: `boss_${mission.id}`,
    name: mission.bossName,
    avatar: mission.bossAvatar,
    level: mission.level,
    primaryElement: mission.primaryElement,
    secondaryElement: mission.secondaryElement,
    maxHp,
    hp: maxHp,
    maxCp: base.maxCp,
    cp: base.maxCp,
    ougi: 0,
    atk: Math.round(base.atk * mission.atkMultiplier),
    agility: base.agility,
    skills: getLoadoutSkillIds(mission.primaryElement, mission.secondaryElement),
    cooldowns: {},
    statuses: [],
    healScrolls: mission.rank === 'S' || mission.rank === 'KAGE' ? 1 : 0,
    isBoss: true,
    bossTag: `${mission.rank}-RANK`,
    weaponTier: Math.floor(mission.level / 3),
  }
}

const TOWER_AVATARS: ShinobiAvatarId[] = ['sakura', 'kakashi', 'sasuke', 'jiraiya', 'itachi', 'naruto']
const TOWER_ELEMENTS: SagaElement[] = ['fire', 'lightning', 'wind', 'water', 'earth']
const TOWER_TITLES = [
  'Shadow Guard',
  'Mist Hunter',
  'Crimson Jonin',
  'Anbu Captain',
  'Akatsuki Phantom',
  'Six Paths Warden',
]

export function createTowerEnemy(floor: number, playerLevel: number): SagaFighter {
  const f = Math.max(1, floor)
  const scaledLv = Math.min(25, Math.max(1, playerLevel - 1 + Math.floor(f * 1.35)))
  const base = computeProfileStats({
    level: scaledLv,
    weaponUpgrade: Math.min(10, Math.floor(f / 2)),
    vesselUpgrade: Math.min(10, Math.floor(f / 2)),
    bootsUpgrade: Math.min(10, Math.floor(f / 3)),
  })
  const prim = TOWER_ELEMENTS[(f - 1) % TOWER_ELEMENTS.length]
  const sec = TOWER_ELEMENTS[(f + 1) % TOWER_ELEMENTS.length]
  const avatar = TOWER_AVATARS[(f - 1) % TOWER_AVATARS.length]
  const title = TOWER_TITLES[(f - 1) % TOWER_TITLES.length]
  const hpScale = 0.88 + f * 0.08
  const maxHp = Math.round(base.maxHp * hpScale)

  return {
    id: `tower_f${f}`,
    name: `F${f} ${title}`,
    avatar,
    level: scaledLv,
    primaryElement: prim,
    secondaryElement: sec,
    maxHp,
    hp: maxHp,
    maxCp: base.maxCp,
    cp: base.maxCp,
    ougi: f >= 4 ? 30 : 0,
    atk: Math.round(base.atk * (0.86 + f * 0.05)),
    agility: base.agility,
    skills: getLoadoutSkillIds(prim, sec),
    cooldowns: {},
    statuses: [],
    healScrolls: f % 3 === 0 ? 1 : 0,
    weaponTier: Math.min(10, Math.floor(f / 2)),
    isBoss: true,
    bossTag: `FLOOR ${f}`,
  }
}

function cloneFighter(f: SagaFighter): SagaFighter {
  return {
    ...f,
    skills: [...f.skills],
    cooldowns: { ...f.cooldowns },
    statuses: f.statuses.map((s) => ({ ...s })),
  }
}

function addOrRefreshStatus(
  fighter: SagaFighter,
  status: { type: SagaEffectType; turns: number; value: number },
): void {
  const idx = fighter.statuses.findIndex((s) => s.type === status.type)
  if (idx !== -1) {
    fighter.statuses[idx] = { ...status }
  } else {
    fighter.statuses.push({ ...status })
  }
}

/**
 * Resolves a single turn action (Weapon Attack, Charge Chakra, Heal Scroll, or Elemental Jutsu).
 * Pure function — shared identically by Solo PvE and server-authoritative PvP.
 */
export function resolveSagaTurn(params: {
  actor: SagaFighter
  target: SagaFighter
  moveId: string
  rng?: () => number
  eventId?: string
}): {
  actor: SagaFighter
  target: SagaFighter
  event: SagaTurnEvent
} {
  const rng = params.rng ?? Math.random
  const actor = cloneFighter(params.actor)
  const target = cloneFighter(params.target)
  const now = Date.now()
  const eventId = params.eventId ?? `turn_${now}_${Math.floor(rng() * 10000)}`

  // 1. Decrement actor's active skill cooldowns at start of their turn
  for (const key of Object.keys(actor.cooldowns)) {
    actor.cooldowns[key] = Math.max(0, (actor.cooldowns[key] ?? 0) - 1)
    if (actor.cooldowns[key] === 0) delete actor.cooldowns[key]
  }

  // 2. Process Burn / Bleed DoT on actor at start of turn
  let dotDamage = 0
  let wasStunned = false
  const nextStatuses = []
  for (const st of actor.statuses) {
    if (st.type === 'burn' || st.type === 'bleed') {
      dotDamage += Math.max(8, Math.round(actor.maxHp * st.value))
    }
    if (st.type === 'stun') {
      wasStunned = true
    }
    const rem = st.turns - 1
    if (rem > 0) nextStatuses.push({ ...st, turns: rem })
  }
  actor.statuses = nextStatuses
  if (dotDamage > 0) {
    actor.hp = Math.max(0, actor.hp - dotDamage)
  }

  // If actor fainted to DoT or is Stunned, skip action cleanly
  if (actor.hp <= 0 || wasStunned) {
    return {
      actor,
      target,
      event: {
        id: eventId,
        actorId: actor.id,
        targetId: target.id,
        moveId: 'stunned',
        moveName: actor.hp <= 0 ? 'BURN KO!' : 'STUNNED!',
        jpCallout: actor.hp <= 0 ? '戦闘不能!!' : '麻痺!!',
        element: actor.primaryElement,
        vfx: 'stun',
        isUltimate: false,
        damage: 0,
        healedHp: 0,
        restoredCp: 0,
        isCrit: false,
        isDodged: false,
        wasStunned: true,
        statusApplied: null,
        dotDamage,
        createdAt: now,
      },
    }
  }

  const moveId = params.moveId
  let moveName = 'Katana Strike'
  let jpCallout = '斬撃!!'
  let element: SagaElement = actor.primaryElement
  let vfx: SagaTurnEvent['vfx'] = 'slash'
  let isUltimate = false
  let damage = 0
  let healedHp = 0
  let restoredCp = 0
  let isCrit = false
  let isDodged = false
  let statusApplied: SagaEffectType | null = null

  const atkBuff = actor.statuses.find((s) => s.type === 'atkUp')?.value ?? 0
  const atkDebuff = actor.statuses.find((s) => s.type === 'atkDown')?.value ?? 0
  const effectiveAtk = actor.atk * Math.max(0.55, 1 + atkBuff - atkDebuff)

  const targetDodgeIdx = target.statuses.findIndex((s) => s.type === 'dodge')
  const targetShield = target.statuses.find((s) => s.type === 'shield')?.value ?? 0

  if (moveId === 'ultimate' && actor.ougi >= 100) {
    const ult = SAGA_ULTIMATES[actor.primaryElement]
    moveName = ult.name
    jpCallout = ult.jp
    element = actor.primaryElement
    vfx = 'ultimate'
    isUltimate = true
    actor.ougi = 0
    restoredCp = Math.round(actor.maxCp * 0.25)
    actor.cp = Math.min(actor.maxCp, actor.cp + restoredCp)

    // Secret Ougi pierces Dodge & Shield (ignores half shield)
    const variance = 0.95 + rng() * 0.12
    isCrit = rng() < 0.45
    const raw = effectiveAtk * 2.85 * variance * (isCrit ? 1.45 : 1)
    damage = Math.max(25, Math.round(raw * (1 - targetShield * 0.35)))
    target.hp = Math.max(0, target.hp - damage)
    if (target.hp > 0) {
      addOrRefreshStatus(target, {
        type: ult.status,
        turns: ult.status === 'stun' ? 1 : 2,
        value: ult.status === 'atkDown' ? 0.25 : 0.11,
      })
      statusApplied = ult.status
    }
  } else if (moveId === 'charge') {
    moveName = 'Charge Chakra'
    jpCallout = 'チャクラ集中!!'
    vfx = 'charge'
    restoredCp = Math.round(actor.maxCp * 0.42)
    healedHp = Math.round(actor.maxHp * 0.06)
    actor.cp = Math.min(actor.maxCp, actor.cp + restoredCp)
    actor.hp = Math.min(actor.maxHp, actor.hp + healedHp)
    actor.ougi = Math.min(100, actor.ougi + 22)
  } else if (moveId === 'heal' && actor.healScrolls > 0) {
    moveName = 'Healing Scroll'
    jpCallout = '掌仙術!!'
    vfx = 'heal'
    actor.healScrolls -= 1
    healedHp = Math.round(actor.maxHp * 0.34)
    actor.hp = Math.min(actor.maxHp, actor.hp + healedHp)
    actor.statuses = actor.statuses.filter((s) => s.type !== 'burn' && s.type !== 'bleed')
    actor.ougi = Math.min(100, actor.ougi + 15)
  } else if (moveId === 'summon' && !actor.summonUsed) {
    const sumId: SagaSummonId = actor.summonId ?? 'toad'
    const sum = SAGA_SUMMONS[sumId]
    actor.summonUsed = true
    moveName = `Summon ${sum.name}`
    jpCallout = sum.jp
    element = sum.element
    actor.ougi = Math.min(100, actor.ougi + 25)

    if (sumId === 'slug') {
      vfx = 'heal'
      healedHp = Math.round(actor.maxHp * 0.45)
      actor.hp = Math.min(actor.maxHp, actor.hp + healedHp)
      actor.statuses = actor.statuses.filter(
        (s) => s.type !== 'burn' && s.type !== 'bleed' && s.type !== 'atkDown',
      )
      addOrRefreshStatus(actor, { type: 'shield', turns: 2, value: 0.45 })
      statusApplied = 'shield'
    } else if (sumId === 'snake') {
      vfx = 'lightning'
      addOrRefreshStatus(actor, { type: 'atkUp', turns: 2, value: 0.28 })
      const variance = 0.95 + rng() * 0.12
      isCrit = rng() < 0.3
      damage = Math.max(18, Math.round(effectiveAtk * 2.1 * variance * (isCrit ? 1.45 : 1) * (1 - targetShield * 0.5)))
      target.hp = Math.max(0, target.hp - damage)
      if (target.hp > 0) {
        addOrRefreshStatus(target, { type: 'bleed', turns: 2, value: 0.11 })
        statusApplied = 'bleed'
      }
    } else {
      vfx = 'fire'
      const variance = 0.95 + rng() * 0.12
      isCrit = rng() < 0.28
      damage = Math.max(18, Math.round(effectiveAtk * 1.95 * variance * (isCrit ? 1.45 : 1) * (1 - targetShield * 0.5)))
      target.hp = Math.max(0, target.hp - damage)
      if (target.hp > 0) {
        addOrRefreshStatus(target, { type: 'burn', turns: 2, value: 0.12 })
        statusApplied = 'burn'
      }
    }
  } else if (moveId !== 'attack' && SAGA_JUTSU_BY_ID[moveId]) {
    const jutsu = SAGA_JUTSU_BY_ID[moveId]
    const onCd = (actor.cooldowns[moveId] ?? 0) > 0
    if (actor.cp >= jutsu.cpCost && !onCd) {
      moveName = jutsu.name
      jpCallout = `${jutsu.jp}の術!!`
      element = jutsu.element
      vfx = jutsu.vfx
      actor.cp = Math.max(0, actor.cp - jutsu.cpCost)
      actor.cooldowns[moveId] = jutsu.cooldown + 1
      actor.ougi = Math.min(100, actor.ougi + 24)

      if (jutsu.healPct) {
        healedHp = Math.round(actor.maxHp * jutsu.healPct)
        actor.hp = Math.min(actor.maxHp, actor.hp + healedHp)
      }
      if (jutsu.cleanse) {
        actor.statuses = actor.statuses.filter(
          (s) => s.type !== 'burn' && s.type !== 'bleed' && s.type !== 'atkDown',
        )
      }
      if (jutsu.applySelf) {
        addOrRefreshStatus(actor, jutsu.applySelf)
        if (jutsu.applySelf.type === 'dodge') {
          addOrRefreshStatus(actor, { type: 'atkUp', turns: 2, value: 0.28 })
        }
        statusApplied = jutsu.applySelf.type
      }

      if (jutsu.powerMultiplier > 0) {
        if (targetDodgeIdx !== -1 && jutsu.id !== 'lightning_kirin') {
          isDodged = true
          target.statuses.splice(targetDodgeIdx, 1)
        } else {
          const variance = 0.92 + rng() * 0.16
          const critChance = 0.14 + (jutsu.bonusCritPct ?? 0) / 100
          isCrit = rng() < critChance
          const raw = effectiveAtk * jutsu.powerMultiplier * variance * (isCrit ? 1.55 : 1)
          damage = Math.max(10, Math.round(raw * (1 - targetShield)))
          target.hp = Math.max(0, target.hp - damage)
          target.ougi = Math.min(100, target.ougi + 28)

          if (jutsu.applyEnemy && target.hp > 0 && rng() < jutsu.applyEnemy.chance) {
            addOrRefreshStatus(target, {
              type: jutsu.applyEnemy.type,
              turns: jutsu.applyEnemy.turns,
              value: jutsu.applyEnemy.value,
            })
            statusApplied = jutsu.applyEnemy.type
          }
        }
      }
    } else {
      // Fallback to weapon strike if insufficient CP / on cooldown
      moveName = 'Katana Strike'
      jpCallout = '斬撃!!'
      vfx = 'slash'
      actor.ougi = Math.min(100, actor.ougi + 18)
      if (targetDodgeIdx !== -1) {
        isDodged = true
        target.statuses.splice(targetDodgeIdx, 1)
      } else {
        const variance = 0.92 + rng() * 0.16
        isCrit = rng() < 0.18
        damage = Math.max(8, Math.round(effectiveAtk * variance * (isCrit ? 1.5 : 1) * (1 - targetShield)))
        target.hp = Math.max(0, target.hp - damage)
        target.ougi = Math.min(100, target.ougi + 22)
      }
    }
  } else {
    // Standard Katana / Kunai Weapon Attack (restores tiny +8% chakra on hit!)
    moveName = 'Katana Strike'
    jpCallout = '斬撃!!'
    vfx = 'slash'
    actor.ougi = Math.min(100, actor.ougi + 18)
    if (targetDodgeIdx !== -1) {
      isDodged = true
      target.statuses.splice(targetDodgeIdx, 1)
    } else {
      const variance = 0.92 + rng() * 0.16
      isCrit = rng() < 0.2
      damage = Math.max(8, Math.round(effectiveAtk * variance * (isCrit ? 1.5 : 1) * (1 - targetShield)))
      target.hp = Math.max(0, target.hp - damage)
      target.ougi = Math.min(100, target.ougi + 22)
      restoredCp = Math.round(actor.maxCp * 0.08)
      actor.cp = Math.min(actor.maxCp, actor.cp + restoredCp)
    }
  }

  return {
    actor,
    target,
    event: {
      id: eventId,
      actorId: actor.id,
      targetId: target.id,
      moveId,
      moveName,
      jpCallout,
      element,
      vfx,
      isUltimate,
      damage,
      healedHp,
      restoredCp,
      isCrit,
      isDodged,
      wasStunned: false,
      statusApplied,
      dotDamage,
      createdAt: now,
    },
  }
}

/** Smart Ninja Saga Boss AI choosing Secret Ougi, Jutsu, Heal, Charge, or Attack dynamically. */
export function chooseBossMove(boss: SagaFighter, rng: () => number = Math.random): string {
  if (boss.ougi >= 100 && rng() < 0.85) {
    return 'ultimate'
  }
  const hpRatio = boss.hp / Math.max(1, boss.maxHp)
  const cpRatio = boss.cp / Math.max(1, boss.maxCp)

  if (hpRatio < 0.34 && boss.healScrolls > 0) {
    return 'heal'
  }

  const readySkills = boss.skills
    .map((id) => SAGA_JUTSU_BY_ID[id])
    .filter((j) => j && boss.cp >= j.cpCost && (boss.cooldowns[j.id] ?? 0) <= 0)

  const healSkill = readySkills.find((j) => j.healPct && j.healPct > 0)
  if (hpRatio < 0.42 && healSkill) {
    return healSkill.id
  }

  if (cpRatio < 0.25 && readySkills.length === 0 && rng() < 0.72) {
    return 'charge'
  }

  const attackSkills = readySkills.filter((j) => j.powerMultiplier > 0)
  if (attackSkills.length > 0 && rng() < 0.74) {
    return attackSkills[Math.floor(rng() * attackSkills.length)].id
  }

  if (readySkills.length > 0 && rng() < 0.45) {
    return readySkills[Math.floor(rng() * readySkills.length)].id
  }

  return 'attack'
}

export function computeBattleScore(params: {
  player: SagaFighter
  enemyLevel: number
  turns: number
  won: boolean
}): number {
  if (!params.won) return 0
  const hpPct = params.player.hp / Math.max(1, params.player.maxHp)
  const speedBonus = Math.max(0, 12 - params.turns) * 75
  return Math.round(600 + params.enemyLevel * 220 + hpPct * 500 + speedBonus)
}

export function isValidElement(raw: unknown): raw is SagaElement {
  return raw === 'fire' || raw === 'lightning' || raw === 'wind' || raw === 'water' || raw === 'earth'
}

export function isValidSummon(raw: unknown): raw is SagaSummonId {
  return raw === 'toad' || raw === 'snake' || raw === 'slug'
}
