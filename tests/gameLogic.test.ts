import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { CARD_PICTURES } from '../src/data/cardPictures.ts'
import { DIFFICULTY_CONFIGS, MULTIPLAYER_RACE_LEVELS } from '../src/data/gameConfig.ts'
import {
  createSeededDeck,
  createShuffledDeck,
  getTodayDateKey,
  shuffleUnmatchedCards,
} from '../src/utils/deck.ts'
import { buildInviteUrl, generateRoomCode } from '../src/utils/room.ts'
import {
  calculateAccuracy,
  calculateCompletionBonus,
  calculateRaceMatchPoints,
  calculateSoloMatchPoints,
  formatTime,
} from '../src/utils/scoring.ts'
import {
  createDefaultRecords,
  loadPlayerRecords,
  loadUserPreferences,
  recordBestCombo,
  recordDailyWin,
  recordRaceResult,
  recordSoloWin,
  resetPlayerRecords,
  saveUserPreferences,
} from '../src/utils/storage.ts'

function installMockLocalStorage() {
  const store = new Map<string, string>()
  const mockWindow = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
      removeItem: (key: string) => {
        store.delete(key)
      },
      clear: () => {
        store.clear()
      },
    },
  }
  ;(globalThis as unknown as { window: typeof mockWindow }).window = mockWindow
  return store
}

describe('Game configuration integrity', () => {
  it('provides enough unique anime picture cards for Hard mode (18 pairs)', () => {
    assert.ok(CARD_PICTURES.length >= 18)
    const uniquePairIds = new Set(CARD_PICTURES.map((p) => p.pairId))
    assert.equal(uniquePairIds.size, CARD_PICTURES.length)
  })

  it('has mathematically valid grids for all Solo difficulties', () => {
    for (const config of Object.values(DIFFICULTY_CONFIGS)) {
      assert.equal(config.rows * config.cols, config.pairs * 2)
    }
  })

  it('has 4 ascending Multiplayer Race levels with valid grids', () => {
    assert.equal(MULTIPLAYER_RACE_LEVELS.length, 4)
    MULTIPLAYER_RACE_LEVELS.forEach((lvl, idx) => {
      assert.equal(lvl.level, idx + 1)
      assert.equal(lvl.rows * lvl.cols, lvl.pairs * 2)
      if (idx > 0) {
        assert.ok(lvl.pairs > MULTIPLAYER_RACE_LEVELS[idx - 1].pairs)
      }
    })
  })
})

describe('Deck randomization, seeded daily deck, and shuffle logic', () => {
  it('builds valid paired decks for Easy, Medium, Hard, and all 4 Race levels', () => {
    for (const pairCount of [6, 8, 10, 12, 18]) {
      const deck = createShuffledDeck(pairCount)
      assert.equal(deck.length, pairCount * 2)

      const idSet = new Set(deck.map((card) => card.id))
      assert.equal(idSet.size, deck.length)

      const counts = new Map<string, number>()
      for (const card of deck) {
        assert.equal(card.isFlipped, false)
        assert.equal(card.isMatched, false)
        counts.set(card.pairId, (counts.get(card.pairId) ?? 0) + 1)
      }

      assert.equal(counts.size, pairCount)
      for (const count of counts.values()) {
        assert.equal(count, 2)
      }
    }
  })

  it('builds deterministic identical daily decks for the same date seed', () => {
    const dayKey = getTodayDateKey(new Date('2026-12-02T12:00:00Z'))
    assert.equal(dayKey, '2026-12-02')

    const deckA = createSeededDeck(12, dayKey)
    const deckB = createSeededDeck(12, dayKey)
    const deckNextDay = createSeededDeck(12, '2026-12-03')

    assert.equal(deckA.length, 24)
    assert.deepEqual(
      deckA.map((c) => c.pairId),
      deckB.map((c) => c.pairId),
    )
    assert.notDeepEqual(
      deckA.map((c) => c.pairId),
      deckNextDay.map((c) => c.pairId),
    )
  })

  it('keeps matched cards locked in place when shuffling remaining unmatched cards', () => {
    const deck = createShuffledDeck(8)
    const targetPairId = deck[0].pairId
    const marked = deck.map((card, index) =>
      card.pairId === targetPairId
        ? { ...card, isMatched: true, isFlipped: true }
        : index === 3
          ? { ...card, isFlipped: true }
          : card,
    )

    const matchedSlots = marked
      .map((card, idx) => (card.isMatched ? { idx, id: card.id } : null))
      .filter((x): x is { idx: number; id: string } => x !== null)

    const reshuffled = shuffleUnmatchedCards(marked)
    assert.equal(reshuffled.length, marked.length)

    for (const slot of matchedSlots) {
      assert.equal(reshuffled[slot.idx].id, slot.id)
      assert.equal(reshuffled[slot.idx].isMatched, true)
    }

    for (const card of reshuffled) {
      if (!card.isMatched) {
        assert.equal(card.isFlipped, false)
      }
    }
  })
})

