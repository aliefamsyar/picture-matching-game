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
  wpmHistory: number[]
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
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [isFinished, setIsFinished] = useState(false)

  const finishedRef = useRef(false)
  const mutedRef = useRef(isMuted)
  const onCompleteRef = useRef(onComplete)
  const wpmHistoryRef = useRef<number[]>([])
  const lastSampleSecRef = useRef<number>(0)
  const correctLenRef = useRef<number>(0)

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
    setStreak(0)
    setBestStreak(0)
    setIsFinished(false)
    finishedRef.current = false
    wpmHistoryRef.current = []
    lastSampleSecRef.current = 0
    correctLenRef.current = 0
  }, [])

  useEffect(() => {
    reset()
  }, [targetText, reset])

  const effectiveStartMs = externalStartAtMs ?? startedAtMs

  useEffect(() => {
    if (effectiveStartMs === null || isFinished || disabled) return

    const tick = () => {
      const ms = Math.max(0, Date.now() - effectiveStartMs)
      setElapsedMs(ms)
      const sec = Math.floor(ms / 1000)
      if (sec > lastSampleSecRef.current && wpmHistoryRef.current.length < 180) {
        lastSampleSecRef.current = sec
        wpmHistoryRef.current.push(calculateWpm(correctLenRef.current, ms))
      }
    }

    tick()
    const timer = window.setInterval(tick, 200)
    return () => window.clearInterval(timer)
  }, [effectiveStartMs, isFinished, disabled])

  const evaluation = useMemo(
    () => evaluateTyping(targetText, typed),
    [targetText, typed],
  )
  correctLenRef.current = evaluation.correctPrefixLength

  const wpm = useMemo(
    () => calculateWpm(evaluation.correctPrefixLength, elapsedMs),
    [evaluation.correctPrefixLength, elapsedMs],
  )

  const accuracy = useMemo(
    () => calculateTypoAccuracy(totalKeystrokes, totalErrors),
    [totalKeystrokes, totalErrors],
  )

  const finalizeRun = useCallback(
    (runStart: number | null, keys: number, errs: number) => {
      finishedRef.current = true
      setIsFinished(true)
      const finalElapsedMs = runStart !== null ? Math.max(200, Date.now() - runStart) : 200
      setElapsedMs(finalElapsedMs)
      playVictorySound(mutedRef.current)

      const finalWpm = calculateWpm(targetText.length, finalElapsedMs)
      const finalAccuracy = calculateTypoAccuracy(keys, errs)
      const history = [...wpmHistoryRef.current, finalWpm]

      onCompleteRef.current?.({
        wpm: finalWpm,
        accuracy: finalAccuracy,
        elapsedMs: finalElapsedMs,
        elapsedSeconds: Number((finalElapsedMs / 1000).toFixed(1)),
        charactersTyped: targetText.length,
        totalErrors: errs,
        wpmHistory: history,
      })
    },
    [targetText.length],
  )

  const handleInputChange = useCallback(
    (nextValue: string) => {
      if (disabled || finishedRef.current) return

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
      let nextStreak = streak

      if (nextLen > prevLen) {
        const addedCount = nextLen - prevLen
        nextTotalKeys += addedCount
        let addedMismatch = false

        for (let i = prevLen; i < nextLen; i++) {
          if (i >= targetText.length || bounded[i] !== targetText[i]) {
            nextTotalErrors += 1
            addedMismatch = true
            nextStreak = 0
          } else {
            nextStreak += 1
          }
        }

        setTotalKeystrokes(nextTotalKeys)
        setTotalErrors(nextTotalErrors)
        setStreak(nextStreak)
        setBestStreak((prev) => Math.max(prev, nextStreak))

        if (addedMismatch) {
          playMismatchSound(mutedRef.current)
        } else if (bounded !== targetText) {
          playFlipSound(mutedRef.current)
        }
      }

      setTyped(bounded)

      if (targetText.length > 0 && bounded === targetText) {
        finalizeRun(runStart, nextTotalKeys, nextTotalErrors)
      }
    },
    [disabled, effectiveStartMs, finalizeRun, streak, targetText, totalErrors, totalKeystrokes, typed.length],
  )

  /**
   * Used by Shadow Clone Jutsu: cleanly advances up to `count` correct characters
   * from the player's current verified prefix and returns the updated string.
   */
  const advanceCorrectCharacters = useCallback(
    (count: number): { nextTyped: string; addedChars: number; completed: boolean } => {
      if (finishedRef.current || targetText.length === 0 || count <= 0) {
        return { nextTyped: typed, addedChars: 0, completed: false }
      }

      const prefixLen = evaluateTyping(targetText, typed).correctPrefixLength
      const nextLen = Math.min(targetText.length, prefixLen + count)
      const addedChars = Math.max(0, nextLen - prefixLen)
      const nextTyped = targetText.slice(0, nextLen)

      let runStart = effectiveStartMs
      if (runStart === null && nextTyped.length > 0) {
        runStart = Date.now()
        setStartedAtMs(runStart)
      }

      const nextKeys = totalKeystrokes + addedChars
      const nextStreak = streak + addedChars
      setTotalKeystrokes(nextKeys)
      setStreak(nextStreak)
      setBestStreak((prev) => Math.max(prev, nextStreak))
      setTyped(nextTyped)

      const completed = nextTyped === targetText
      if (completed) {
        finalizeRun(runStart, nextKeys, totalErrors)
      }

      return { nextTyped, addedChars, completed }
    },
    [effectiveStartMs, finalizeRun, streak, targetText, totalErrors, totalKeystrokes, typed],
  )

  return {
    typed,
    elapsedMs,
    wpm,
    accuracy,
    totalKeystrokes,
    totalErrors,
    streak,
    bestStreak,
    evaluation,
    isStarted: effectiveStartMs !== null,
    isFinished,
    handleInputChange,
    advanceCorrectCharacters,
    reset,
  }
}
