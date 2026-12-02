import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { GET as MATCH_GET, POST as MATCH_POST } from '../api/room.ts'
import { GET, POST, type TypoRoomSnapshot } from '../api/typo-room.ts'

async function postJson(body: Record<string, unknown>) {
  const req = new Request('https://shinobibrain.vercel.app/api/typo-room', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const res = await POST(req)
  const data = (await res.json()) as {
    room?: TypoRoomSnapshot
    error?: string
    reconnected?: boolean
    ok?: boolean
    remainingCount?: number
  }
  return { status: res.status, data }
}

async function getRoom(code: string, playerId: string) {
  const req = new Request(
    `https://shinobibrain.vercel.app/api/typo-room?code=${encodeURIComponent(code)}&playerId=${encodeURIComponent(playerId)}`,
    { method: 'GET' },
  )
  const res = await GET(req)
  const data = (await res.json()) as { room?: TypoRoomSnapshot; error?: string }
  return { status: res.status, data }
}

describe('Shinobi Typo Multiplayer API (2–6 Players, Server-Authoritative + 2s Smoke Blind)', () => {
  it('enforces 6-player max, room membership isolation, host controls, and no lobby passage leak', async () => {
    const created = await postJson({
      action: 'create',
      playerId: 'p1_host_test',
      playerName: 'Naruto',
      avatar: 'naruto',
      difficulty: 'easy',
      category: 'shinobi',
    })
    assert.equal(created.status, 200)
    const code = created.data.room!.code
    assert.equal(created.data.room!.status, 'lobby')
    assert.equal(created.data.room!.maxPlayers, 6)
    assert.equal(created.data.room!.passage, null) // never leak passage in lobby
    assert.equal(created.data.room!.players.length, 1)

    // Host cannot start solo (< 2 players)
    const soloStart = await postJson({
      action: 'start',
      code,
      playerId: 'p1_host_test',
    })
    assert.equal(soloStart.status, 409)

    // Join players 2, 3, 4, 5, 6
    const p2 = await postJson({ action: 'join', code, playerId: 'p2_sasuke', playerName: 'Sasuke', avatar: 'sasuke' })
    const p3 = await postJson({ action: 'join', code, playerId: 'p3_kakashi', playerName: 'Kakashi', avatar: 'kakashi' })
    const p4 = await postJson({ action: 'join', code, playerId: 'p4_itachi', playerName: 'Itachi', avatar: 'itachi' })
    const p5 = await postJson({ action: 'join', code, playerId: 'p5_jiraiya', playerName: 'Jiraiya', avatar: 'jiraiya' })
    const p6 = await postJson({ action: 'join', code, playerId: 'p6_sakura', playerName: 'Sakura', avatar: 'sakura' })
    assert.equal(p2.status, 200)
    assert.equal(p3.status, 200)
    assert.equal(p4.status, 200)
    assert.equal(p5.status, 200)
    assert.equal(p6.status, 200)
    assert.equal(p6.data.room!.players.length, 6)

    // 7th player is rejected (409 full)
    const p7 = await postJson({ action: 'join', code, playerId: 'p7_extra', playerName: 'Extra', avatar: 'sakura' })
    assert.equal(p7.status, 409)

    // Outsider cannot read room state (403)
    const outsiderGet = await getRoom(code, 'p7_extra')
    assert.equal(outsiderGet.status, 403)

    // Non-host cannot update settings or start race (403)
    const nonHostSettings = await postJson({
      action: 'settings',
      code,
      playerId: 'p2_sasuke',
      difficulty: 'hard',
    })
    assert.equal(nonHostSettings.status, 403)

    const nonHostStart = await postJson({
      action: 'start',
      code,
      playerId: 'p2_sasuke',
    })
    assert.equal(nonHostStart.status, 403)

    // Ready toggle works for joined player
    const readyRes = await postJson({
      action: 'ready',
      code,
      playerId: 'p2_sasuke',
      ready: true,
    })
    assert.equal(readyRes.status, 200)
    assert.equal(readyRes.data.room!.players.find((p) => p.id === 'p2_sasuke')?.ready, true)

    // Host leaving automatically promotes next player to host
    const hostLeave = await postJson({ action: 'leave', code, playerId: 'p1_host_test' })
    assert.equal(hostLeave.status, 200)
    assert.equal(hostLeave.data.remainingCount, 5)
    const afterLeave = await getRoom(code, 'p2_sasuke')
    assert.equal(afterLeave.status, 200)
    assert.equal(afterLeave.data.room!.hostId, 'p2_sasuke')
  })

  it('runs a full 6-player synchronized race with anti-cheat validation, 2s Smoke Blind skill, reconnect, and rankings', async () => {
    const created = await postJson({
      action: 'create',
      playerId: 'race_p1',
      playerName: 'Naruto',
      avatar: 'naruto',
      difficulty: 'easy',
      category: 'shinobi',
    })
    const code = created.data.room!.code

    await postJson({ action: 'join', code, playerId: 'race_p2', playerName: 'Sasuke', avatar: 'sasuke' })
    await postJson({ action: 'join', code, playerId: 'race_p3', playerName: 'Kakashi', avatar: 'kakashi' })
    await postJson({ action: 'join', code, playerId: 'race_p4', playerName: 'Sakura', avatar: 'sakura' })
    await postJson({ action: 'join', code, playerId: 'race_p5', playerName: 'Itachi', avatar: 'itachi' })
    await postJson({ action: 'join', code, playerId: 'race_p6', playerName: 'Jiraiya', avatar: 'jiraiya' })

    // Host starts synchronized countdown
    const started = await postJson({ action: 'start', code, playerId: 'race_p1' })
    assert.equal(started.status, 200)
    assert.equal(started.data.room!.status, 'countdown')
    assert.ok(started.data.room!.passage && started.data.room!.passage.text.length > 20)
    const passageText = started.data.room!.passage!.text

    // Early submission & skill during countdown are rejected (409)
    const premature = await postJson({
      action: 'progress',
      code,
      playerId: 'race_p1',
      typedText: passageText.slice(0, 10),
      totalKeystrokes: 10,
      totalErrors: 0,
    })
    assert.equal(premature.status, 409)
    const prematureSkill = await postJson({
      action: 'skill',
      code,
      playerId: 'race_p1',
      skill: 'blind',
    })
    assert.equal(prematureSkill.status, 409)

    // Wait for synchronized server countdown (3.5s) to open the race
    await new Promise((resolve) => setTimeout(resolve, 3600))

    // Player 1 casts 2-second Smoke Blind Jutsu on all 5 rivals
    const castBlind = await postJson({
      action: 'skill',
      code,
      playerId: 'race_p1',
      skill: 'blind',
    })
    assert.equal(castBlind.status, 200)
    const castRoom = castBlind.data.room!
    const caster = castRoom.players.find((p) => p.id === 'race_p1')!
    const victim = castRoom.players.find((p) => p.id === 'race_p2')!
    assert.equal(caster.blindedUntil, null, 'Caster must not blind self')
    assert.equal(caster.skillCharges, 0)
    assert.ok(victim.blindedUntil && victim.blindedUntil > castRoom.serverNow)
    assert.ok(victim.blindedUntil - castRoom.serverNow <= 2100)
    assert.equal(victim.blindedBy, 'Naruto')

    // Player 2 casts Shadow Clone (+10 chars & 3s Chakra Shield, also cleanses blind on self!)
    const castClone = await postJson({
      action: 'skill',
      code,
      playerId: 'race_p2',
      skill: 'clone',
    })
    assert.equal(castClone.status, 200)
    const p2AfterClone = castClone.data.room!.players.find((p) => p.id === 'race_p2')!
    assert.equal(p2AfterClone.blindedUntil, null, 'Shadow Clone must cleanse active debuffs on self')
    assert.ok(p2AfterClone.shieldUntil && p2AfterClone.shieldUntil > castClone.data.room!.serverNow)

    // Player 3 casts Tsukuyomi Wave (2.5s): hits unshielded rivals, BLOCKED by Player 2's Chakra Shield!
    const castTsukuyomi = await postJson({
      action: 'skill',
      code,
      playerId: 'race_p3',
      skill: 'tsukuyomi',
    })
    assert.equal(castTsukuyomi.status, 200)
    const p2AfterTsu = castTsukuyomi.data.room!.players.find((p) => p.id === 'race_p2')!
    const p4AfterTsu = castTsukuyomi.data.room!.players.find((p) => p.id === 'race_p4')!
    assert.equal(p2AfterTsu.tsukuyomiUntil, null, 'Chakra Shield must block Tsukuyomi')
    assert.ok(p4AfterTsu.tsukuyomiUntil && p4AfterTsu.tsukuyomiUntil > castTsukuyomi.data.room!.serverNow)

    // Player 4 casts Chidori Freeze (1.5s): freezes unshielded rivals, BLOCKED by Player 2's Shield!
    const castFreeze = await postJson({
      action: 'skill',
      code,
      playerId: 'race_p4',
      skill: 'freeze',
    })
    assert.equal(castFreeze.status, 200)
    const p2AfterFreeze = castFreeze.data.room!.players.find((p) => p.id === 'race_p2')!
    const p5AfterFreeze = castFreeze.data.room!.players.find((p) => p.id === 'race_p5')!
    assert.equal(p2AfterFreeze.frozenUntil, null, 'Chakra Shield must block Chidori Freeze')
    assert.ok(p5AfterFreeze.frozenUntil && p5AfterFreeze.frozenUntil > castFreeze.data.room!.serverNow)

    // Re-casting immediately with 0 charges fails (409)
    const noCharge = await postJson({
      action: 'skill',
      code,
      playerId: 'race_p1',
      skill: 'blind',
    })
    assert.equal(noCharge.status, 409)

    // Client tries to spoof WPM=9999 with only 5 typed chars — server must ignore fake WPM
    const spoofAttempt = await postJson({
      action: 'progress',
      code,
      playerId: 'race_p2',
      typedText: passageText.slice(0, 5),
      totalKeystrokes: 5,
      totalErrors: 0,
      wpm: 9999,
      progress: 100,
      finished: true,
    })
    assert.equal(spoofAttempt.status, 200)
    const p2State = spoofAttempt.data.room!.players.find((p) => p.id === 'race_p2')!
    assert.ok(p2State.wpm < 300, 'Server must ignore spoofed client WPM')
    assert.equal(p2State.finished, false, 'Server must ignore spoofed finished flag')
    assert.equal('typedText' in p2State, false, 'Snapshot must never expose rival typedText')

    // Reaching 50% unlocks 1 bonus Smoke Blind charge for caster
    const halfWay = await postJson({
      action: 'progress',
      code,
      playerId: 'race_p1',
      typedText: passageText.slice(0, Math.ceil(passageText.length * 0.6)),
      totalKeystrokes: Math.ceil(passageText.length * 0.6),
      totalErrors: 0,
    })
    assert.equal(halfWay.data.room!.players.find((p) => p.id === 'race_p1')?.skillCharges, 1)

    // Reconnection test: existing player rejoins mid-race seamlessly
    const reconnect = await postJson({
      action: 'join',
      code,
      playerId: 'race_p3',
      playerName: 'Kakashi',
      avatar: 'kakashi',
    })
    assert.equal(reconnect.status, 200)
    assert.equal(reconnect.data.reconnected, true)

    // All 6 players finish in deterministic order: p2 -> p1 -> p5 -> p4 -> p6 -> p3
    const f1 = await postJson({ action: 'progress', code, playerId: 'race_p2', typedText: passageText, totalKeystrokes: passageText.length + 2, totalErrors: 2 })
    assert.equal(f1.data.room!.winnerName, 'Sasuke')
    assert.equal(f1.data.room!.players.find((p) => p.id === 'race_p2')?.rank, 1)

    await postJson({ action: 'progress', code, playerId: 'race_p1', typedText: passageText, totalKeystrokes: passageText.length, totalErrors: 0 })
    await postJson({ action: 'progress', code, playerId: 'race_p5', typedText: passageText, totalKeystrokes: passageText.length, totalErrors: 0 })
    await postJson({ action: 'progress', code, playerId: 'race_p4', typedText: passageText, totalKeystrokes: passageText.length + 1, totalErrors: 1 })
    await postJson({ action: 'progress', code, playerId: 'race_p6', typedText: passageText, totalKeystrokes: passageText.length + 1, totalErrors: 1 })
    const finalRes = await postJson({ action: 'progress', code, playerId: 'race_p3', typedText: passageText, totalKeystrokes: passageText.length + 3, totalErrors: 3 })

    const finishedRoom = finalRes.data.room!
    assert.equal(finishedRoom.status, 'finished')
    assert.equal(finishedRoom.winnerId, 'race_p2')
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p2')?.rank, 1)
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p1')?.rank, 2)
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p5')?.rank, 3)
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p4')?.rank, 4)
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p6')?.rank, 5)
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p3')?.rank, 6)

    // Rematch launches round 2 with fresh progress & 1 starting Smoke Blind charge
    const rematch = await postJson({ action: 'rematch', code, playerId: 'race_p1' })
    assert.equal(rematch.status, 200)
    assert.equal(rematch.data.room!.round, 2)
    assert.equal(rematch.data.room!.status, 'countdown')
    assert.equal(rematch.data.room!.players.every((p) => p.progress === 0 && !p.finished && p.skillCharges === 1), true)
  })

  it('completes a 2-player race and a 3-player race where one player leaves mid-race', async () => {
    // Launch both rooms in parallel so countdown wait is shared (3.6s total)
    const r2 = await postJson({
      action: 'create',
      playerId: 'two_p1',
      playerName: 'Naruto',
      avatar: 'naruto',
      difficulty: 'easy',
      category: 'anime',
    })
    const code2 = r2.data.room!.code
    await postJson({ action: 'join', code: code2, playerId: 'two_p2', playerName: 'Sasuke', avatar: 'sasuke' })
    const start2 = await postJson({ action: 'start', code: code2, playerId: 'two_p1' })
    const text2 = start2.data.room!.passage!.text

    const r3 = await postJson({
      action: 'create',
      playerId: 'three_p1',
      playerName: 'Jiraiya',
      avatar: 'jiraiya',
      difficulty: 'easy',
      category: 'technology',
    })
    const code3 = r3.data.room!.code
    await postJson({ action: 'join', code: code3, playerId: 'three_p2', playerName: 'Kakashi', avatar: 'kakashi' })
    await postJson({ action: 'join', code: code3, playerId: 'three_p3', playerName: 'Sakura', avatar: 'sakura' })
    const start3 = await postJson({ action: 'start', code: code3, playerId: 'three_p1' })
    const text3 = start3.data.room!.passage!.text

    await new Promise((resolve) => setTimeout(resolve, 3600))

    // 2-player race: live partial progress then finish
    const mid2 = await postJson({
      action: 'progress',
      code: code2,
      playerId: 'two_p1',
      typedText: text2.slice(0, Math.floor(text2.length / 2)),
      totalKeystrokes: Math.floor(text2.length / 2),
      totalErrors: 0,
    })
    assert.ok(mid2.data.room!.players.find((p) => p.id === 'two_p1')!.progress >= 45)

    await postJson({
      action: 'progress',
      code: code2,
      playerId: 'two_p1',
      typedText: text2,
      totalKeystrokes: text2.length,
      totalErrors: 0,
    })
    const end2 = await postJson({
      action: 'progress',
      code: code2,
      playerId: 'two_p2',
      typedText: text2,
      totalKeystrokes: text2.length + 1,
      totalErrors: 1,
    })
    assert.equal(end2.data.room!.status, 'finished')
    assert.equal(end2.data.room!.winnerName, 'Naruto')
    assert.equal(end2.data.room!.players.find((p) => p.id === 'two_p1')?.rank, 1)
    assert.equal(end2.data.room!.players.find((p) => p.id === 'two_p2')?.rank, 2)

    // 3-player race: player 3 leaves mid-race, remaining 2 finish cleanly
    const leave3 = await postJson({ action: 'leave', code: code3, playerId: 'three_p3' })
    assert.equal(leave3.status, 200)
    assert.equal(leave3.data.remainingCount, 2)

    await postJson({
      action: 'progress',
      code: code3,
      playerId: 'three_p2',
      typedText: text3,
      totalKeystrokes: text3.length,
      totalErrors: 0,
    })
    const end3 = await postJson({
      action: 'progress',
      code: code3,
      playerId: 'three_p1',
      typedText: text3,
      totalKeystrokes: text3.length,
      totalErrors: 0,
    })
    assert.equal(end3.data.room!.status, 'finished')
    assert.equal(end3.data.room!.winnerName, 'Kakashi')
    assert.equal(end3.data.room!.players.length, 2)
  })
})

describe('Platform routing config & ShinobiMatch /api/room regression', () => {
  it('routes /, /shinobimatch, and /shinobi-typo to SPA while keeping /api/* endpoints open', () => {
    const raw = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
      rewrites: { source: string; destination: string }[]
    }
    const spaRule = raw.rewrites[0]
    assert.equal(spaRule.destination, '/index.html')
    const re = new RegExp(`^${spaRule.source}$`)

    assert.equal(re.test('/'), true)
    assert.equal(re.test('/shinobimatch'), true)
    assert.equal(re.test('/shinobi-typo'), true)
    assert.equal(re.test('/api/room'), false)
    assert.equal(re.test('/api/typo-room'), false)
  })

  it('supports up to 6 players in ShinobiMatch /api/room and rejects a 7th player', async () => {
    const code = 'SM9876'
    const ids = ['sm_p1', 'sm_p2', 'sm_p3', 'sm_p4', 'sm_p5', 'sm_p6']
    for (let i = 0; i < ids.length; i++) {
      const req = new Request('https://shinobibrain.vercel.app/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'join',
          code,
          playerId: ids[i],
          playerName: `Shinobi ${i + 1}`,
          avatar: 'naruto',
        }),
      })
      const res = await MATCH_POST(req)
      assert.equal(res.status, 200)
    }

    // 7th player rejected (409)
    const p7Res = await MATCH_POST(
      new Request('https://shinobibrain.vercel.app/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'join',
          code,
          playerId: 'sm_p7_full',
          playerName: 'Extra',
          avatar: 'sakura',
        }),
      }),
    )
    assert.equal(p7Res.status, 409)

    const pollRes = await MATCH_GET(
      new Request(`https://shinobibrain.vercel.app/api/room?code=${code}&playerId=sm_p1`),
    )
    assert.equal(pollRes.status, 200)
    const pollData = (await pollRes.json()) as {
      room: { status: string; hostOnline: boolean; guestOnline: boolean; players: unknown[]; maxPlayers: number }
    }
    assert.equal(pollData.room.status, 'connected')
    assert.equal(pollData.room.maxPlayers, 6)
    assert.equal(pollData.room.players.length, 6)
    assert.equal(pollData.room.hostOnline, true)
    assert.equal(pollData.room.guestOnline, true)
  })
})
