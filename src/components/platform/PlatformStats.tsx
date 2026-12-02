import { motion } from 'framer-motion'
import { Keyboard, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { TypoRecords } from '../../games/shinobi-typo/types/typo'
import type { PlayerRecords } from '../../types/game'
import { formatTime } from '../../utils/scoring'

interface PlatformStatsProps {
  matchRecords: PlayerRecords
  typoRecords: TypoRecords
}

function computeShinobiRank(matchRecords: PlayerRecords, typoRecords: TypoRecords): {
  title: string
  jp: string
} {
  const matchWins =
    matchRecords.solo.easy.gamesWon +
    matchRecords.solo.medium.gamesWon +
    matchRecords.solo.hard.gamesWon +
    matchRecords.daily.totalDailyClears +
    matchRecords.race.raceWins
  const totalSessions = matchWins + typoRecords.racesCompleted
  const highSkill =
    typoRecords.bestWpm >= 85 || matchRecords.race.raceWins >= 5 || matchRecords.bestComboStreak >= 8

  if (totalSessions >= 15 && highSkill) return { title: 'HOKAGE', jp: '火影' }
  if (totalSessions >= 10 || typoRecords.bestWpm >= 70) return { title: 'ANBU', jp: '暗部' }
  if (totalSessions >= 6 || typoRecords.bestWpm >= 55) return { title: 'JONIN', jp: '上忍' }
  if (totalSessions >= 3 || typoRecords.bestWpm >= 35) return { title: 'CHUNIN', jp: '中忍' }
  if (totalSessions >= 1) return { title: 'GENIN', jp: '下忍' }
  return { title: 'ACADEMY', jp: '見習' }
}

export function PlatformStats({ matchRecords, typoRecords }: PlatformStatsProps) {
  const bestSoloScore = Math.max(
    matchRecords.solo.easy.bestScore,
    matchRecords.solo.medium.bestScore,
    matchRecords.solo.hard.bestScore,
  )
  const fastestSoloTime = [
    matchRecords.solo.easy.bestTimeSeconds,
    matchRecords.solo.medium.bestTimeSeconds,
    matchRecords.solo.hard.bestTimeSeconds,
  ].reduce<number | null>((best, curr) => {
    if (curr === null) return best
    return best === null ? curr : Math.min(best, curr)
  }, null)

  const rank = computeShinobiRank(matchRecords, typoRecords)

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.28 }}
      aria-label="Shinobi Brain stats"
      className="border-2 border-slate-950 dark:border-white/20 bg-white/85 dark:bg-[#120a1a]/82 backdrop-blur-md p-5 sm:p-6 shadow-[5px_5px_0px_#0f172a] space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="border-2 border-red-600 text-red-600 dark:border-amber-400 dark:text-amber-400 px-2 py-0.5 font-black text-xs">
            {rank.jp}
          </span>
          <h2 className="font-naruto text-3xl text-slate-950 dark:text-white leading-none">
            RANK: <span className="text-red-600 dark:text-amber-400">{rank.title}</span>
          </h2>
        </div>
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          LOCAL STATS
        </span>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 lg:gap-0">
        <div className="lg:pr-8 lg:border-r border-slate-900/15 dark:border-white/12 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-orange-600 dark:text-orange-400">
              <Layers className="h-3.5 w-3.5" />
              SHINOBIMATCH
            </span>
            <Link
              to="/shinobimatch"
              className="font-mono text-[10px] font-bold text-slate-400 hover:text-orange-500"
            >
              PLAY →
            </Link>
          </div>

          <div className="grid grid-cols-4 divide-x divide-slate-900/15 dark:divide-white/12">
            <StatCell label="CHAKRA" value={String(bestSoloScore)} accent="text-orange-600 dark:text-orange-400" />
            <StatCell label="TIME" value={formatTime(fastestSoloTime)} accent="text-slate-950 dark:text-white" />
            <StatCell label="COMBO" value={`x${matchRecords.bestComboStreak}`} accent="text-red-600 dark:text-red-400" />
            <StatCell label="WINS" value={String(matchRecords.race.raceWins)} accent="text-amber-600 dark:text-amber-300" />
          </div>
        </div>

        <div className="lg:pl-8 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-400">
              <Keyboard className="h-3.5 w-3.5" />
              SHINOBI TYPO
            </span>
            <Link
              to="/shinobi-typo"
              className="font-mono text-[10px] font-bold text-slate-400 hover:text-amber-400"
            >
              PLAY →
            </Link>
          </div>

          <div className="grid grid-cols-4 divide-x divide-slate-900/15 dark:divide-white/12">
            <StatCell label="WPM" value={typoRecords.bestWpm > 0 ? String(typoRecords.bestWpm) : '—'} accent="text-amber-600 dark:text-amber-300" />
            <StatCell label="ACC" value={typoRecords.bestAccuracy > 0 ? `${typoRecords.bestAccuracy}%` : '—'} accent="text-emerald-600 dark:text-emerald-400" />
            <StatCell label="RACES" value={String(typoRecords.racesCompleted)} accent="text-slate-950 dark:text-white" />
            <StatCell label="MP WINS" value={String(typoRecords.multiplayerWins)} accent="text-red-600 dark:text-red-400" />
          </div>
        </div>
      </div>
    </motion.section>
  )
}

function StatCell({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="px-2.5 first:pl-0 last:pr-0">
      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={`font-naruto text-2xl sm:text-3xl tabular-nums leading-none mt-1 ${accent}`}>
        {value}
      </p>
    </div>
  )
}
