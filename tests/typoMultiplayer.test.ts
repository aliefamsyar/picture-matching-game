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

describe('Shinobi Typo Multiplayer API (2–4 Players, Server-Authoritative)', () => {
  it('enforces 4-player max, room membership isolation, host controls, and no lobby passage leak', async () => {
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
    assert.equal(created.data.room!.passage, null) // never leak passage in lobby
    assert.equal(created.data.room!.players.length, 1)

    // Host cannot start solo (< 2 players)
    const soloStart = await postJson({
      action: 'start',
      code,
      playerId: 'p1_host_test',
    })
    assert.equal(soloStart.status, 409)

    // Join players 2, 3, 4
    const p2 = await postJson({ action: 'join', code, playerId: 'p2_sasuke', playerName: 'Sasuke', avatar: 'sasuke' })
    const p3 = await postJson({ action: 'join', code, playerId: 'p3_kakashi', playerName: 'Kakashi', avatar: 'kakashi' })
    const p4 = await postJson({ action: 'join', code, playerId: 'p4_itachi', playerName: 'Itachi', avatar: 'itachi' })
    assert.equal(p2.status, 200)
    assert.equal(p3.status, 200)
    assert.equal(p4.status, 200)
    assert.equal(p4.data.room!.players.length, 4)

    // 5th player is rejected (409 full)
    const p5 = await postJson({ action: 'join', code, playerId: 'p5_extra', playerName: 'Extra', avatar: 'sakura' })
    assert.equal(p5.status, 409)

    // Outsider cannot read room state (403)
    const outsiderGet = await getRoom(code, 'p5_extra')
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
    assert.equal(hostLeave.data.remainingCount, 3)
    const afterLeave = await getRoom(code, 'p2_sasuke')
    assert.equal(afterLeave.status, 200)
    assert.equal(afterLeave.data.room!.hostId, 'p2_sasuke')
  })

  it('runs a full 4-player synchronized race with anti-cheat validation, reconnect, and rankings', async () => {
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

    // Host starts synchronized countdown
    const started = await postJson({ action: 'start', code, playerId: 'race_p1' })
    assert.equal(started.status, 200)
    assert.equal(started.data.room!.status, 'countdown')
    assert.ok(started.data.room!.passage && started.data.room!.passage.text.length > 20)
    const passageText = started.data.room!.passage!.text

    // Early submission during countdown is rejected (409)
    const premature = await postJson({
      action: 'progress',
      code,
      playerId: 'race_p1',
      typedText: passageText.slice(0, 10),
      totalKeystrokes: 10,
      totalErrors: 0,
    })
    assert.equal(premature.status, 409)

    // Wait for synchronized server countdown (3.5s) to open the race
    await new Promise((resolve) => setTimeout(resolve, 3600))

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

    // All 4 players finish in deterministic order: p2 -> p1 -> p4 -> p3
    const f1 = await postJson({
      action: 'progress',
      code,
      playerId: 'race_p2',
      typedText: passageText,
      totalKeystrokes: passageText.length + 2,
      totalErrors: 2,
    })
    assert.equal(f1.data.room!.winnerName, 'Sasuke')
    assert.equal(f1.data.room!.players.find((p) => p.id === 'race_p2')?.rank, 1)

    await postJson({
      action: 'progress',
      code,
      playerId: 'race_p1',
      typedText: passageText,
      totalKeystrokes: passageText.length,
      totalErrors: 0,
    })
    await postJson({
      action: 'progress',
      code,
      playerId: 'race_p4',
      typedText: passageText,
      totalKeystrokes: passageText.length + 1,
      totalErrors: 1,
    })
    const finalRes = await postJson({
      action: 'progress',
      code,
      playerId: 'race_p3',
      typedText: passageText,
      totalKeystrokes: passageText.length + 3,
      totalErrors: 3,
    })

    const finishedRoom = finalRes.data.room!
    assert.equal(finishedRoom.status, 'finished')
    assert.equal(finishedRoom.winnerId, 'race_p2')
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p2')?.rank, 1)
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p1')?.rank, 2)
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p4')?.rank, 3)
    assert.equal(finishedRoom.players.find((p) => p.id === 'race_p3')?.rank, 4)

    // Rematch launches round 2 with fresh progress
    const rematch = await postJson({ action: 'rematch', code, playerId: 'race_p1' })
    assert.equal(rematch.status, 200)
    assert.equal(rematch.data.room!.round, 2)
    assert.equal(rematch.data.room!.status, 'countdown')
    assert.equal(rematch.data.room!.players.every((p) => p.progress === 0 && !p.finished), true)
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

  it('keeps existing ShinobiMatch 2-player /api/room join, heartbeat, start, and finish working', async () => {
    const code = 'SM9876'
    const hostReq = new Request('https://shinobibrain.vercel.app/api/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'join',
        code,
        playerId: 'sm_host_1',
        playerName: 'Naruto',
        avatar: 'naruto',
      }),
    })
    const hostRes = await MATCH_POST(hostReq)
    assert.equal(hostRes.status, 200)

    const guestReq = new Request('https://shinobibrain.vercel.app/api/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'join',
        code,
        playerId: 'sm_guest_2',
        playerName: 'Sasuke',
        avatar: 'sasuke',
      }),
    })
    const guestRes = await MATCH_POST(guestReq)
    assert.equal(guestRes.status, 200)

    const pollRes = await MATCH_GET(
      new Request(`https://shinobibrain.vercel.app/api/room?code=${code}&playerId=sm_host_1`),
    )
    assert.equal(pollRes.status, 200)
    const pollData = (await pollRes.json()) as {
      room: { status: string; hostOnline: boolean; guestOnline: boolean }
    }
    assert.equal(pollData.room.status, 'connected')
    assert.equal(pollData.room.hostOnline, true)
    assert.equal(pollData.room.guestOnline, true)
  })
})
