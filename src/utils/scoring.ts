import type { Difficulty, MultiplayerLevel } from '../types/game'

const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  easy: 1,
  medium: 1.25,
  hard: 1.5,
}

const LEVEL_MULTIPLIER: Record<MultiplayerLevel, number> = {
  1: 1,
  2: 1.2,
  3: 1.4,
  4: 1.75,
}

export function formatTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '--:--'
  const whole = Math.floor(seconds)
  const mins = Math.floor(whole / 60)
  const secs = whole % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function calculateAccuracy(matchedPairs: number, moves: number): number {
  if (moves <= 0 || matchedPairs <= 0) return 0
  return Math.min(100, Math.round((matchedPairs / moves) * 100))
}

export function calculateSoloMatchPoints(streak: number, difficulty: Difficulty): number {
  const base = 100 + Math.max(0, streak - 1) * 50
  return Math.round(base * DIFFICULTY_MULTIPLIER[difficulty])
}

export function calculateRaceMatchPoints(streak: number, level: MultiplayerLevel): number {
  const base = 100 + Math.max(0, streak - 1) * 45
  return Math.round(base * LEVEL_MULTIPLIER[level])
}

export function calculateCompletionBonus(
  elapsedSeconds: number,
  totalPairs: number,
  accuracy: number,
): number {
  const parSeconds = totalPairs * 7
  const speedBonus = Math.max(0, (parSeconds - elapsedSeconds) * 8)
  const accuracyBonus = Math.round(accuracy * 4)
  return speedBonus + accuracyBonus
}
