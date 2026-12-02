import type {
  Difficulty,
  DifficultyConfig,
  MultiplayerLevel,
  RaceLevelConfig,
} from '../types/game'

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    jpLabel: '初級',
    rows: 4,
    cols: 4,
    pairs: 8,
    description: '4 × 4 grid · 8 pairs',
    badgeClass:
      'bg-emerald-300 text-slate-900 border border-slate-900 dark:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-400/50',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    jpLabel: '中級',
    rows: 4,
    cols: 6,
    pairs: 12,
    description: '4 × 6 grid · 12 pairs',
    badgeClass:
      'bg-amber-300 text-slate-900 border border-slate-900 dark:bg-amber-500/25 dark:text-amber-300 dark:border-amber-400/50',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    jpLabel: '上級',
    rows: 6,
    cols: 6,
    pairs: 18,
    description: '6 × 6 grid · 18 pairs',
    badgeClass:
      'bg-pink-400 text-slate-900 border border-slate-900 dark:bg-pink-500/25 dark:text-pink-300 dark:border-pink-400/50',
  },
}

export const MULTIPLAYER_RACE_LEVELS: RaceLevelConfig[] = [
  { level: 1, label: 'Level 1', jpLabel: '第1層', rows: 3, cols: 4, pairs: 6 },
  { level: 2, label: 'Level 2', jpLabel: '第2層', rows: 4, cols: 4, pairs: 8 },
  { level: 3, label: 'Level 3', jpLabel: '第3層', rows: 4, cols: 5, pairs: 10 },
  { level: 4, label: 'Level 4 (Final)', jpLabel: '最終層', rows: 4, cols: 6, pairs: 12 },
]

export function getRaceLevelConfig(level: MultiplayerLevel): RaceLevelConfig {
  return (
    MULTIPLAYER_RACE_LEVELS.find((item) => item.level === level) ??
    MULTIPLAYER_RACE_LEVELS[0]
  )
}
