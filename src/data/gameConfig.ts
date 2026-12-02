import type {
  Difficulty,
  DifficultyConfig,
  MultiplayerLevel,
  RaceLevelConfig,
} from '../types/game'

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Genin (Easy)',
    jpLabel: '下忍',
    rows: 4,
    cols: 4,
    pairs: 8,
    description: '4 × 4 grid · 8 pairs',
    badgeClass:
      'bg-emerald-300 text-slate-900 border border-slate-900 dark:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-400/50',
  },
  medium: {
    id: 'medium',
    label: 'Chunin (Med)',
    jpLabel: '中忍',
    rows: 4,
    cols: 6,
    pairs: 12,
    description: '4 × 6 grid · 12 pairs',
    badgeClass:
      'bg-orange-400 text-slate-900 border border-slate-900 dark:bg-orange-500/25 dark:text-orange-300 dark:border-orange-400/50',
  },
  hard: {
    id: 'hard',
    label: 'Jonin (Hard)',
    jpLabel: '上忍',
    rows: 6,
    cols: 6,
    pairs: 18,
    description: '6 × 6 grid · 18 pairs',
    badgeClass:
      'bg-red-500 text-white border border-slate-900 dark:bg-red-600/35 dark:text-red-300 dark:border-red-400/50',
  },
}

export const MULTIPLAYER_RACE_LEVELS: RaceLevelConfig[] = [
  { level: 1, label: 'Stage 1 · Genin', jpLabel: '下忍', rows: 3, cols: 4, pairs: 6 },
  { level: 2, label: 'Stage 2 · Chunin', jpLabel: '中忍', rows: 4, cols: 4, pairs: 8 },
  { level: 3, label: 'Stage 3 · Jonin', jpLabel: '上忍', rows: 4, cols: 5, pairs: 10 },
  { level: 4, label: 'Stage 4 · Hokage', jpLabel: '火影', rows: 4, cols: 6, pairs: 12 },
]

export function getRaceLevelConfig(level: MultiplayerLevel): RaceLevelConfig {
  return (
    MULTIPLAYER_RACE_LEVELS.find((item) => item.level === level) ??
    MULTIPLAYER_RACE_LEVELS[0]
  )
}
