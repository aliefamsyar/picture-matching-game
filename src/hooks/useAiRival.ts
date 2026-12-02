import { useCallback, useEffect, useRef, useState } from 'react'
import { getRaceLevelConfig } from '../data/gameConfig'
import type {
  AiSpeed,
  MultiplayerLevel,
  PlayerRaceState,
  ShinobiAvatarId,
} from '../types/game'
import { calculateRaceMatchPoints } from '../utils/scoring'

interface UseAiRivalOptions {
  enabled: boolean
  active: boolean
  stunned?: boolean
  aiSpeed: AiSpeed
  name: string
  avatar: ShinobiAvatarId
  onWin: () => void
}

const SPEED_PROFILE: Record<
  AiSpeed,
  { minDelayMs: number; maxDelayMs: number; baseHitChance: number }
> = {
  casual: { minDelayMs: 2100, maxDelayMs: 3200, baseHitChance: 0.45 },
  pro: { minDelayMs: 1350, maxDelayMs: 2100, baseHitChance: 0.62 },
  master: { minDelayMs: 900, maxDelayMs: 1450, baseHitChance: 0.78 },
}

function createInitialAiState(name: string, avatar: ShinobiAvatarId): PlayerRaceState {
  const lv1 = getRaceLevelConfig(1)
  return {
    id: 'ai',
    name,
    avatar,
    currentLevel: 1,
    matchedPairs: 0,
    totalPairs: lv1.pairs,
    score: 0,
    moves: 0,
    finishedAllLevels: false,
  }
}

export function useAiRival({
  enabled,
  active,
  stunned = false,
  aiSpeed,
  name,
  avatar,
  onWin,
}: UseAiRivalOptions) {
  const [aiState, setAiState] = useState<PlayerRaceState>(() =>
    createInitialAiState(name, avatar),
  )
  const streakRef = useRef(0)
  const onWinRef = useRef(onWin)

  useEffect(() => {
    onWinRef.current = onWin
  }, [onWin])

  const resetAi = useCallback(() => {
    streakRef.current = 0
    setAiState(createInitialAiState(name, avatar))
  }, [avatar, name])

  useEffect(() => {
    if (!enabled || !active || stunned || aiState.finishedAllLevels) return

    const profile = SPEED_PROFILE[aiSpeed]
    const delay =
      profile.minDelayMs +
      Math.floor(Math.random() * (profile.maxDelayMs - profile.minDelayMs))

    const timer = window.setTimeout(() => {
      setAiState((prev) => {
        if (prev.finishedAllLevels) return prev

        const progressRatio = prev.matchedPairs / Math.max(1, prev.totalPairs)
        const hitChance = Math.min(0.95, profile.baseHitChance + progressRatio * 0.35)
        const didMatch = Math.random() < hitChance
        const nextMoves = prev.moves + 1

        if (!didMatch) {
          streakRef.current = 0
          return { ...prev, moves: nextMoves }
        }

        streakRef.current += 1
        const earned = calculateRaceMatchPoints(streakRef.current, prev.currentLevel)
        const nextScore = prev.score + earned
        const nextMatched = prev.matchedPairs + 1

        if (nextMatched >= prev.totalPairs) {
          if (prev.currentLevel >= 4) {
            window.setTimeout(() => onWinRef.current(), 0)
            return {
              ...prev,
              matchedPairs: prev.totalPairs,
              score: nextScore + 400,
              moves: nextMoves,
              finishedAllLevels: true,
            }
          }

          const nextLevel = (prev.currentLevel + 1) as MultiplayerLevel
          const nextConfig = getRaceLevelConfig(nextLevel)
          return {
            ...prev,
            currentLevel: nextLevel,
            matchedPairs: 0,
            totalPairs: nextConfig.pairs,
            score: nextScore + 200,
            moves: nextMoves,
          }
        }

        return {
          ...prev,
          matchedPairs: nextMatched,
          score: nextScore,
          moves: nextMoves,
        }
      })
    }, delay)

    return () => window.clearTimeout(timer)
  }, [active, aiSpeed, aiState, enabled, stunned])

  return { aiState, resetAi }
}
