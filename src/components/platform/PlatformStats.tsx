import { AnimatePresence, motion } from 'framer-motion'
import { Award, ChevronDown, Keyboard, Layers, Lock, Swords } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { SagaProfile } from '../../games/shinobi-saga/types/saga'
import type { TypoRecords } from '../../games/shinobi-typo/types/typo'
import type { PlayerRecords } from '../../types/game'
import { computeBingoBadges, computeShinobiRank } from '../../utils/bingoBook'
import { formatTime } from '../../utils/scoring'

interface PlatformStatsProps {
  matchRecords: PlayerRecords
  typoRecords: TypoRecords
  sagaProfile: SagaProfile
}

const BADGE_ACCENT: Record<string, string> = {
  orange: 'border-orange-500/65 bg-orange-500/15 text-orange-600 dark:text-orange-300',
  amber: 'border-amber-400/75 bg-amber-400/15 text-amber-700 dark:text-amber-300',
  cyan: 'border-cyan-400/70 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  emerald: 'border-emerald-400/70 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  red: 'border-red-500/70 bg-red-500/15 text-red-600 dark:text-red-300',
  purple: 'border-fuchsia-400/70 bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300',
}

export function PlatformStats({
  matchRecords,
  typoRecords,
  sagaProfile,
}: PlatformStatsProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)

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

  const rank = computeShinobiRank(matchRecords, typoRecords, sagaProfile)
  const badges = computeBingoBadges(matchRecords, typoRecords, sagaProfile)
  const unlockedCount = badges.filter((b) => b.unlocked).length

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.28 }}
      aria-label="Shinobi Brain stats"
      className="relative pt-6"
    >
      {/* Seamless Top Billowing Cloud Crown Puffs */}
      <svg
        aria-hidden="true"
        viewBox="0 0 640 48"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 left-12 right-12 w-[calc(100%-6rem)] h-11 z-20 overflow-visible text-white/90 dark:text-[#160e24]"
      >
        <path
          d="M14 48 C22 22 64 12 100 24 C132 4 196 2 234 20 C272 0 364 0 404 20 C444 4 510 6 540 24 C576 12 616 22 626 48 Z"
          fill="currentColor"
        />
        <path
          d="M16 44 C24 22 64 12 100 24 C132 4 196 2 234 20 C272 0 364 0 404 20 C444 4 510 6 540 24 C576 12 614 22 624 44"
          fill="none"
          stroke="rgba(253, 230, 138, 0.32)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>

      {/* Soft Flanking Cloud Puffs */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-3.5 bottom-5 h-22 w-22 rounded-full bg-white/82 dark:bg-[#160e24]/90 border-2 border-slate-900/12 dark:border-amber-200/20 -z-10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-3.5 bottom-5 h-22 w-22 rounded-full bg-white/82 dark:bg-[#160e24]/90 border-2 border-slate-900/12 dark:border-amber-200/20 -z-10"
      />

      <div className="relative z-10 rounded-[3rem] border-2 border-slate-950/20 dark:border-amber-200/22 bg-white/86 dark:bg-[#160e24]/86 backdrop-blur-lg p-6 sm:p-7 shadow-[0_20px_46px_-14px_rgba(15,23,42,0.5)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-red-500/80 dark:border-amber-300/80 bg-red-600/10 dark:bg-amber-400/15 text-red-600 dark:text-amber-300 font-black text-xs">
              {rank.jp}
            </span>
            <h2 className="font-naruto text-3xl text-slate-950 dark:text-white leading-none">
              RANK: <span className="text-red-600 dark:text-amber-300">{rank.title}</span>
            </h2>
          </div>

          <button
            type="button"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-400/60 bg-amber-400/15 hover:bg-amber-400 hover:text-slate-950 px-3.5 py-1.5 font-mono text-[10px] font-black uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300 transition-colors cursor-pointer"
          >
            <Award className="h-3.5 w-3.5" />
            <span>BINGO BOOK {unlockedCount}/{badges.length}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${drawerOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {/* Expandable Bingo Book Trophy Medallions Drawer */}
        <AnimatePresence initial={false}>
          {drawerOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 pb-2">
                {badges.map((badge) => (
                  <div
                    key={badge.id}
                    className={`rounded-2xl border-2 px-3 py-2.5 flex items-center gap-2.5 transition-all ${
                      badge.unlocked
                        ? BADGE_ACCENT[badge.accent]
                        : 'border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.02] text-slate-400 dark:text-slate-500 opacity-60'
                    }`}
                  >
                    <div
                      className={`h-9 w-9 shrink-0 rounded-full border flex items-center justify-center font-black text-xs ${
                        badge.unlocked
                          ? 'border-current bg-white/40 dark:bg-black/30'
                          : 'border-slate-400/30 bg-black/10'
                      }`}
                    >
                      {badge.unlocked ? badge.jp : <Lock className="h-3.5 w-3.5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-naruto text-base leading-none truncate">{badge.title}</p>
                      <p className="font-mono text-[9px] font-bold opacity-85 truncate mt-0.5">
                        {badge.requirement}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid lg:grid-cols-3 gap-4">
          <div className="rounded-[1.8rem] border border-slate-900/10 dark:border-white/12 bg-slate-900/[0.03] dark:bg-white/[0.04] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-orange-600 dark:text-orange-400">
                <Layers className="h-3.5 w-3.5" />
                SHINOBIMATCH
              </span>
              <Link
                to="/shinobimatch"
                className="rounded-full bg-orange-500/15 hover:bg-orange-500 hover:text-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-orange-600 dark:text-orange-300 transition-colors"
              >
                PLAY →
              </Link>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <StatCell label="CHAKRA" value={String(bestSoloScore)} accent="text-orange-600 dark:text-orange-400" />
              <StatCell label="TIME" value={formatTime(fastestSoloTime)} accent="text-slate-950 dark:text-white" />
              <StatCell label="COMBO" value={`x${matchRecords.bestComboStreak}`} accent="text-red-600 dark:text-red-400" />
              <StatCell label="WINS" value={String(matchRecords.race.raceWins)} accent="text-amber-600 dark:text-amber-300" />
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-slate-900/10 dark:border-white/12 bg-slate-900/[0.03] dark:bg-white/[0.04] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
                <Keyboard className="h-3.5 w-3.5" />
                SHINOBI TYPO
              </span>
              <Link
                to="/shinobi-typo"
                className="rounded-full bg-amber-400/15 hover:bg-amber-400 hover:text-slate-950 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-600 dark:text-amber-300 transition-colors"
              >
                PLAY →
              </Link>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <StatCell label="WPM" value={typoRecords.bestWpm > 0 ? String(typoRecords.bestWpm) : '—'} accent="text-amber-600 dark:text-amber-300" />
              <StatCell label="ACC" value={typoRecords.bestAccuracy > 0 ? `${typoRecords.bestAccuracy}%` : '—'} accent="text-emerald-600 dark:text-emerald-400" />
              <StatCell label="RACES" value={String(typoRecords.racesCompleted)} accent="text-slate-950 dark:text-white" />
              <StatCell label="WINS" value={String(typoRecords.multiplayerWins)} accent="text-red-600 dark:text-red-400" />
            </div>
          </div>

          <div className="rounded-[1.8rem] border border-slate-900/10 dark:border-white/12 bg-slate-900/[0.03] dark:bg-white/[0.04] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-300">
                <Swords className="h-3.5 w-3.5" />
                SHINOBI SAGA
              </span>
              <Link
                to="/shinobi-saga"
                className="rounded-full bg-cyan-400/15 hover:bg-cyan-400 hover:text-slate-950 px-2.5 py-0.5 font-mono text-[10px] font-bold text-cyan-600 dark:text-cyan-300 transition-colors"
              >
                PLAY →
              </Link>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <StatCell label="LV" value={String(sagaProfile.level)} accent="text-cyan-600 dark:text-cyan-300" />
              <StatCell label="BOSS" value={`${sagaProfile.missionsCleared.length}/6`} accent="text-orange-600 dark:text-amber-300" />
              <StatCell label="TOWER" value={`F${sagaProfile.bestTowerFloor ?? 0}`} accent="text-fuchsia-600 dark:text-fuchsia-300" />
              <StatCell label="PVP" value={String(sagaProfile.pvpWins)} accent="text-red-600 dark:text-red-400" />
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  )
}

function StatCell({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-2xl bg-white/60 dark:bg-black/25 px-1.5 py-2 text-center min-w-0">
      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400 truncate">
        {label}
      </p>
      <p className={`font-naruto text-xl sm:text-2xl tabular-nums whitespace-nowrap leading-none mt-1 ${accent}`}>
        {value}
      </p>
    </div>
  )
}
