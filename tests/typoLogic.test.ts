import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  getPassageById,
  getPassagesFor,
  pickRandomPassage,
  TYPO_CATEGORIES,
  TYPO_PASSAGES,
} from '../src/games/shinobi-typo/data/passages.ts'
import type { ConcreteTypoCategory, TypoDifficulty } from '../src/games/shinobi-typo/types/typo.ts'
import {
  calculateTypoAccuracy,
  calculateWpm,
  evaluateTyping,
  formatRaceTime,
} from '../src/games/shinobi-typo/utils/scoring.ts'
import {
  createDefaultTypoRecords,
  loadTypoRecords,
  recordTypoRun,
  resetTypoRecords,
  TYPO_STORAGE_KEY,
} from '../src/games/shinobi-typo/utils/storage.ts'

function installMockStorage() {
  const store = new Map<string, string>()
  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v)
        },
        removeItem: (k: string) => {
          store.delete(k)
        },
      },
    },
    configurable: true,
    writable: true,
  })
  return store
}

describe('Shinobi Typo passage library integrity', () => {
  it('provides passages for every category x difficulty combination using pure keyboard ASCII', () => {
    const concreteCats = TYPO_CATEGORIES.filter((c) => c.id !== 'random').map(
      (c) => c.id as ConcreteTypoCategory,
    )
    const diffs: TypoDifficulty[] = ['easy', 'medium', 'hard']

    assert.equal(concreteCats.length, 5)
    assert.ok(TYPO_PASSAGES.length >= 50, `Expected >=50 passages, got ${TYPO_PASSAGES.length}`)

    for (const cat of concreteCats) {
      for (const diff of diffs) {
        const list = getPassagesFor(cat, diff)
        assert.ok(list.length >= 3, `Expected >=3 passages for ${cat}/${diff}`)
      }
    }

    for (const p of TYPO_PASSAGES) {
      assert.match(p.text, /^[\x20-\x7E]+$/, `Non-ASCII char found in passage ${p.id}`)
      assert.equal(getPassageById(p.id)?.id, p.id)
    }

    const avgLen = (d: TypoDifficulty) => {
      const items = getPassagesFor('random', d)
      return items.reduce((sum, p) => sum + p.text.length, 0) / items.length
    }
    assert.ok(avgLen('easy') < avgLen('medium'))
    assert.ok(avgLen('medium') < avgLen('hard'))
  })

  it('picks a different passage when excludeId is supplied', () => {
    const first = pickRandomPassage('shinobi', 'easy')
    const second = pickRandomPassage('shinobi', 'easy', first.id)
    assert.notEqual(second.id, first.id)
    assert.equal(second.category, 'shinobi')
    assert.equal(second.difficulty, 'easy')
  })
})

describe('Shinobi Typo typing evaluation, WPM, and accuracy', () => {
  it('evaluates correct prefix, typos, progress, and exact completion', () => {
    const target = 'hello shinobi'

    const partial = evaluateTyping(target, 'hello ')
    assert.equal(partial.correctPrefixLength, 6)
    assert.equal(partial.incorrectChars, 0)
    assert.equal(partial.hasError, false)
    assert.equal(partial.isComplete, false)
    assert.equal(partial.progressPercent, Math.round((6 / target.length) * 100))

    const typo = evaluateTyping(target, 'helxo shinobi')
    assert.equal(typo.correctPrefixLength, 3)
    assert.equal(typo.incorrectChars, 1)
    assert.equal(typo.hasError, true)
    assert.equal(typo.isComplete, false)

    const done = evaluateTyping(target, target)
    assert.equal(done.correctPrefixLength, target.length)
    assert.equal(done.incorrectChars, 0)
    assert.equal(done.progressPercent, 100)
    assert.equal(done.isComplete, true)
  })

  it('calculates standard WPM (5 chars/word), clamped accuracy, and race timer format', () => {
    // 250 chars = 50 words in 60s => 50 WPM
    assert.equal(calculateWpm(250, 60_000), 50)
    // 100 chars = 20 words in 15s => 80 WPM
    assert.equal(calculateWpm(100, 15_000), 80)
    assert.equal(calculateWpm(0, 10_000), 0)

    assert.equal(calculateTypoAccuracy(0, 0), 100)
    assert.equal(calculateTypoAccuracy(100, 5), 95)
    assert.equal(calculateTypoAccuracy(50, 80), 0)

    assert.equal(formatRaceTime(0), '00:00.0')
    assert.equal(formatRaceTime(65_430), '01:05.4')
  })
})

describe('Shinobi Typo localStorage records', () => {
  it('survives corrupted JSON, persists personal bests, and resets cleanly', () => {
    const store = installMockStorage()
    assert.deepEqual(loadTypoRecords(), createDefaultTypoRecords())

    store.set(TYPO_STORAGE_KEY, 'not-valid-json')
    assert.deepEqual(loadTypoRecords(), createDefaultTypoRecords())

    const r1 = recordTypoRun('easy', { wpm: 62, accuracy: 96, elapsedSeconds: 14.2 })
    assert.equal(r1.isNewOverallBest, true)
    assert.equal(r1.records.bestWpm, 62)
    assert.equal(r1.records.perDifficulty.easy.fastestSeconds, 14.2)

    const r2 = recordTypoRun('medium', {
      wpm: 78,
      accuracy: 98,
      elapsedSeconds: 26.5,
      isMultiplayer: true,
      didWin: true,
    })
    assert.equal(r2.isNewOverallBest, true)
    assert.equal(r2.records.bestWpm, 78)
    assert.equal(r2.records.multiplayerWins, 1)
    assert.equal(r2.records.multiplayerRaces, 1)
    assert.equal(r2.records.racesCompleted, 2)

    const cleared = resetTypoRecords()
    assert.deepEqual(cleared, createDefaultTypoRecords())
    assert.deepEqual(loadTypoRecords(), createDefaultTypoRecords())
  })
})
