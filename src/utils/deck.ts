import { CARD_PICTURES } from '../data/cardPictures.ts'
import type { CardItem } from '../types/game'

/**
 * Unbiased Fisher-Yates shuffle returning a new shuffled array.
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = result[i]
    result[i] = result[j]
    result[j] = temp
  }
  return result
}

let deckCounter = 0

/**
 * Randomly selects `pairs` distinct anime picture cards, duplicates each into a pair,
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
