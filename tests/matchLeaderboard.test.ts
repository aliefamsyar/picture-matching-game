import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import {
  __clearMatchLeaderboardMirrorForTests,
  GET,
  POST,
  type LeaderboardResponseDTO,
} from '../api/match-leaderboard.ts'

async function postScore(payload: Record<string, unknown>): Promise<{
  status: number
  data: Record<string, unknown>
}> {
  const req = new Request('https://shinobibrain.vercel.app/api/match-leaderboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const res = await POST(req)
  return { status: res.status, data: (await res.json()) as Record<string, unknown> }
}

async function getBoard(
  category: string,
  date?: string,
): Promise<{ status: number; data: LeaderboardResponseDTO }> {
  const q = new URLSearchParams({ category })
  if (date) q.set('date', date)
  const req = new Request(`https://shinobibrain.vercel.app/api/match-leaderboard?${q.toString()}`)
  const res = await GET(req)
  return { status: res.status, data: (await res.json()) as LeaderboardResponseDTO }
}

describe('ShinobiMatch Leaderboard API (/api/match-leaderboard)', () => {
  beforeEach(() => {
    __clearMatchLeaderboardMirrorForTests()
  })

  it('ranks players by score desc, then fastest time asc, then accuracy desc across categories', async () => {
    await postScore({
      category: 'easy',
      clientId: 'p1',
      playerName: 'Naruto',
      avatar: 'naruto',
      score: 1850,
      elapsedSeconds: 32,
      accuracy: 85,
      moves: 10,
    })
    await postScore({
      category: 'easy',
      clientId: 'p2',
      playerName: 'Sasuke',
      avatar: 'sasuke',
      score: 2400,
      elapsedSeconds: 24,
      accuracy: 92,
      moves: 9,
    })
    // Same score as Sasuke, slower time -> ranks #2
    await postScore({
      category: 'easy',
      clientId: 'p3',
      playerName: 'Itachi',
      avatar: 'itachi',
      score: 2400,
      elapsedSeconds: 28,
      accuracy: 100,
      moves: 8,
    })
    // Separate category ('daily') must remain isolated
    await postScore({
      category: 'daily',
      dateKey: '2026-12-02',
      clientId: 'p4',
      playerName: 'Kakashi',
      avatar: 'kakashi',
      score: 3100,
      elapsedSeconds: 41,
      accuracy: 88,
      moves: 14,
    })

    const easy = await getBoard('easy')
    assert.equal(easy.status, 200)
    assert.deepEqual(
      easy.data.entries.map((e) => [e.rank, e.playerName, e.score, e.elapsedSeconds]),
      [
        [1, 'Sasuke', 2400, 24],
        [2, 'Itachi', 2400, 28],
        [3, 'Naruto', 1850, 32],
      ],
    )

    const daily = await getBoard('daily', '2026-12-02')
    assert.equal(daily.data.entries.length, 1)
    assert.equal(daily.data.entries[0].playerName, 'Kakashi')
    assert.equal(daily.data.entries[0].rank, 1)
  })

  it('deduplicates per clientId, keeping only personal best while upgrading higher scores', async () => {
    const first = await postScore({
      category: 'medium',
      clientId: 'solo_player',
      playerName: 'Jiraiya',
      avatar: 'jiraiya',
      score: 2100,
      elapsedSeconds: 50,
      accuracy: 80,
      moves: 15,
    })
    assert.equal(first.status, 200)
    assert.equal(first.data.accepted, true)

    // Lower score from same player should NOT replace best
    const lower = await postScore({
      category: 'medium',
      clientId: 'solo_player',
      playerName: 'Jiraiya',
      avatar: 'jiraiya',
      score: 1600,
      elapsedSeconds: 62,
      accuracy: 70,
      moves: 18,
    })
    assert.equal(lower.status, 200)
    assert.equal(lower.data.accepted, false)

    // Higher score upgrades existing slot without creating duplicate row
    const higher = await postScore({
      category: 'medium',
      clientId: 'solo_player',
      playerName: 'SageJiraiya',
      avatar: 'jiraiya',
      score: 2950,
      elapsedSeconds: 42,
      accuracy: 92,
      moves: 13,
    })
    assert.equal(higher.status, 200)
    assert.equal(higher.data.accepted, true)

    const board = await getBoard('medium')
    assert.equal(board.data.entries.length, 1)
    assert.equal(board.data.entries[0].playerName, 'SageJiraiya')
    assert.equal(board.data.entries[0].score, 2950)
  })

  it('enforces top-20 cap, replaces lowest score, and rejects invalid anti-cheat bounds', async () => {
    // Anti-cheat rejections
    const badCat = await postScore({
      category: 'invalid',
      clientId: 'x',
      playerName: 'Hacker',
      avatar: 'naruto',
      score: 1000,
      elapsedSeconds: 20,
      accuracy: 90,
      moves: 10,
    })
    assert.equal(badCat.status, 400)

    const zeroSec = await postScore({
      category: 'hard',
      clientId: 'x',
      playerName: 'Hacker',
      avatar: 'naruto',
      score: 5000,
      elapsedSeconds: 0,
      accuracy: 100,
      moves: 18,
    })
    assert.equal(zeroSec.status, 400)

    const impossibleMoves = await postScore({
      category: 'race',
      clientId: 'x',
      playerName: 'Hacker',
      avatar: 'naruto',
      score: 5000,
      elapsedSeconds: 80,
      accuracy: 100,
      moves: 5,
    })
    assert.equal(impossibleMoves.status, 400)

    // Fill 20 valid players on race board
    for (let i = 1; i <= 20; i++) {
      await postScore({
        category: 'race',
        clientId: `racer_${i}`,
        playerName: `Shinobi${i}`,
        avatar: 'naruto',
        score: 1000 + i * 100,
        elapsedSeconds: 120 - i,
        accuracy: 85,
        moves: 50,
      })
    }

    // 21st player with top score knocks out the lowest (#20)
    const champ = await postScore({
      category: 'race',
      clientId: 'hokage_champ',
      playerName: 'Minato',
      avatar: 'naruto',
      score: 9999,
      elapsedSeconds: 45,
      accuracy: 98,
      moves: 45,
    })
    assert.equal(champ.status, 200)
    assert.equal(champ.data.rank, 1)

    const raceBoard = await getBoard('race')
    assert.equal(raceBoard.data.entries.length, 20)
    assert.equal(raceBoard.data.entries[0].playerName, 'Minato')
    assert.equal(
      raceBoard.data.entries.some((e) => e.clientId === 'racer_1'),
      false,
    )
  })
})