describe('Scoring, accuracy, and time formatting', () => {
  it('formats elapsed seconds cleanly as MM:SS', () => {
    assert.equal(formatTime(0), '00:00')
    assert.equal(formatTime(65), '01:05')
    assert.equal(formatTime(600), '10:00')
    assert.equal(formatTime(null), '--:--')
    assert.equal(formatTime(-5), '--:--')
  })

  it('computes and clamps accuracy percentage safely', () => {
    assert.equal(calculateAccuracy(0, 0), 0)
    assert.equal(calculateAccuracy(8, 8), 100)
    assert.equal(calculateAccuracy(4, 8), 50)
    assert.equal(calculateAccuracy(12, 8), 100)
  })

  it('scales match points with streak and difficulty / race level', () => {
    assert.ok(calculateSoloMatchPoints(3, 'easy') > calculateSoloMatchPoints(1, 'easy'))
    assert.ok(calculateSoloMatchPoints(1, 'hard') > calculateSoloMatchPoints(1, 'easy'))
    assert.ok(calculateRaceMatchPoints(2, 4) > calculateRaceMatchPoints(2, 1))
  })

  it('awards non-negative completion bonus favoring speed and accuracy', () => {
    const fastAccurate = calculateCompletionBonus(20, 8, 95)
    const slowInaccurate = calculateCompletionBonus(200, 8, 35)
    assert.ok(fastAccurate > slowInaccurate)
    assert.ok(slowInaccurate >= 0)
  })
})

describe('LocalStorage persistence and sanitization', () => {
  it('returns default records and survives corrupted JSON gracefully', () => {
    const store = installMockLocalStorage()
    assert.deepEqual(loadPlayerRecords(), createDefaultRecords())

    store.set('memorymatch-anime-records-v1', '{broken-json')
    assert.deepEqual(loadPlayerRecords(), createDefaultRecords())
  })

  it('persists Solo wins and detects new high scores and best times', () => {
    installMockLocalStorage()

    const first = recordSoloWin('easy', { score: 1200, elapsedSeconds: 45, accuracy: 80 })
    assert.equal(first.isNewBestScore, true)
    assert.equal(first.isNewBestTime, true)
    assert.equal(first.records.solo.easy.gamesWon, 1)

    const second = recordSoloWin('easy', { score: 900, elapsedSeconds: 32, accuracy: 90 })
    assert.equal(second.isNewBestScore, false)
    assert.equal(second.isNewBestTime, true)
    assert.equal(second.records.solo.easy.bestScore, 1200)
    assert.equal(second.records.solo.easy.bestTimeSeconds, 32)
    assert.equal(second.records.solo.easy.bestAccuracy, 90)
    assert.equal(second.records.solo.easy.gamesWon, 2)
  })

  it('persists Daily challenge clears, Race records, and user preferences', () => {
    installMockLocalStorage()

    const daily1 = recordDailyWin('2026-12-02', { score: 2100, elapsedSeconds: 41, accuracy: 86 })
    assert.equal(daily1.isFirstClearToday, true)
    assert.equal(daily1.records.daily.totalDailyClears, 1)
    assert.equal(daily1.records.daily.todayScore, 2100)

    const daily2 = recordDailyWin('2026-12-02', { score: 2450, elapsedSeconds: 35, accuracy: 92 })
    assert.equal(daily2.isFirstClearToday, false)
    assert.equal(daily2.records.daily.totalDailyClears, 1)
    assert.equal(daily2.records.daily.todayScore, 2450)
    assert.equal(daily2.records.daily.todayTimeSeconds, 35)

    const win = recordRaceResult(true, { score: 4200, elapsedSeconds: 118 })
    assert.equal(win.isNewFastestRace, true)
    assert.equal(win.records.race.raceWins, 1)
    assert.equal(win.records.race.fastestRaceSeconds, 118)

    saveUserPreferences({
      isDark: true,
      isMuted: true,
      isBgmEnabled: false,
      avatar: 'jiraiya',
    })
    assert.deepEqual(loadUserPreferences(), {
      isDark: true,
      isMuted: true,
      isBgmEnabled: false,
      avatar: 'jiraiya',
    })

    const comboUp = recordBestCombo(5)
    assert.equal(comboUp?.bestComboStreak, 5)
    assert.equal(recordBestCombo(3), null)

    const cleared = resetPlayerRecords()
    assert.deepEqual(cleared, createDefaultRecords())
    assert.deepEqual(loadPlayerRecords(), createDefaultRecords())
  })
})

describe('Room codes and multi-route invite URLs', () => {
  it('generates valid 6-char room codes and builds route-aware invite URLs', () => {
    const code = generateRoomCode()
    assert.match(code, /^[A-Z2-9]{6}$/)

    Object.defineProperty(globalThis, 'window', {
      value: {
        location: { href: 'https://shinobibrain.vercel.app/shinobimatch?foo=1#top' },
      },
      configurable: true,
      writable: true,
    })

    assert.equal(
      buildInviteUrl('ab12cd'),
      'https://shinobibrain.vercel.app/shinobimatch?room=AB12CD',
    )
    assert.equal(
      buildInviteUrl('xyz789', '/shinobi-typo'),
      'https://shinobibrain.vercel.app/shinobi-typo?room=XYZ789',
    )
  })
})
