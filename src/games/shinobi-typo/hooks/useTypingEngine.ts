import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { playFlipSound, playMismatchSound, playVictorySound } from '../../../utils/sound'
import { calculateTypoAccuracy, calculateWpm, evaluateTyping } from '../utils/scoring'

export interface TypingCompletionPayload {
  wpm: number
  accuracy: number
  elapsedMs: number
  elapsedSeconds: number
  charactersTyped: number
  totalErrors: number
}

interface UseTypingEngineOptions {
  targetText: string
  disabled?: boolean
  isMuted: boolean
  /** Optional synchronized start timestamp (used in Multiplayer countdowns). */
  externalStartAtMs?: number | null
  onComplete?: (payload: TypingCompletionPayload) => void
}

export function useTypingEngine({
  targetText,
  disabled = false,
  isMuted,
  externalStartAtMs = null,
  onComplete,
}: UseTypingEngineOptions) {
  const [typed, setTyped] = useState('')
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [totalKeystrokes, setTotalKeystrokes] = useState(0)
  const [totalErrors, setTotalErrors] = useState(0)
  const [isFinished, setIsFinished] = useState(false)

  const finishedRef = useRef(false)
  const mutedRef = useRef(isMuted)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    mutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const reset = useCallback(() => {
    setTyped('')
    setStartedAtMs(null)
    setElapsedMs(0)
    setTotalKeystrokes(0)
    setTotalErrors(0)
    setIsFinished(false)
    finishedRef.current = false
  }, [])

  // Reset engine automatically when targetText changes
  useEffect(() => {
    reset()
  }, [targetText, reset])

  // Sync external server start time if provided (Multiplayer)
  const effectiveStartMs = externalStartAtMs ?? startedAtMs

  useEffect(() => {
    if (effectiveStartMs === null || isFinished || disabled) return

    const tick = () => {
      setElapsedMs(Math.max(0, Date.now() - effectiveStartMs))
    }

    tick()
    const timer = window.setInterval(tick, 100)
    return () => window.clearInterval(timer)
  }, [effectiveStartMs, isFinished, disabled])

  const evaluation = useMemo(
    () => evaluateTyping(targetText, typed),
    [targetText, typed],
  )

  const wpm = useMemo(
    () => calculateWpm(evaluation.correctPrefixLength, elapsedMs),
    [evaluation.correctPrefixLength, elapsedMs],
  )

  const accuracy = useMemo(
    () => calculateTypoAccuracy(totalKeystrokes, totalErrors),
    [totalKeystrokes, totalErrors],
  )

  const handleInputChange = useCallback(
    (nextValue: string) => {
      if (disabled || finishedRef.current) return

      // Clamp to target length + 12 buffer chars so runaway typos stay manageable
      const bounded = nextValue.slice(0, targetText.length + 12)
      const prevLen = typed.length
      const nextLen = bounded.length

      let runStart = effectiveStartMs
      if (runStart === null && nextLen > 0) {
        runStart = Date.now()
        setStartedAtMs(runStart)
      }

      let nextTotalKeys = totalKeystrokes
      let nextTotalErrors = totalErrors

      // Count newly added characters (ignore backspace deletions)
      if (nextLen > prevLen) {
        const addedCount = nextLen - prevLen
        nextTotalKeys += addedCount
        let addedMismatch = false

        for (let i = prevLen; i < nextLen; i++) {
          if (i >= targetText.length || bounded[i] !== targetText[i]) {
            nextTotalErrors += 1
            addedMismatch = true
          }
        }

        setTotalKeystrokes(nextTotalKeys)
        setTotalErrors(nextTotalErrors)

        if (addedMismatch) {
          playMismatchSound(mutedRef.current)
        } else if (bounded !== targetText) {
          playFlipSound(mutedRef.current)
        }
      }

      setTyped(bounded)

      if (targetText.length > 0 && bounded === targetText) {
        finishedRef.current = true
        setIsFinished(true)
        const finalElapsedMs = runStart !== null ? Math.max(200, Date.now() - runStart) : 200
        setElapsedMs(finalElapsedMs)
        playVictorySound(mutedRef.current)

        const finalWpm = calculateWpm(targetText.length, finalElapsedMs)
        const finalAccuracy = calculateTypoAccuracy(nextTotalKeys, nextTotalErrors)

        onCompleteRef.current?.({
          wpm: finalWpm,
          accuracy: finalAccuracy,
          elapsedMs: finalElapsedMs,
          elapsedSeconds: Number((finalElapsedMs / 1000).toFixed(1)),
          charactersTyped: targetText.length,
          totalErrors: nextTotalErrors,
        })
      }
    },
    [disabled, effectiveStartMs, targetText, totalErrors, totalKeystrokes, typed.length],
  )

  return {
    typed,
    elapsedMs,
    wpm,
    accuracy,
    totalKeystrokes,
    totalErrors,
    evaluation,
    isStarted: effectiveStartMs !== null,
    isFinished,
    handleInputChange,
    reset,
  }
}
