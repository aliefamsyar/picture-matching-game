import {
  ArrowLeft,
  Clock,
  Layers,
  Moon,
  MousePointerClick,
  Music,
  Pause,
  RotateCcw,
  Shuffle,
  Sun,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { GameStats } from '../types/game'
import { formatTime } from '../utils/scoring'
import { AnimeCardArt } from './AnimeCardArt'

interface GameHeaderProps {
  title: string
  subtitle: string
  stats: GameStats
  isDark: boolean
  isMuted: boolean
  isBgmOn: boolean
  isPaused: boolean
  onBackToMenu: () => void
  onToggleTheme: () => void
  onToggleMute: () => void
  onToggleBgm: () => void
  onTogglePause: () => void
  onRestart: () => void
  onShuffle?: () => void
  onJiraiyaYoow?: () => void
  pauseDisabled?: boolean
  restartDisabled?: boolean
}

export function GameHeader({
  title,
  subtitle,
  stats,
  isDark,
  isMuted,
  isBgmOn,
  isPaused,
  onBackToMenu,
  onToggleTheme,
  onToggleMute,
  onToggleBgm,
  onTogglePause,
  onRestart,
  onShuffle,
  onJiraiyaYoow,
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
            <span>Village</span>
          </button>

          <div className="flex items-center gap-2.5">
            <div className="headband-plate h-10 w-10 rounded-xl flex items-center justify-center">
              <AnimeCardArt artId="sakura" className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight tracking-tight">
                {title}
              </h1>
              <p className="text-xs font-bold text-orange-600 dark:text-orange-400">{subtitle}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onJiraiyaYoow && (
            <button
              type="button"
              onClick={onJiraiyaYoow}
              title="Trigger Jiraiya YYOOWWWW!! voice"
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 px-3 py-2 text-xs font-black text-yellow-100"
            >
              <span className="font-black">油</span>
              <span>YYOOWWWW!</span>
            </button>
          )}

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
            className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3 py-2 text-xs font-black text-white disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">Restart</span>
          </button>

          <button
            type="button"
            onClick={onToggleBgm}
            aria-label={isBgmOn ? 'Turn theme song off' : 'Turn theme song on'}
            title={isBgmOn ? 'Pause Konoha Theme Song' : 'Play Konoha Theme Song'}
            className={`anime-btn h-9 w-9 rounded-xl flex items-center justify-center ${
              isBgmOn
                ? 'bg-emerald-400 text-slate-900'
                : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <Music className={`h-4 w-4 ${isBgmOn ? 'animate-pulse' : ''}`} />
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
            aria-label={isDark ? 'Switch to Konoha Day theme' : 'Switch to Akatsuki Night theme'}
            title={isDark ? 'Switch to Konoha Day theme' : 'Switch to Akatsuki Night theme'}
            className="anime-btn h-9 w-9 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-900 dark:text-amber-300"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Shinobi Chakra Stats HUD */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <StatPill icon={<Trophy className="h-3.5 w-3.5 text-amber-500" />} label="Chakra Pts" value={String(stats.score)} />
        <StatPill icon={<MousePointerClick className="h-3.5 w-3.5 text-orange-500" />} label="Moves" value={String(stats.moves)} />
        <StatPill icon={<Clock className="h-3.5 w-3.5 text-sky-500" />} label="Time" value={formatTime(stats.elapsedSeconds)} />
        <StatPill
          icon={<Layers className="h-3.5 w-3.5 text-emerald-500" />}
          label="Pairs"
          value={`${stats.matchedPairs}/${stats.totalPairs}`}
        />
        <StatPill
          icon={<Target className="h-3.5 w-3.5 text-red-500" />}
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
      className={`rounded-2xl bg-amber-50/85 dark:bg-slate-900/75 border-2 border-slate-900/15 dark:border-red-500/25 px-3 py-2 flex items-center justify-between gap-2 ${className}`}
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
        {icon}
        {label}
      </span>
      <span className="text-sm font-black tabular-nums text-slate-900 dark:text-white">{value}</span>
    </div>
  )
}
