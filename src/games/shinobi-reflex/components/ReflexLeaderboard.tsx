import { ArrowUpRight, Crown, Flame, Globe, Medal, RefreshCw, Target, Trophy, Zap } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import { getMatchClientId } from '../../../utils/matchLeaderboard'
import type { ReflexLeaderboardCategory, ReflexLeaderboardEntry } from '../types/reflex'
import { formatReactionMs } from '../utils/reflexLogic'
import { fetchReflexLeaderboard } from '../utils/storage'

interface ReflexLeaderboardProps {
  initialCategory?: ReflexLeaderboardCategory
  onPlayCategory: (category: ReflexLeaderboardCategory) => void
}

const TABS: { id: ReflexLeaderboardCategory; label: string; jp: string }[] = [
  { id: 'easy', label: 'GENIN', jp: '下忍' },
  { id: 'medium', label: 'CHUNIN', jp: '中忍' },
  { id: 'hard', label: 'JONIN', jp: '上忍' },
  { id: 'multiplayer', label: 'DUEL', jp: '対決' },
]

export function ReflexLeaderboard({
  initialCategory = 'easy',
  onPlayCategory,
}: ReflexLeaderboardProps) {
  const [category, setCategory] = useState<ReflexLeaderboardCategory>(initialCategory)
  const [entries, setEntries] = useState<ReflexLeaderboardEntry[]>([])
  const [source, setSource] = useState<'global' | 'local'>('global')
  const [loading, setLoading] = useState(true)
  const ownId = getMatchClientId()

  useEffect(() => {
    setCategory(initialCategory)
  }, [initialCategory])

  const load = useCallback(async (cat: ReflexLeaderboardCategory) => {
    setLoading(true)
    const res = await fetchReflexLeaderboard(cat)
    setEntries(res.entries)
    setSource(res.source)
    setLoading(false)
  }, [])

  useEffect(() => {
    void load(category)
  }, [category, load])

  const activeMeta = TABS.find((t) => t.id === category) ?? TABS[0]
  const top3 = entries.slice(0, 3)
  const rest = entries.slice(3)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Reflex leaderboard category" className="flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const active = t.id === category
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(t.id)}
                className={`inline-flex items-center gap-1.5 border-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  active
                    ? 'border-slate-950 dark:border-cyan-300 bg-cyan-400 text-slate-950 shadow-[2px_2px_0px_#0f172a]'
                    : 'border-slate-900/15 dark:border-white/15 bg-white/75 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-cyan-400'
                }`}
              >
                <span className="opacity-70">{t.jp}</span>
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 border border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <Globe className="h-3 w-3 text-emerald-500" />
            {source === 'global' ? 'GLOBAL LIVE' : 'LOCAL'}
          </span>
          <button
            type="button"
            onClick={() => void load(category)}
            disabled={loading}
            className="inline-flex items-center gap-1 border-2 border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/[0.05] hover:border-cyan-400 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            <span>SYNC</span>
          </button>
        </div>
      </div>

      {loading && entries.length === 0 ? (
        <div className="border-2 border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.03] p-10 text-center font-mono text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          LOADING {activeMeta.label} RANKINGS...
        </div>
      ) : entries.length === 0 ? (
        <div className="border-2 border-slate-900 dark:border-white/15 bg-white/85 dark:bg-white/[0.03] p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="inline-flex h-12 w-12 items-center justify-center border-2 border-slate-950 bg-cyan-400 text-slate-950">
              <Trophy className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-naruto text-3xl text-slate-950 dark:text-white leading-none">
                CLAIM #1 IN {activeMeta.label}
              </h3>
              <p className="font-mono text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mt-1">
                FINISH A 30S RUN TO POST YOUR REFLEX SCORE.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onPlayCategory(category)}
            className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-cyan-300 bg-cyan-400 hover:bg-amber-400 text-slate-950 px-5 py-3 font-naruto text-2xl tracking-wider cursor-pointer"
          >
            <span>PLAY {activeMeta.label}</span>
            <ArrowUpRight className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3.5">
            {top3.map((row) => {
              const isYou = row.clientId === ownId
              const isGold = row.rank === 1
              return (
                <div
                  key={row.id}
                  className={`border-2 p-4 ${
                    isGold
                      ? 'border-cyan-400 bg-gradient-to-br from-cyan-100/80 via-sky-50/90 to-white dark:from-cyan-500/18 dark:via-sky-500/10 dark:to-[#131024]'
                      : 'border-slate-900/20 dark:border-white/15 bg-white/85 dark:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] font-black px-2 py-0.5 border ${
                        isGold
                          ? 'border-slate-950 bg-cyan-400 text-slate-950'
                          : 'border-slate-400 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
                      }`}
                    >
                      {isGold ? <Crown className="h-3 w-3" /> : <Medal className="h-3 w-3" />}
                      #{row.rank}
                    </span>
                    {isYou && (
                      <span className="bg-red-600 text-white font-mono text-[9px] font-black px-1.5 py-0.5">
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
                      <div className="flex items-center gap-2.5 mt-1.5 font-mono text-[11px] font-bold">
                        <span className="inline-flex items-center gap-0.5 text-orange-600 dark:text-amber-300">
                          <Flame className="h-3 w-3" />
                          {row.score}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-cyan-300">
                          <Zap className="h-3 w-3" />
                          {formatReactionMs(row.avgReactionMs)}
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

          {rest.length > 0 && (
            <div className="border-2 border-slate-900/20 dark:border-white/15 bg-white/85 dark:bg-[#120e1f]/80 divide-y divide-slate-900/10 dark:divide-white/10">
              {rest.map((row) => {
                const isYou = row.clientId === ownId
                return (
                  <div
                    key={row.id}
                    className={`px-4 py-2.5 flex items-center justify-between gap-3 ${
                      isYou ? 'bg-cyan-500/12' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 font-mono text-xs font-black text-slate-400 tabular-nums">
                        #{row.rank}
                      </span>
                      <ShinobiAvatar avatar={row.avatar} size="xs" sharp />
                      <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {row.playerName}
                      </span>
                      {isYou && (
                        <span className="bg-red-600 text-white font-mono text-[9px] font-black px-1.5 py-0.5">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 shrink-0 font-mono text-xs font-bold tabular-nums">
                      <span className="text-orange-600 dark:text-amber-300">{row.score} PTS</span>
                      <span className="text-sky-600 dark:text-cyan-300 w-14 text-right">
                        {formatReactionMs(row.avgReactionMs)}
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
        </div>
      )}
    </div>
  )
}
