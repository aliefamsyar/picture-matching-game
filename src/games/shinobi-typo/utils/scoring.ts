export interface TypingEvaluation {
  correctPrefixLength: number
  correctChars: number
  incorrectChars: number
  progressPercent: number
  isComplete: boolean
  hasError: boolean
}

/**
 * Evaluates current typed string against target passage.
 * Completion requires exact character-for-character match across the entire passage.
 */
export function evaluateTyping(target: string, typed: string): TypingEvaluation {
  const maxLen = Math.min(typed.length, target.length)
  let correctChars = 0
  let incorrectChars = 0
  let correctPrefixLength = 0
  let prefixBroken = false

  for (let i = 0; i < maxLen; i++) {
    if (typed[i] === target[i]) {
      correctChars += 1
      if (!prefixBroken) {
        correctPrefixLength += 1
      }
    } else {
      incorrectChars += 1
      prefixBroken = true
    }
  }

  if (typed.length > target.length) {
    incorrectChars += typed.length - target.length
  }

  const progressPercent =
    target.length === 0
      ? 0
      : Math.min(100, Math.round((correctPrefixLength / target.length) * 100))

  const isComplete = target.length > 0 && typed === target

  return {
    correctPrefixLength,
    correctChars,
    incorrectChars,
    progressPercent,
    isComplete,
    hasError: incorrectChars > 0,
  }
}

/**
 * Standard WPM calculation (1 word = 5 correctly typed characters).
 * Applies a 0.5s floor to prevent unrealistic spikes on the very first keystroke.
 */
export function calculateWpm(correctChars: number, elapsedMs: number): number {
  if (correctChars <= 0 || elapsedMs <= 0) return 0
  const safeSeconds = Math.max(0.5, elapsedMs / 1000)
  const minutes = safeSeconds / 60
  return Math.max(0, Math.round(correctChars / 5 / minutes))
}

/**
 * Computes typing accuracy percentage based on cumulative keystrokes & error events.
 */
export function calculateTypoAccuracy(totalKeystrokes: number, totalErrors: number): number {
  if (totalKeystrokes <= 0) return 100
  const cleanErrors = Math.max(0, Math.min(totalKeystrokes, totalErrors))
  return Math.max(0, Math.min(100, Math.round(((totalKeystrokes - cleanErrors) / totalKeystrokes) * 100)))
}

export function formatRaceTime(elapsedMs: number): string {
  const clamped = Math.max(0, elapsedMs)
  const totalSeconds = Math.floor(clamped / 1000)
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  const tenths = Math.floor((clamped % 1000) / 100)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`
}
