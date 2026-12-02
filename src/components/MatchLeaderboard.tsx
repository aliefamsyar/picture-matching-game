import { ArrowUpRight, Clock, Crown, Flame, Globe, Medal, RefreshCw, Target, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { getTodayDateKey } from '../utils/deck'
import {
  fetchMatchLeaderboard,
  getMatchClientId,
  type MatchLeaderboardCategory,
  type MatchLeaderboardEntry,
} from '../utils/matchLeaderboard'
import { formatTime } from '../utils/scoring'
import { ShinobiAvatar } from './ShinobiAvatar'

interface MatchLeaderboardProps {
  initialCategory?: MatchLeaderboardCategory
  onLaunchCategory: (category: MatchLeaderboardCategory) => void
}

const BOARD_TABS: { id: MatchLeaderboardCategory; label: string; jp: string; meta: string }[] = [
  { id: 'easy', label: 'GENIN', jp: '下忍', meta: '4×4' },
  { id: 'medium', label: 'CHUNIN', jp: '中忍', meta: '4×6' },
  { id: 'hard', label: 'JONIN', jp: '上忍', meta: '6×6' },
  { id: 'daily', label: 'DAILY', jp: '日替', meta: 'SEED' },
  { id: 'race', label: 'RACE', jp: '対決', meta: '4-LVL' },
]

export function MatchLeaderboard({
  initialCategory = 'easy',
  onLaunchCategory,
}: MatchLeaderboardProps) {
  const [category, setCategory] = useState<MatchLeaderboardCategory>(initialCategory)
  const [entries, setEntries] = useState<MatchLeaderboardEntry[]>([])
  const [source, setSource] = useState<'global' | 'local'>('global')
  const [loading, setLoading] = useState(true)
  const ownClientId = getMatchClientId()
  const todayKey = getTodayDateKey()

  useEffect(() => {
    setCategory(initialCategory)
  }, [initialCategory])

  const loadBoard = useCallback(async (cat: MatchLeaderboardCategory) => {
    setLoading(true)
    const res = await fetchMatchLeaderboard(cat, cat === 'daily' ? todayKey : null)
    setEntries(res.entries)
    setSource(res.source)
    setLoading(false)
  }, [todayKey])

  useEffect(() => {
    void loadBoard(category)
  }, [category, loadBoard])

  const topThree = entries.slice(0, 3)
  const restRows = entries.slice(3)
  const activeTabMeta = BOARD_TABS.find((t) => t.id === category) ?? BOARD_TABS[0]

  return (
    <div className="pt-8 space-y-6">
      {/* Header Row: Category Pills + Live Badge + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Leaderboard category"
          className="flex flex-wrap items-center gap-1.5"
        >
          {BOARD_TABS.map((tab) => {
            const active = category === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={`inline-flex items-center gap-1.5 border-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  active
                    ? 'border-slate-950 dark:border-amber-300 bg-amber-400 text-slate-950 shadow-[2px_2px_0px_#0f172a]'
                    : 'border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-slate-900 dark:hover:border-white/40'
                }`}
              >
                <span className="opacity-75">{tab.jp}</span>
                <span>{tab.label}</span>
                <span className="text-[9px] opacity-70">{tab.meta}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 border border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <Globe className="h-3 w-3 text-emerald-500" />
            {source === 'global' ? 'GLOBAL LIVE' : 'LOCAL'}
            {category === 'daily' && ` · ${todayKey}`}
          </span>

          <button
            type="button"
            onClick={() => void loadBoard(category)}
            disabled={loading}
            aria-label="Refresh leaderboard"
            className="inline-flex items-center gap-1 border-2 border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/[0.05] hover:border-orange-500 dark:hover:border-amber-400 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            <span>SYNC</span>
          </button>
        </div>
      </div>

      {/* Board Content */}
      {loading && entries.length === 0 ? (
        <div className="border-2 border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.03] p-10 text-center font-mono text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          LOADING {activeTabMeta.label} RANKINGS...
        </div>
      ) : entries.length === 0 ? (
        <div className="border-2 border-slate-900 dark:border-white/15 bg-white/80 dark:bg-white/[0.03] p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center border-2 border-slate-950 dark:border-amber-300 bg-amber-300 text-slate-950 shadow-[3px_3px_0px_#0f172a]">
              <Trophy className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-naruto text-3xl text-slate-950 dark:text-white leading-none">
                CLAIM #1 IN {activeTabMeta.label}
              </h3>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">
                CLEAR A RUN TO POST YOUR SCORE ON THE BOARD.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunchCategory(category)}
            className="shrink-0 inline-flex items-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-5 py-3 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] transition-colors cursor-pointer"
          >
            <span>PLAY {activeTabMeta.label}</span>
            <ArrowUpRight className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Top 3 Hokage Podium */}
          <div className="grid sm:grid-cols-3 gap-3.5">
            {topThree.map((row) => {
              const isYou = row.clientId === ownClientId
              const isGold = row.rank === 1
              const isSilver = row.rank === 2

              return (
                <div
                  key={row.id}
                  className={`relative border-2 p-4 transition-transform ${
                    isGold
                      ? 'border-amber-400 bg-gradient-to-br from-amber-100/90 via-orange-50/90 to-white dark:from-amber-500/18 dark:via-orange-500/10 dark:to-[#180f24] shadow-[4px_4px_0px_#0f172a] dark:shadow-[0_12px_28px_-10px_rgba(251,191,36,0.35)]'
                      : isSilver
                        ? 'border-slate-400 dark:border-slate-400/50 bg-white/85 dark:bg-white/[0.04]'
                        : 'border-orange-700/45 dark:border-orange-400/35 bg-white/80 dark:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border ${
                        isGold
                          ? 'border-slate-950 bg-amber-400 text-slate-950'
                          : isSilver
                            ? 'border-slate-400 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
                            : 'border-orange-600/50 bg-orange-200 dark:bg-orange-900/50 text-orange-950 dark:text-orange-200'
                      }`}
                    >
                      {isGold ? <Crown className="h-3 w-3" /> : <Medal className="h-3 w-3" />}
                      #{row.rank}
                    </span>

                    {isYou && (
                      <span className="bg-red-600 text-white font-mono text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5">
                        YOU
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <ShinobiAvatar avatar={row.avatar} size="md" sharp />
                    <div className="min-w-0 flex-1">
                      <p className="font-naruto text-2xl text-slate-950 dark:text-white leading-none truncate">
                        {row.playerName}
                      </p>
                      <div className="flex items-center gap-2.5 mt-1.5 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-0.5 text-orange-600 dark:text-amber-300">
                          <Flame className="h-3 w-3" />
                          {row.score}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="h-3 w-3 text-sky-500" />
                          {formatTime(row.elapsedSeconds)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                          <Target className="h-3 w-3" />
                          {row.accuracy}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Ranks #4 - #20 Compact Ledger */}
          {restRows.length > 0 && (
            <div className="border-2 border-slate-900/20 dark:border-white/15 bg-white/85 dark:bg-[#140d1c]/80 divide-y divide-slate-900/10 dark:divide-white/10">
              {restRows.map((row) => {
                const isYou = row.clientId === ownClientId
                return (
                  <div
                    key={row.id}
                    className={`px-4 py-2.5 flex items-center justify-between gap-3 ${
                      isYou ? 'bg-orange-500/12 dark:bg-amber-400/12' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 font-mono text-xs font-black text-slate-400 dark:text-slate-500 tabular-nums">
                        #{row.rank}
                      </span>
                      <ShinobiAvatar avatar={row.avatar} size="xs" sharp />
                      <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {row.playerName}
                      </span>
                      {isYou && (
                        <span className="bg-red-600 text-white font-mono text-[9px] font-black uppercase px-1.5 py-0.5">
                          YOU
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 shrink-0 font-mono text-xs font-bold tabular-nums">
                      <span className="text-orange-600 dark:text-amber-300">{row.score} PTS</span>
                      <span className="text-slate-600 dark:text-slate-300 w-12 text-right">
                        {formatTime(row.elapsedSeconds)}
                      </span>
                      <span className="hidden sm:inline text-emerald-600 dark:text-emerald-400 w-10 text-right">
                        {row.accuracy}%
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Quick Play Footer Bar */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              TOP {entries.length} · BEST RUN PER SHINOBI
            </span>
            <button
              type="button"
              onClick={() => onLaunchCategory(category)}
              className="inline-flex items-center gap-1.5 border-2 border-slate-950 dark:border-amber-300 bg-slate-950 dark:bg-amber-400 text-white dark:text-slate-950 hover:bg-orange-500 hover:text-slate-950 px-4 py-1.5 font-naruto text-lg tracking-wider transition-colors cursor-pointer"
            >
              <span>CHALLENGE {activeTabMeta.label}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
