import { useCallback, useEffect, useRef, useState } from 'react'
import type { CardItem } from '../types/game'
import { createShuffledDeck, shuffleUnmatchedCards } from '../utils/deck'

interface UseMemoryBoardOptions {
  pairs: number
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

export function useMemoryBoard({
  pairs,
  disabled = false,
  mismatchDelayMs = 720,
  onFlip,
  onMatch,
  onMismatch,
  onBoardComplete,
}: UseMemoryBoardOptions) {
  const [cards, setCards] = useState<CardItem[]>(() => createShuffledDeck(pairs))
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [isChecking, setIsChecking] = useState(false)
  const [moves, setMoves] = useState(0)
  const [matchedPairs, setMatchedPairs] = useState(0)
  const [streak, setStreak] = useState(0)
  const [hasStarted, setHasStarted] = useState(false)

  const timerRef = useRef<number | null>(null)
  const callbacksRef = useRef({ onFlip, onMatch, onMismatch, onBoardComplete })

  useEffect(() => {
    callbacksRef.current = { onFlip, onMatch, onMismatch, onBoardComplete }
  }, [onFlip, onMatch, onMismatch, onBoardComplete])

  const clearPendingFlip = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const resetBoard = useCallback(
    (nextPairs: number = pairs) => {
      clearPendingFlip()
      setCards(createShuffledDeck(nextPairs))
      setSelectedIds([])
      setIsChecking(false)
      setMoves(0)
      setMatchedPairs(0)
      setStreak(0)
      setHasStarted(false)
    },
    [clearPendingFlip, pairs],
  )

  useEffect(() => {
    resetBoard(pairs)
  }, [pairs, resetBoard])

  useEffect(() => {
    return () => clearPendingFlip()
  }, [clearPendingFlip])

  const shuffleRemaining = useCallback(() => {
    if (isChecking || disabled) return
    clearPendingFlip()
    setSelectedIds([])
    setCards((prev) => shuffleUnmatchedCards(prev))
  }, [clearPendingFlip, disabled, isChecking])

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
  }
}
