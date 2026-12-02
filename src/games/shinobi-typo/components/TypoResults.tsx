import { motion } from 'framer-motion'
import { ArrowRight, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import type { ShinobiAvatarId } from '../../../types/game'
import type { TypoRunResult } from '../types/typo'

interface TypoResultsProps {
  result: TypoRunResult
  personalBestWpm: number
  isNewBest: boolean
  avatar: ShinobiAvatarId
  playerName: string
  onNextPassage: () => void
  onRetrySame?: () => void
}

export function TypoResults({
  result,
  personalBestWpm,
  isNewBest,
  avatar,
  playerName,
  onNextPassage,
  onRetrySame,
}: TypoResultsProps) {
  const rankHeading =
    result.position !== undefined
      ? result.position === 1
        ? '1ST PLACE — SHINOBI CHAMPION!!'
        : `FINISHED #${result.position} OF ${result.totalRacers ?? 2}`
      : isNewBest
        ? 'NEW PERSONAL RECORD!!'
        : 'SCROLL COMPLETE!!'

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      aria-label="Shinobi Typo race results"
      className="border-2 border-slate-950 dark:border-amber-400/50 bg-white/95 dark:bg-[#140d1c]/95 backdrop-blur-md p-6 sm:p-8 space-y-6 shadow-[6px_6px_0px_#0f172a] dark:shadow-[0_20px_44px_-14px_rgba(220,38,38,0.4)]"
    >
      {/* Top Celebration Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/15 dark:border-white/12 pb-5">
        <div className="flex items-center gap-4">
          <ShinobiAvatar avatar={avatar} size="lg" sharp />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-[0.2em] px-2 py-0.5">
                <Trophy className="h-3 w-3" />
                {result.difficulty.toUpperCase()} · {result.passageTitle}
              </span>
              {isNewBest && (
                <span className="inline-flex items-center gap-1 bg-amber-400 text-slate-950 font-mono text-[10px] font-black uppercase tracking-wider px-2 py-0.5">
                  <Sparkles className="h-3 w-3" />
                  NEW BEST WPM
                </span>
              )}
            </div>
            <h2 className="font-naruto text-4xl sm:text-5xl text-slate-950 dark:text-white leading-none mt-1.5">
              {rankHeading}
            </h2>
            <p className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">
              RUNNER: {playerName.toUpperCase()}
            </p>
          </div>
        </div>

        {/* Hero WPM Callout */}
        <div className="border-2 border-slate-950 dark:border-amber-400/60 bg-amber-100/70 dark:bg-amber-400/10 px-5 py-3 text-right">
          <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600 dark:text-amber-300">
            FINAL SPEED
          </span>
          <span className="font-naruto text-5xl sm:text-6xl text-orange-600 dark:text-amber-300 leading-none tabular-nums">
            {result.wpm} <span className="text-2xl">WPM</span>
          </span>
        </div>
      </div>

      {/* 5-Column Hairline Results Telemetry */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-y-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-900/15 dark:divide-white/12">
        <ResultStat
          label="ACCURACY"
          value={`${result.accuracy}%`}
          accent={
            result.accuracy >= 95
              ? 'text-emerald-600 dark:text-emerald-400'
              : result.accuracy >= 85
                ? 'text-amber-600 dark:text-amber-300'
                : 'text-red-600 dark:text-red-400'
          }
        />
        <ResultStat
          label="TIME TAKEN"
          value={`${result.elapsedSeconds.toFixed(1)}s`}
          accent="text-slate-950 dark:text-white"
        />
        <ResultStat
          label="CHARACTERS"
          value={String(result.charactersTyped)}
          accent="text-orange-600 dark:text-orange-400"
        />
        <ResultStat
          label="ERRORS"
          value={String(result.totalErrors)}
          accent={
            result.totalErrors === 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-red-600 dark:text-red-400'
          }
        />
        <ResultStat
          label="PERSONAL BEST"
          value={`${personalBestWpm} WPM`}
          accent="text-amber-600 dark:text-amber-300"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onNextPassage}
          className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-6 py-3 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] transition-colors cursor-pointer"
        >
          <span>NEXT PASSAGE</span>
          <ArrowRight className="h-5 w-5" />
        </button>

        {onRetrySame && (
          <button
            type="button"
            onClick={onRetrySame}
            className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-white/25 bg-white dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-950 dark:text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Retry Same</span>
          </button>
        )}

        <Link
          to="/"
          className="inline-flex items-center gap-2 border-2 border-slate-900/20 dark:border-white/15 px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 hover:border-slate-900 dark:hover:border-white/40 transition-colors"
        >
          <Home className="h-4 w-4" />
          <span>Home</span>
        </Link>
      </div>
    </motion.section>
  )
}

function ResultStat({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="pt-3 sm:pt-0 sm:px-4 first:pt-0 first:sm:pl-0 last:sm:pr-0">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={`font-naruto text-3xl tabular-nums leading-none mt-1 ${accent}`}>{value}</p>
    </div>
  )
}
