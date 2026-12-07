import { motion } from 'framer-motion'
import { ArrowRight, Home, RotateCcw, Send, Sparkles, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import type { ShinobiAvatarId } from '../../../types/game'
import { loadShinobiCallsign } from '../../../utils/matchLeaderboard'
import type { TypoRunResult } from '../types/typo'
import {
  submitTypoLeaderboard,
  type TypoLeaderboardCategory,
} from '../utils/typoLeaderboard'

interface TypoResultsProps {
  result: TypoRunResult
  personalBestWpm: number
  isNewBest: boolean
  avatar: ShinobiAvatarId
  playerName: string
  onNextPassage: () => void
  onRetrySame?: () => void
  onOpenLeaderboard?: (cat: TypoLeaderboardCategory) => void
}

export function TypoResults({
  result,
  personalBestWpm,
  isNewBest,
  avatar,
  playerName,
  onNextPassage,
  onRetrySame,
  onOpenLeaderboard,
}: TypoResultsProps) {
  const [callsign, setCallsign] = useState(() => loadShinobiCallsign(playerName))
  const [postedRank, setPostedRank] = useState<number | null>(null)
  const [didPost, setDidPost] = useState(false)

  const lbCategory: TypoLeaderboardCategory =
    result.leaderboardCategory ??
    (result.position !== undefined ? 'multiplayer' : result.difficulty)

  const rankHeading =
    result.position !== undefined
      ? result.position === 1
        ? '1ST PLACE — SHINOBI CHAMPION!!'
        : `FINISHED #${result.position} OF ${result.totalRacers ?? 2}`
      : isNewBest
        ? 'NEW PERSONAL RECORD!!'
        : 'SCROLL COMPLETE!!'

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (didPost) return
    const res = await submitTypoLeaderboard({
      category: lbCategory,
      playerName: callsign.trim() || playerName,
      avatar,
      wpm: result.wpm,
      accuracy: result.accuracy,
      elapsedSeconds: result.elapsedSeconds,
    })
    setDidPost(res.ok)
    setPostedRank(res.rank)
  }

  // Build SVG Sparkline points from WPM history
  const samples =
    result.wpmHistory && result.wpmHistory.length >= 2
      ? result.wpmHistory
      : [Math.max(10, Math.round(result.wpm * 0.7)), result.wpm]
  const peak = Math.max(...samples, result.wpm, 40)
  const sparkPoints = samples
    .map((v, i) => {
      const x = (i / Math.max(1, samples.length - 1)) * 320
      const y = 58 - (Math.min(peak, Math.max(0, v)) / peak) * 48
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const areaPoints = `0,64 ${sparkPoints} 320,64`

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      aria-label="Shinobi Typo race results"
      className="rounded-3xl border-2 border-slate-950/20 dark:border-amber-400/50 bg-white/95 dark:bg-[#140d1c]/95 backdrop-blur-md p-6 sm:p-8 space-y-6 shadow-[0_20px_44px_-14px_rgba(220,38,38,0.35)]"
    >
      {/* Top Celebration Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/12 dark:border-white/12 pb-5">
        <div className="flex items-center gap-4">
          <ShinobiAvatar avatar={avatar} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-[0.2em] px-2.5 py-0.5">
                <Trophy className="h-3 w-3" />
                {lbCategory.toUpperCase()} · {result.passageTitle}
              </span>
              {isNewBest && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 font-mono text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5">
                  <Sparkles className="h-3 w-3" />
                  NEW BEST WPM
                </span>
              )}
            </div>
            <h2 className="font-naruto text-4xl sm:text-5xl text-slate-950 dark:text-white leading-none mt-1.5">
              {rankHeading}
            </h2>
          </div>
        </div>

        {/* Hero WPM Callout */}
        <div className="rounded-2xl border-2 border-slate-950/20 dark:border-amber-400/60 bg-amber-100/70 dark:bg-amber-400/10 px-5 py-3 text-right">
          <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600 dark:text-amber-300">
            FINAL SPEED
          </span>
          <span className="font-naruto text-5xl sm:text-6xl text-orange-600 dark:text-amber-300 leading-none tabular-nums">
            {result.wpm} <span className="text-2xl">WPM</span>
          </span>
        </div>
      </div>

      {/* WPM-Over-Time Sparkline Graph */}
      <div className="rounded-2xl border border-slate-900/12 dark:border-white/12 bg-slate-900/[0.03] dark:bg-black/25 p-4">
        <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 mb-2">
          <span>WPM VELOCITY CURVE</span>
          <span className="text-amber-500">PEAK {Math.max(...samples)} WPM</span>
        </div>
        <svg viewBox="0 0 320 64" preserveAspectRatio="none" className="w-full h-16 overflow-visible">
          <defs>
            <linearGradient id="typo-spark-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(251,191,36,0.45)" />
              <stop offset="100%" stopColor="rgba(249,115,22,0.0)" />
            </linearGradient>
          </defs>
          <polygon points={areaPoints} fill="url(#typo-spark-fill)" />
          <polyline
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={sparkPoints}
          />
        </svg>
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

      {/* 1-Click Global Leaderboard Submit Strip */}
      <div className="rounded-2xl border border-amber-400/50 bg-amber-400/10 p-3">
        {didPost ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black text-amber-600 dark:text-amber-300">
              <Trophy className="h-4 w-4" />
              {postedRank ? `RANK #${postedRank} POSTED!` : 'SCORE POSTED!'}
            </span>
            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={() => onOpenLeaderboard(lbCategory)}
                className="rounded-full bg-amber-400 text-slate-950 px-3.5 py-1 font-mono text-[10px] font-black uppercase cursor-pointer"
              >
                VIEW BOARD →
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handlePost} className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300 px-1">
              POST TO {lbCategory.toUpperCase()} BOARD:
            </span>
            <input
              type="text"
              value={callsign}
              onChange={(e) => setCallsign(e.target.value)}
              maxLength={16}
              placeholder="Shinobi callsign"
              className="min-w-0 flex-1 rounded-full bg-white dark:bg-black/50 border border-slate-900/20 dark:border-white/20 px-3.5 py-1.5 text-sm font-bold text-slate-950 dark:text-white focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 hover:bg-orange-500 hover:text-white text-slate-950 font-mono text-xs font-black uppercase px-4 py-1.5 transition-colors cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>POST WPM</span>
            </button>
          </form>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onNextPassage}
          className="inline-flex items-center gap-2 rounded-full border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-6 py-3 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] transition-colors cursor-pointer"
        >
          <span>NEXT SCROLL</span>
          <ArrowRight className="h-5 w-5" />
        </button>

        {onRetrySame && (
          <button
            type="button"
            onClick={onRetrySame}
            className="inline-flex items-center gap-2 rounded-full border-2 border-slate-950/25 dark:border-white/25 bg-white dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-950 dark:text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Retry</span>
          </button>
        )}

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border-2 border-slate-900/20 dark:border-white/15 px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 hover:border-slate-900 dark:hover:border-white/40 transition-colors"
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
