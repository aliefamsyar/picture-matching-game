import { useCallback, useEffect, useState } from 'react'

export function useGameTimer(isRunning: boolean) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  useEffect(() => {
    if (!isRunning) return

    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)

    return () => window.clearInterval(id)
  }, [isRunning])

  const resetTimer = useCallback(() => {
    setElapsedSeconds(0)
  }, [])

  return { elapsedSeconds, resetTimer }
}
