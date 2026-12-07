import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import {
  __clearTypoLeaderboardMirrorForTests,
  GET as getTypoLb,
  POST as postTypoLb,
} from '../api/typo-leaderboard.ts'
import {
  createPlayerFighter,
  createTowerEnemy,
  resolveSagaTurn,
} from '../src/games/shinobi-saga/utils/combatEngine.ts'
import { buildHandSealBlitzRun } from '../src/games/shinobi-typo/data/handSeals.ts'
import { computeBingoBadges, computeShinobiRank } from '../src/utils/bingoBook.ts'

describe('Shinobi Typo Leaderboard API (/api/typo-leaderboard) & Hand-Seal Blitz', () => {
  beforeEach(() => {
    __clearTypoLeaderboardMirrorForTests()
  })

  it('builds Hand-Seal Blitz chains with valid words and Kanji badges', () => {
    const run = buildHandSealBlitzRun()
    assert.ok(run.seals.length >= 10)
    assert.equal(run.text, run.seals.map((s) => s.word).join(' '))
    assert.ok(run.seals.every((s) => s.word.length > 0 && s.kanji.length > 0))
  })

  it('ranks WPM scores, breaks ties by accuracy/time, deduplicates clientId, and validates bounds', async () => {
    const bad = await postTypoLb(
      new Request('https://shinobibrain.vercel.app/api/typo-leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'seals',
          clientId: 'c1',
          playerName: 'Bot',
          avatar: 'itachi',
          wpm: 999,
          accuracy: 100,
          elapsedSeconds: 5,
        }),
      }),
    )
    assert.equal(bad.status, 400)

    for (const row of [
      { clientId: 'p1', playerName: 'Naruto', wpm: 78, accuracy: 96, elapsedSeconds: 18.2 },
      { clientId: 'p2', playerName: 'Minato', wpm: 112, accuracy: 99, elapsedSeconds: 12.4 },
      { clientId: 'p1', playerName: 'Naruto', wpm: 91, accuracy: 98, elapsedSeconds: 15.1 },
    ]) {
      const res = await postTypoLb(
        new Request('https://shinobibrain.vercel.app/api/typo-leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: 'seals', avatar: 'naruto', ...row }),
        }),
      )
      assert.equal(res.status, 200)
    }

    const got = await getTypoLb(
      new Request('https://shinobibrain.vercel.app/api/typo-leaderboard?category=seals'),
    )
    assert.equal(got.status, 200)
    const board = (await got.json()) as {
      entries: { rank: number; playerName: string; wpm: number }[]
    }
    assert.deepEqual(
      board.entries.map((e) => [e.rank, e.playerName, e.wpm]),
      [
        [1, 'Minato', 112],
        [2, 'Naruto', 91],
      ],
    )
  })
})

describe('Shinobi Saga Spirit Summons, Survival Tower & Bingo Book Trophies', () => {
  it('executes Spirit Summons once per battle and scales Survival Tower floors', () => {
    const hero = createPlayerFighter({
      id: 'hero',
      name: 'Jiraiya',
      avatar: 'jiraiya',
      profile: {
        level: 6,
        xp: 0,
        ryo: 200,
        primaryElement: 'fire',
        secondaryElement: 'earth',
        equippedSummon: 'toad',
        weaponUpgrade: 3,
        vesselUpgrade: 2,
        bootsUpgrade: 1,
        missionsCleared: ['m1_rogue'],
        totalWins: 3,
        pvpWins: 1,
        bestBattleScore: 1200,
        bestTowerFloor: 2,
      },
    })

    const f1Enemy = createTowerEnemy(1, 6)
    const f6Enemy = createTowerEnemy(6, 6)
    assert.ok(f6Enemy.maxHp > f1Enemy.maxHp)
    assert.ok(f6Enemy.atk > f1Enemy.atk)

    // Cast Gamabunta Summon -> deals heavy fire damage, applies burn, marks summonUsed = true
    const sumTurn = resolveSagaTurn({
      actor: hero,
      target: f1Enemy,
      moveId: 'summon',
      rng: () => 0.1,
    })
    assert.equal(sumTurn.actor.summonUsed, true)
    assert.ok(sumTurn.event.damage > 0)
    assert.equal(sumTurn.event.statusApplied, 'burn')

    // Attempting summon a second time falls back to Katana Strike
    const repeatTurn = resolveSagaTurn({
      actor: sumTurn.actor,
      target: sumTurn.target,
      moveId: 'summon',
      rng: () => 0.5,
    })
    assert.equal(repeatTurn.event.moveName, 'Katana Strike')

    // Katsuyu Slug Summon heals HP + grants shield
    const sakura = { ...hero, hp: 100, summonId: 'slug' as const, summonUsed: false }
    const slugTurn = resolveSagaTurn({
      actor: sakura,
      target: f1Enemy,
      moveId: 'summon',
      rng: () => 0.5,
    })
    assert.ok(slugTurn.actor.hp > 100)
    assert.ok(slugTurn.actor.statuses.some((s) => s.type === 'shield'))
  })

  it('computes Shinobi Rank and Bingo Book badge unlocks accurately', () => {
    const matchRecords = {
      solo: {
        easy: { bestScore: 1400, bestTimeSeconds: 22, bestAccuracy: 95, gamesWon: 4 },
        medium: { bestScore: 2200, bestTimeSeconds: 38, bestAccuracy: 92, gamesWon: 3 },
        hard: { bestScore: 0, bestTimeSeconds: null, bestAccuracy: 0, gamesWon: 0 },
      },
      daily: { lastClearedDate: '2026-12-07', bestScoreToday: 1800, bestTimeToday: 40, totalDailyClears: 2 },
      race: { raceWins: 3, racesPlayed: 4, bestRaceScore: 3100 },
      bestComboStreak: 6,
    }
    const typoRecords = {
      bestWpm: 88,
      bestAccuracy: 99,
      racesCompleted: 6,
      multiplayerWins: 2,
      multiplayerRaces: 3,
      perDifficulty: {
        easy: { bestWpm: 88, bestAccuracy: 99, fastestSeconds: 14, racesCompleted: 4 },
        medium: { bestWpm: 72, bestAccuracy: 96, fastestSeconds: 22, racesCompleted: 2 },
        hard: { bestWpm: 0, bestAccuracy: 0, fastestSeconds: null, racesCompleted: 0 },
      },
    }
    const sagaProfile = {
      level: 9,
      xp: 120,
      ryo: 500,
      primaryElement: 'fire' as const,
      secondaryElement: 'lightning' as const,
      equippedSummon: 'snake' as const,
      weaponUpgrade: 3,
      vesselUpgrade: 2,
      bootsUpgrade: 2,
      missionsCleared: ['m1_rogue', 'm2_mist', 'm3_uchiha'],
      totalWins: 8,
      pvpWins: 2,
      bestBattleScore: 2400,
      bestTowerFloor: 4,
    }

    const rank = computeShinobiRank(matchRecords, typoRecords, sagaProfile)
    assert.equal(rank.title, 'HOKAGE')

    const badges = computeBingoBadges(matchRecords, typoRecords, sagaProfile)
    assert.equal(badges.length, 8)
    assert.ok(badges.every((b) => b.unlocked))
  })
})
