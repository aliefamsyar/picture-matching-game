import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import {
  __clearSagaLeaderboardMirrorForTests,
  GET as getLb,
  POST as postLb,
} from '../api/saga-leaderboard.ts'
import {
  __clearSagaRoomMirrorForTests,
  GET as getRoom,
  POST as postRoom,
} from '../api/saga-room.ts'
import {
  computeProfileStats,
  getLoadoutSkillIds,
  SAGA_MISSIONS,
} from '../src/games/shinobi-saga/data/sagaData.ts'
import {
  chooseBossMove,
  createBossFighter,
  createPlayerFighter,
  resolveSagaTurn,
} from '../src/games/shinobi-saga/utils/combatEngine.ts'

async function callPvp(body: Record<string, unknown>) {
  const req = new Request('https://shinobibrain.vercel.app/api/saga-room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const res = await postRoom(req)
  return { status: res.status, data: (await res.json()) as Record<string, unknown> }
}

describe('Shinobi Saga RPG combat engine (Elements, Jutsu, Statuses, Boss AI)', () => {
  it('builds valid elemental loadouts, stats, and executes Fireball burn + Charge + Heal + Dodge', () => {
    const skills = getLoadoutSkillIds('fire', 'wind')
    assert.equal(skills.length, 4)
    assert.ok(skills.includes('fire_ball'))
    assert.ok(skills.includes('wind_evade'))

    const player = createPlayerFighter({
      id: 'hero',
      name: 'Naruto',
      avatar: 'naruto',
      profile: {
        level: 5,
        xp: 0,
        ryo: 100,
        primaryElement: 'fire',
        secondaryElement: 'wind',
        weaponUpgrade: 2,
        vesselUpgrade: 1,
        bootsUpgrade: 1,
        missionsCleared: [],
        totalWins: 0,
        pvpWins: 0,
        bestBattleScore: 0,
      },
    })
    const boss = createBossFighter(SAGA_MISSIONS[0])

    assert.ok(computeProfileStats({ level: 5, weaponUpgrade: 2, vesselUpgrade: 1, bootsUpgrade: 1 }).powerRating > 500)

    // Cast Fireball (deterministic RNG = 0.05 -> crit + burn applied)
    const t1 = resolveSagaTurn({ actor: player, target: boss, moveId: 'fire_ball', rng: () => 0.05 })
    assert.ok(t1.event.damage > 0)
    assert.equal(t1.event.isCrit, true)
    assert.equal(t1.event.statusApplied, 'burn')
    assert.ok(t1.target.hp < boss.hp)
    assert.ok(t1.actor.cp < player.cp)
    assert.ok((t1.actor.cooldowns['fire_ball'] ?? 0) > 0)

    // Charge restores CP
    const t2 = resolveSagaTurn({ actor: t1.actor, target: t1.target, moveId: 'charge', rng: () => 0.5 })
    assert.ok(t2.actor.cp > t1.actor.cp)
    assert.ok(t2.event.restoredCp > 0)

    // Shunshin Step grants Dodge -> blocks next incoming attack
    const t3 = resolveSagaTurn({ actor: t2.actor, target: t2.target, moveId: 'wind_evade', rng: () => 0.5 })
    assert.ok(t3.actor.statuses.some((s) => s.type === 'dodge'))

    const bossTurn = resolveSagaTurn({ actor: t3.target, target: t3.actor, moveId: 'attack', rng: () => 0.5 })
    assert.equal(bossTurn.event.isDodged, true)
    assert.equal(bossTurn.event.damage, 0)
    assert.ok(bossTurn.event.dotDamage > 0) // Burn ticked on boss!

    // Boss AI picks valid move
    const aiMove = chooseBossMove(bossTurn.actor, () => 0.2)
    assert.ok(typeof aiMove === 'string' && aiMove.length > 0)

    // Secret Ougi gauge charges and unleashes unblockable ultimate at 100%
    const chargedHero = { ...t3.actor, ougi: 100 }
    const ultRes = resolveSagaTurn({
      actor: chargedHero,
      target: boss,
      moveId: 'ultimate',
      rng: () => 0.2,
    })
    assert.equal(ultRes.event.isUltimate, true)
    assert.equal(ultRes.event.vfx, 'ultimate')
    assert.equal(ultRes.actor.ougi, 0)
    assert.ok(ultRes.event.damage > t1.event.damage)
  })
})

describe('Shinobi Saga 1v1 PvP API (/api/saga-room)', () => {
  beforeEach(() => {
    __clearSagaRoomMirrorForTests()
  })

  it('enforces 1v1 cap (409), turn order (409), membership (403), and finishes on KO', async () => {
    const p1 = await callPvp({
      action: 'create',
      code: 'SAGA01',
      name: 'Naruto',
      avatar: 'naruto',
      primaryElement: 'fire',
      secondaryElement: 'lightning',
    })
    assert.equal(p1.status, 200)
    const p1Id = String(p1.data.playerId)

    const p2 = await callPvp({
      action: 'join',
      code: 'SAGA01',
      name: 'Sasuke',
      avatar: 'sasuke',
      primaryElement: 'lightning',
      secondaryElement: 'wind',
    })
    assert.equal(p2.status, 200)
    const p2Id = String(p2.data.playerId)

    // 3rd player rejected with 409
    const p3 = await callPvp({ action: 'join', code: 'SAGA01', name: 'Extra', avatar: 'itachi' })
    assert.equal(p3.status, 409)

    // Non-member GET returns 403
    const badGet = await getRoom(
      new Request('https://shinobibrain.vercel.app/api/saga-room?code=SAGA01&playerId=intruder'),
    )
    assert.equal(badGet.status, 403)

    // Host starts duel -> p1 goes first in Round 1
    const started = await callPvp({ action: 'start', code: 'SAGA01', playerId: p1Id })
    assert.equal(started.status, 200)

    // p2 acting out of turn gets 409
    const outOfTurn = await callPvp({
      action: 'act',
      code: 'SAGA01',
      playerId: p2Id,
      moveId: 'attack',
    })
    assert.equal(outOfTurn.status, 409)

    // Play turns until someone KOs
    let activeId = p1Id
    let status = 'battling'
    let guard = 0
    while (status === 'battling' && guard < 40) {
      guard++
      const r = await callPvp({
        action: 'act',
        code: 'SAGA01',
        playerId: activeId,
        moveId: guard % 2 === 1 ? 'fire_nova' : 'attack',
      })
      assert.equal(r.status, 200)
      const room = r.data.room as { status: string; activePlayerId: string | null; winnerId: string | null }
      status = room.status
      activeId = room.activePlayerId ?? ''
    }
    assert.equal(status, 'finished')
  })
})

describe('Shinobi Saga Leaderboard API (/api/saga-leaderboard)', () => {
  beforeEach(() => {
    __clearSagaLeaderboardMirrorForTests()
  })

  it('ranks power scores, deduplicates by clientId, and rejects invalid bounds', async () => {
    const bad = await postLb(
      new Request('https://shinobibrain.vercel.app/api/saga-leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'power',
          clientId: 'x',
          playerName: 'Cheater',
          avatar: 'itachi',
          level: 99,
          score: 5000,
        }),
      }),
    )
    assert.equal(bad.status, 400)

    for (const row of [
      { clientId: 'u1', playerName: 'Naruto', level: 8, score: 3100, bossesCleared: 4, pvpWins: 2 },
      { clientId: 'u2', playerName: 'Itachi', level: 12, score: 4950, bossesCleared: 6, pvpWins: 5 },
      { clientId: 'u1', playerName: 'Naruto', level: 10, score: 3800, bossesCleared: 5, pvpWins: 3 },
    ]) {
      const res = await postLb(
        new Request('https://shinobibrain.vercel.app/api/saga-leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: 'power', avatar: 'naruto', primaryElement: 'fire', ...row }),
        }),
      )
      assert.equal(res.status, 200)
    }

    const got = await getLb(
      new Request('https://shinobibrain.vercel.app/api/saga-leaderboard?category=power'),
    )
    assert.equal(got.status, 200)
    const data = (await got.json()) as { entries: { rank: number; playerName: string; score: number }[] }
    assert.deepEqual(
      data.entries.map((e) => [e.rank, e.playerName, e.score]),
      [
        [1, 'Itachi', 4950],
        [2, 'Naruto', 3800],
      ],
    )
  })
})
