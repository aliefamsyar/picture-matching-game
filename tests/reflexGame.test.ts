import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import {
  __clearReflexLeaderboardMirrorForTests,
  GET as getLb,
  POST as postLb,
} from '../api/reflex-leaderboard.ts'
import {
  __clearReflexRoomMirrorForTests,
  GET as getRoom,
  POST as postRoom,
} from '../api/reflex-room.ts'
import {
  calculateAvgReactionMs,
  calculateReflexAccuracy,
  computeStreakMultiplier,
  createSeededRng,
  REFLEX_DIFFICULTY_CONFIGS,
  scoreDecoyPenalty,
  scoreTargetHit,
  spawnReflexTarget,
} from '../src/games/shinobi-reflex/utils/reflexLogic.ts'

async function callRoom(body: Record<string, unknown>) {
  const req = new Request('https://shinobibrain.vercel.app/api/reflex-room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const res = await postRoom(req)
  return { status: res.status, data: (await res.json()) as Record<string, unknown> }
}

async function fetchRoom(code: string, playerId?: string) {
  const q = new URLSearchParams({ code })
  if (playerId) q.set('playerId', playerId)
  const req = new Request(`https://shinobibrain.vercel.app/api/reflex-room?${q.toString()}`)
  const res = await getRoom(req)
  return { status: res.status, data: (await res.json()) as Record<string, unknown> }
}

describe('Shinobi Reflex core scoring & deterministic target generation', () => {
  it('computes streak multipliers, speed-scaled hit points, decoy penalties, and accuracy cleanly', () => {
    assert.equal(computeStreakMultiplier(1), 1)
    assert.equal(computeStreakMultiplier(5), 2)
    assert.equal(computeStreakMultiplier(10), 3)
    assert.equal(computeStreakMultiplier(15), 4)

    const fastHit = scoreTargetHit('bullseye', 240, 5)
    const slowHit = scoreTargetHit('bullseye', 720, 1)
    const goldenHit = scoreTargetHit('golden', 320, 10)
    assert.ok(fastHit.points > slowHit.points)
    assert.ok(goldenHit.points > fastHit.points)
    assert.equal(scoreDecoyPenalty(), -120)
    assert.equal(calculateReflexAccuracy(18, 1, 1), 90)
    assert.equal(calculateAvgReactionMs([200, 300, 400]), 300)
  })

  it('produces identical deterministic target spawns from the same multiplayer seed', () => {
    const rngA = createSeededRng(77777)
    const rngB = createSeededRng(77777)
    const cfg = REFLEX_DIFFICULTY_CONFIGS.hard
    const tA = spawnReflexTarget({ rng: rngA, config: cfg, now: 1000, seq: 1, existing: [] })
    const tB = spawnReflexTarget({ rng: rngB, config: cfg, now: 1000, seq: 1, existing: [] })
    assert.deepEqual(tA, tB)
    assert.ok(tA.x >= 10 && tA.x <= 90)
    assert.ok(tA.y >= 14 && tA.y <= 86)
  })
})

describe('Shinobi Reflex Multiplayer API (/api/reflex-room — 2–6 Players + Skills)', () => {
  beforeEach(() => {
    __clearReflexRoomMirrorForTests()
  })

  it('enforces 6-player max, 7th-player 409, membership isolation, and host promotion on leave', async () => {
    const host = await callRoom({
      action: 'create',
      code: 'RFX601',
      name: 'Naruto',
      avatar: 'naruto',
      difficulty: 'medium',
    })
    assert.equal(host.status, 200)
    const hostId = String(host.data.playerId)

    const joinedIds: string[] = [hostId]
    for (let i = 2; i <= 6; i++) {
      const r = await callRoom({
        action: 'join',
        code: 'RFX601',
        name: `Ninja${i}`,
        avatar: 'sasuke',
      })
      assert.equal(r.status, 200)
      joinedIds.push(String(r.data.playerId))
    }

    // 7th player rejected with 409
    const seventh = await callRoom({
      action: 'join',
      code: 'RFX601',
      name: 'Extra',
      avatar: 'itachi',
    })
    assert.equal(seventh.status, 409)

    // Non-member poll returns 403
    const intruder = await fetchRoom('RFX601', 'intruder_99')
    assert.equal(intruder.status, 403)

    // Non-host start returns 403
    const badStart = await callRoom({
      action: 'start',
      code: 'RFX601',
      playerId: joinedIds[1],
    })
    assert.equal(badStart.status, 403)

    // Host leaves -> Player 2 promoted to host
    const left = await callRoom({
      action: 'leave',
      code: 'RFX601',
      playerId: hostId,
    })
    assert.equal(left.status, 200)
    const roomAfter = left.data.room as { players: { id: string; isHost: boolean }[] }
    assert.equal(roomAfter.players.length, 5)
    assert.equal(roomAfter.players[0].id, joinedIds[1])
    assert.equal(roomAfter.players[0].isHost, true)
  })

  it('synchronizes start, live scores, rankings, and Smoke/Trap skills between players', async () => {
    const p1 = await callRoom({
      action: 'create',
      code: 'DUEL99',
      name: 'Kakashi',
      avatar: 'kakashi',
      difficulty: 'hard',
    })
    const p2 = await callRoom({
      action: 'join',
      code: 'DUEL99',
      name: 'Itachi',
      avatar: 'itachi',
    })
    const p1Id = String(p1.data.playerId)
    const p2Id = String(p2.data.playerId)

    const started = await callRoom({ action: 'start', code: 'DUEL99', playerId: p1Id })
    assert.equal(started.status, 200)
    const startSnap = started.data.room as { status: string; roundSeed: number }
    assert.equal(startSnap.status, 'countdown')
    assert.ok(startSnap.roundSeed > 0)

    // Wait out 3.5s countdown so duel is actively playing
    await new Promise((r) => setTimeout(r, 3600))

    // Cast smoke skill from p1 -> affects p2
    const cast = await callRoom({
      action: 'skill',
      code: 'DUEL99',
      playerId: p1Id,
      skill: 'smoke',
    })
    assert.equal(cast.status, 200)

    await callRoom({
      action: 'progress',
      code: 'DUEL99',
      playerId: p1Id,
      score: 2100,
      hits: 14,
      misses: 1,
      decoyHits: 0,
      streak: 8,
      bestStreak: 8,
      avgReactionMs: 280,
      accuracy: 93,
      finished: false,
    })
    const prog2 = await callRoom({
      action: 'progress',
      code: 'DUEL99',
      playerId: p2Id,
      score: 2650,
      hits: 17,
      misses: 0,
      decoyHits: 0,
      streak: 12,
      bestStreak: 12,
      avgReactionMs: 245,
      accuracy: 100,
      finished: false,
    })
    assert.equal(prog2.status, 200)
    const snap = prog2.data.room as {
      players: { id: string; rank: number; smokeUntil: number }[]
    }
    const r1 = snap.players.find((p) => p.id === p1Id)!
    const r2 = snap.players.find((p) => p.id === p2Id)!
    assert.equal(r2.rank, 1)
    assert.equal(r1.rank, 2)
    assert.ok(r2.smokeUntil > Date.now() - 2500)
  })
})

describe('Shinobi Reflex Leaderboard API (/api/reflex-leaderboard)', () => {
  beforeEach(() => {
    __clearReflexLeaderboardMirrorForTests()
  })

  it('ranks scores, deduplicates by clientId, and validates anti-cheat bounds', async () => {
    const bad = await postLb(
      new Request('https://shinobibrain.vercel.app/api/reflex-leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'hard',
          clientId: 'cheat',
          playerName: 'Bot',
          avatar: 'naruto',
          score: 3000,
          avgReactionMs: 10, // impossible <80ms
          accuracy: 100,
          hits: 10,
        }),
      }),
    )
    assert.equal(bad.status, 400)

    for (const row of [
      { clientId: 'a', playerName: 'Naruto', score: 2400, avgReactionMs: 310, accuracy: 92, hits: 18 },
      { clientId: 'b', playerName: 'Minato', score: 4200, avgReactionMs: 215, accuracy: 98, hits: 25 },
      { clientId: 'a', playerName: 'Naruto', score: 3100, avgReactionMs: 270, accuracy: 95, hits: 21 },
    ]) {
      const r = await postLb(
        new Request('https://shinobibrain.vercel.app/api/reflex-leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: 'hard', avatar: 'naruto', ...row }),
        }),
      )
      assert.equal(r.status, 200)
    }

    const res = await getLb(
      new Request('https://shinobibrain.vercel.app/api/reflex-leaderboard?category=hard'),
    )
    assert.equal(res.status, 200)
    const data = (await res.json()) as { entries: { rank: number; playerName: string; score: number }[] }
    assert.deepEqual(
      data.entries.map((e) => [e.rank, e.playerName, e.score]),
      [
        [1, 'Minato', 4200],
        [2, 'Naruto', 3100],
      ],
    )
  })
})
