import { CARD_PICTURES } from '../data/cardPictures.ts'
import type { CardItem } from '../types/game'

/**
 * Unbiased Fisher-Yates shuffle returning a new shuffled array.
 */
export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = result[i]
    result[i] = result[j]
    result[j] = temp
  }
  return result
}

function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function createSeededRng(seedStr: string): () => number {
  let state = hashSeed(seedStr) || 1
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

let deckCounter = 0

/**
 * Randomly selects `pairs` distinct shinobi cards, duplicates each into a pair,
 * and returns a freshly shuffled deck.
 */
export function createShuffledDeck(pairs: number): CardItem[] {
  const safePairs = Math.max(1, Math.min(pairs, CARD_PICTURES.length))
  const chosenPictures = shuffleArray(CARD_PICTURES).slice(0, safePairs)
  deckCounter += 1
  const seed = deckCounter

  const pairedCards: CardItem[] = chosenPictures.flatMap((pic, idx) => [
    {
      ...pic,
      id: `${seed}-${pic.pairId}-a-${idx}`,
      isFlipped: false,
      isMatched: false,
    },
    {
      ...pic,
      id: `${seed}-${pic.pairId}-b-${idx}`,
      isFlipped: false,
      isMatched: false,
    },
  ])

  return shuffleArray(pairedCards)
}

/**
 * Deterministic daily deck generator so every player worldwide gets the exact
 * same card order for a given date key (e.g. "2026-12-02").
 */
export function createSeededDeck(pairs: number, seedKey: string): CardItem[] {
  const rng = createSeededRng(`shinobimatch-daily-${seedKey}`)
  const safePairs = Math.max(1, Math.min(pairs, CARD_PICTURES.length))
  const chosenPictures = shuffleArray(CARD_PICTURES, rng).slice(0, safePairs)

  const pairedCards: CardItem[] = chosenPictures.flatMap((pic, idx) => [
    {
      ...pic,
      id: `daily-${seedKey}-${pic.pairId}-a-${idx}`,
      isFlipped: false,
      isMatched: false,
    },
    {
      ...pic,
      id: `daily-${seedKey}-${pic.pairId}-b-${idx}`,
      isFlipped: false,
      isMatched: false,
    },
  ])

  return shuffleArray(pairedCards, rng)
}

/**
 * Shuffles only face-down unmatched cards in place so matched cards stay locked.
 */
export function shuffleUnmatchedCards(cards: readonly CardItem[]): CardItem[] {
  const unmatchedIndices: number[] = []
  const unmatchedCards: CardItem[] = []

  cards.forEach((card, index) => {
    if (!card.isMatched) {
      unmatchedIndices.push(index)
      unmatchedCards.push({ ...card, isFlipped: false })
    }
  })

  const shuffled = shuffleArray(unmatchedCards)
  const next = [...cards]
  unmatchedIndices.forEach((slotIndex, i) => {
    next[slotIndex] = shuffled[i]
  })
  return next
}
