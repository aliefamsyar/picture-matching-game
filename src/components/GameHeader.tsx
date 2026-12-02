import {
  ArrowLeft,
  Clock,
  Layers,
  Moon,
  MousePointerClick,
  Pause,
  RotateCcw,
  Shuffle,
  Sparkles,
  Sun,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { GameStats } from '../types/game'
import { formatTime } from '../utils/scoring'

interface GameHeaderProps {
  title: string
  subtitle: string
  stats: GameStats
  isDark: boolean
  isMuted: boolean
  isPaused: boolean
  onBackToMenu: () => void
  onToggleTheme: () => void
  onToggleMute: () => void
  onTogglePause: () => void
  onRestart: () => void
  onShuffle?: () => void
  pauseDisabled?: boolean
  restartDisabled?: boolean
}

export function GameHeader({
  title,
  subtitle,
  stats,
  isDark,
  isMuted,
  isPaused,
  onBackToMenu,
  onToggleTheme,
  onToggleMute,
  onTogglePause,
  onRestart,
  onShuffle,
  pauseDisabled = false,
  restartDisabled = false,
}: GameHeaderProps) {
  return (
    <header className="anime-panel w-full p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToMenu}
            className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-300 dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-black text-slate-900 dark:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Menu</span>
          </button>

          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 border-2 border-slate-900 text-white flex items-center justify-center shadow-[2px_2px_0px_#0f172a]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight tracking-tight">
                {title}
              </h1>
              <p className="text-xs font-bold text-pink-600 dark:text-pink-400">{subtitle}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onShuffle && (
            <button
              type="button"
              onClick={onShuffle}
              disabled={restartDisabled}
              title="Shuffle remaining cards"
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-sky-300 dark:bg-sky-500/25 px-3 py-2 text-xs font-black text-slate-900 dark:text-sky-200 disabled:opacity-50"
            >
              <Shuffle className="h-4 w-4" />
              <span className="hidden sm:inline">Shuffle</span>
            </button>
          )}

          <button
            type="button"
            onClick={onTogglePause}
            disabled={pauseDisabled}
            title={isPaused ? 'Resume game' : 'Pause game'}
            className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 px-3 py-2 text-xs font-black text-slate-900 dark:text-white disabled:opacity-50"
          >
            <Pause className="h-4 w-4" />
            <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            disabled={restartDisabled}
            title="Restart game"
            className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-pink-500 px-3 py-2 text-xs font-black text-white disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">Restart</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute sounds' : 'Mute sounds'}
            title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
            className="anime-btn h-9 w-9 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-900 dark:text-white"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="anime-btn h-9 w-9 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-900 dark:text-amber-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Anime HUD Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <StatPill icon={<Trophy className="h-3.5 w-3.5 text-amber-500" />} label="Score" value={String(stats.score)} />
        <StatPill icon={<MousePointerClick className="h-3.5 w-3.5 text-pink-500" />} label="Moves" value={String(stats.moves)} />
        <StatPill icon={<Clock className="h-3.5 w-3.5 text-sky-500" />} label="Time" value={formatTime(stats.elapsedSeconds)} />
        <StatPill
          icon={<Layers className="h-3.5 w-3.5 text-emerald-500" />}
          label="Pairs"
          value={`${stats.matchedPairs}/${stats.totalPairs}`}
        />
        <StatPill
          icon={<Target className="h-3.5 w-3.5 text-violet-500" />}
          label="Accuracy"
          value={`${stats.accuracy}%`}
          className="col-span-2 sm:col-span-1"
        />
      </div>
    </header>
  )
}

interface StatPillProps {
  icon: React.ReactNode
  label: string
  value: string
  className?: string
}

function StatPill({ icon, label, value, className = '' }: StatPillProps) {
  return (
    <div
      className={`rounded-2xl bg-rose-50/80 dark:bg-slate-900/75 border-2 border-slate-900/15 dark:border-fuchsia-400/20 px-3 py-2 flex items-center justify-between gap-2 ${className}`}
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
        {icon}
        {label}
      </span>
      <span className="text-sm font-black tabular-nums text-slate-900 dark:text-white">{value}</span>
    </div>
  )
}
