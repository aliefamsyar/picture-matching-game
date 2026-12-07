import { useCallback, useEffect, useRef, useState } from 'react'
import type { CardItem } from '../types/game'
import {
  createSeededDeck,
  createShuffledDeck,
  shuffleArray,
  shuffleUnmatchedCards,
} from '../utils/deck'

interface UseMemoryBoardOptions {
  pairs: number
  seedKey?: string
  disabled?: boolean
  mismatchDelayMs?: number
  onFlip?: () => void
  onMatch?: (info: {
    pairId: string
    matchedPairs: number
    totalPairs: number
    moves: number
    streak: number
  }) => void
  onMismatch?: (info: { moves: number }) => void
  onBoardComplete?: (info: { moves: number; totalPairs: number }) => void
}

function buildDeck(pairs: number, seedKey?: string): CardItem[] {
  return seedKey ? createSeededDeck(pairs, seedKey) : createShuffledDeck(pairs)
}

export function useMemoryBoard({
  pairs,
  seedKey,
  disabled = false,
  mismatchDelayMs = 720,
  onFlip,
  onMatch,
  onMismatch,
  onBoardComplete,
}: UseMemoryBoardOptions) {
  const [cards, setCards] = useState<CardItem[]>(() => buildDeck(pairs, seedKey))
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [peekedIds, setPeekedIds] = useState<string[]>([])
  const [isChecking, setIsChecking] = useState(false)
  const [moves, setMoves] = useState(0)
  const [matchedPairs, setMatchedPairs] = useState(0)
  const [streak, setStreak] = useState(0)
  const [hasStarted, setHasStarted] = useState(false)

  const timerRef = useRef<number | null>(null)
  const peekTimerRef = useRef<number | null>(null)
  const callbacksRef = useRef({ onFlip, onMatch, onMismatch, onBoardComplete })

  useEffect(() => {
    callbacksRef.current = { onFlip, onMatch, onMismatch, onBoardComplete }
  }, [onFlip, onMatch, onMismatch, onBoardComplete])

  const clearPendingFlip = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (peekTimerRef.current !== null) {
      window.clearTimeout(peekTimerRef.current)
      peekTimerRef.current = null
    }
  }, [])

  const resetBoard = useCallback(
    (nextPairs: number = pairs, nextSeedKey: string | undefined = seedKey) => {
      clearPendingFlip()
      setCards(buildDeck(nextPairs, nextSeedKey))
      setSelectedIds([])
      setPeekedIds([])
      setIsChecking(false)
      setMoves(0)
      setMatchedPairs(0)
      setStreak(0)
      setHasStarted(false)
    },
    [clearPendingFlip, pairs, seedKey],
  )

  useEffect(() => {
    resetBoard(pairs, seedKey)
  }, [pairs, seedKey, resetBoard])

  useEffect(() => {
    return () => clearPendingFlip()
  }, [clearPendingFlip])

  const shuffleRemaining = useCallback(
    (force: boolean = false) => {
      if (!force && (isChecking || disabled)) return
      clearPendingFlip()
      setSelectedIds([])
      setPeekedIds([])
      setIsChecking(false)
      setCards((prev) => shuffleUnmatchedCards(prev))
    },
    [clearPendingFlip, disabled, isChecking],
  )

  const peekRandomCards = useCallback((count: number = 2, durationMs: number = 2200) => {
    if (peekTimerRef.current !== null) {
      window.clearTimeout(peekTimerRef.current)
      peekTimerRef.current = null
    }

    setCards((currentCards) => {
      const hidden = currentCards.filter((c) => !c.isMatched && !c.isFlipped)
      const picked = shuffleArray(hidden)
        .slice(0, count)
        .map((c) => c.id)
      setPeekedIds(picked)
      return currentCards
    })

    peekTimerRef.current = window.setTimeout(() => {
      setPeekedIds([])
      peekTimerRef.current = null
    }, durationMs)
  }, [])

  const autoMatchRandomPair = useCallback((): boolean => {
    if (disabled || isChecking) return false
    const unmatched = cards.filter((c) => !c.isMatched)
    if (unmatched.length < 2) return false

    const targetPairId = unmatched[Math.floor(Math.random() * unmatched.length)].pairId
    const pairCards = cards.filter((c) => c.pairId === targetPairId && !c.isMatched)
    if (pairCards.length < 2) return false

    if (!hasStarted) setHasStarted(true)
    clearPendingFlip()
    setSelectedIds([])
    setIsChecking(false)

    const nextMoves = moves + 1
    const nextMatchedPairs = matchedPairs + 1
    const nextStreak = streak + 1

    setMoves(nextMoves)
    setMatchedPairs(nextMatchedPairs)
    setStreak(nextStreak)
    setCards((prev) =>
      prev.map((card) =>
        card.pairId === targetPairId ? { ...card, isMatched: true, isFlipped: true } : card,
      ),
    )

    callbacksRef.current.onMatch?.({
      pairId: targetPairId,
      matchedPairs: nextMatchedPairs,
      totalPairs: pairs,
      moves: nextMoves,
      streak: nextStreak,
    })

    if (nextMatchedPairs === pairs) {
      callbacksRef.current.onBoardComplete?.({
        moves: nextMoves,
        totalPairs: pairs,
      })
    }
    return true
  }, [
    cards,
    clearPendingFlip,
    disabled,
    hasStarted,
    isChecking,
    matchedPairs,
    moves,
    pairs,
    streak,
  ])

  const selectCard = useCallback(
    (cardId: string) => {
      if (disabled || isChecking) return

      const targetCard = cards.find((c) => c.id === cardId)
      if (!targetCard || targetCard.isFlipped || targetCard.isMatched) return
      if (selectedIds.includes(cardId) || selectedIds.length >= 2) return

      if (!hasStarted) {
        setHasStarted(true)
      }

      callbacksRef.current.onFlip?.()

      const nextCards = cards.map((card) =>
        card.id === cardId ? { ...card, isFlipped: true } : card,
      )
      const nextSelected = [...selectedIds, cardId]

      setCards(nextCards)
      setSelectedIds(nextSelected)

      if (nextSelected.length < 2) return

      const [firstId, secondId] = nextSelected
      const firstCard = nextCards.find((c) => c.id === firstId)
      const secondCard = nextCards.find((c) => c.id === secondId)
      if (!firstCard || !secondCard) return

      const nextMoves = moves + 1
      setMoves(nextMoves)
      setIsChecking(true)

      if (firstCard.pairId === secondCard.pairId) {
        const nextMatchedPairs = matchedPairs + 1
        const nextStreak = streak + 1

        setCards((prev) =>
          prev.map((card) =>
            card.id === firstId || card.id === secondId
              ? { ...card, isMatched: true, isFlipped: true }
              : card,
          ),
        )
        setSelectedIds([])
        setIsChecking(false)
        setMatchedPairs(nextMatchedPairs)
        setStreak(nextStreak)

        callbacksRef.current.onMatch?.({
          pairId: firstCard.pairId,
          matchedPairs: nextMatchedPairs,
          totalPairs: pairs,
          moves: nextMoves,
          streak: nextStreak,
        })

        if (nextMatchedPairs === pairs) {
          callbacksRef.current.onBoardComplete?.({
            moves: nextMoves,
            totalPairs: pairs,
          })
        }
      } else {
        setStreak(0)
        callbacksRef.current.onMismatch?.({ moves: nextMoves })

        timerRef.current = window.setTimeout(() => {
          setCards((prev) =>
            prev.map((card) =>
              card.id === firstId || card.id === secondId
                ? { ...card, isFlipped: false }
                : card,
            ),
          )
          setSelectedIds([])
          setIsChecking(false)
          timerRef.current = null
        }, mismatchDelayMs)
      }
    },
    [
      cards,
      disabled,
      hasStarted,
      isChecking,
      matchedPairs,
      mismatchDelayMs,
      moves,
      pairs,
      selectedIds,
      streak,
    ],
  )

  return {
    cards,
    peekedIds,
    moves,
    matchedPairs,
    totalPairs: pairs,
    streak,
    isChecking,
    hasStarted,
    isComplete: matchedPairs === pairs && pairs > 0,
    selectCard,
    resetBoard,
    shuffleRemaining,
    peekRandomCards,
    autoMatchRandomPair,
  }
}
