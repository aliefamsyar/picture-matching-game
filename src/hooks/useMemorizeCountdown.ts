import { useCallback, useEffect, useRef, useState } from 'react'

interface UseMemorizeCountdownOptions {
  durationSeconds?: number
  paused?: boolean
  onTick?: (secondsRemaining: number) => void
  onFinish?: () => void
}

export function useMemorizeCountdown({
  durationSeconds = 10,
  paused = false,
  onTick,
  onFinish,
}: UseMemorizeCountdownOptions = {}) {
  const [secondsLeft, setSecondsLeft] = useState(0)
  const callbacksRef = useRef({ onTick, onFinish })

  useEffect(() => {
    callbacksRef.current = { onTick, onFinish }
  }, [onTick, onFinish])

  const startPeek = useCallback(
    (seconds: number = durationSeconds) => {
      setSecondsLeft(Math.max(0, Math.floor(seconds)))
    },
    [durationSeconds],
  )

  const skipPeek = useCallback(() => {
    setSecondsLeft((prev) => {
      if (prev > 0) {
        window.setTimeout(() => callbacksRef.current.onFinish?.(), 0)
      }
      return 0
    })
  }, [])

  useEffect(() => {
    if (paused || secondsLeft <= 0) return

    const timer = window.setTimeout(() => {
      const next = secondsLeft - 1
      setSecondsLeft(next)
      if (next === 0) {
        callbacksRef.current.onFinish?.()
      } else {
        callbacksRef.current.onTick?.(next)
      }
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [paused, secondsLeft])

  return {
    secondsLeft,
    isPeeking: secondsLeft > 0,
    startPeek,
    skipPeek,
  }
}
