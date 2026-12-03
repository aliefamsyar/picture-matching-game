import { ArrowUpRight, Crown, Flame, Globe, Medal, RefreshCw, Swords, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import { getMatchClientId } from '../../../utils/matchLeaderboard'
import { SAGA_ELEMENTS } from '../data/sagaData'
import type { SagaLeaderboardCategory, SagaLeaderboardEntry } from '../types/saga'
import { fetchSagaLeaderboard } from '../utils/storage'

interface SagaLeaderboardProps {
  initialCategory?: SagaLeaderboardCategory
  onJumpPlay: (cat: SagaLeaderboardCategory) => void
}

const TABS: { id: SagaLeaderboardCategory; label: string; jp: string }[] = [
  { id: 'power', label: 'POWER RANK', jp: '戦力' },
  { id: 'boss', label: 'BOSS HUNT', jp: '討伐' },
  { id: 'pvp', label: 'PVP ARENA', jp: '対決' },
]

export function SagaLeaderboard({
  initialCategory = 'power',
  onJumpPlay,
}: SagaLeaderboardProps) {
  const [category, setCategory] = useState<SagaLeaderboardCategory>(initialCategory)
  const [entries, setEntries] = useState<SagaLeaderboardEntry[]>([])
  const [source, setSource] = useState<'global' | 'local'>('global')
  const [loading, setLoading] = useState(true)
  const ownId = getMatchClientId()

  useEffect(() => {
    setCategory(initialCategory)
  }, [initialCategory])

  const load = useCallback(async (cat: SagaLeaderboardCategory) => {
    setLoading(true)
    const res = await fetchSagaLeaderboard(cat)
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
        <div role="tablist" aria-label="Saga leaderboard category" className="flex flex-wrap gap-1.5">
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
                    ? 'border-slate-950 dark:border-amber-300 bg-amber-400 text-slate-950 shadow-[2px_2px_0px_#0f172a]'
                    : 'border-slate-900/15 dark:border-white/15 bg-white/75 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-amber-400'
                }`}
              >
                <span className="opacity-70">{t.jp}</span>
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 border border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300">
            <Globe className="h-3 w-3 text-emerald-500" />
            {source === 'global' ? 'GLOBAL LIVE' : 'LOCAL'}
          </span>
          <button
            type="button"
            onClick={() => void load(category)}
            disabled={loading}
            className="inline-flex items-center gap-1 border-2 border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/[0.05] hover:border-amber-400 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            <span>SYNC</span>
          </button>
        </div>
      </div>

      {loading && entries.length === 0 ? (
        <div className="border-2 border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.03] p-10 text-center font-mono text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
          LOADING {activeMeta.label}...
        </div>
      ) : entries.length === 0 ? (
        <div className="border-2 border-slate-900 dark:border-white/15 bg-white/85 dark:bg-white/[0.03] p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="inline-flex h-12 w-12 items-center justify-center border-2 border-slate-950 bg-amber-400 text-slate-950">
              <Trophy className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-naruto text-3xl text-slate-950 dark:text-white leading-none">
                CLAIM #1 KAGE RANK
              </h3>
              <p className="font-mono text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mt-1">
                WIN A MISSION OR PVP DUEL TO POST YOUR SHINOBI.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onJumpPlay(category)}
            className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-5 py-3 font-naruto text-2xl tracking-wider cursor-pointer"
          >
            <span>ENTER BATTLE</span>
            <ArrowUpRight className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3.5">
            {top3.map((row) => {
              const isYou = row.clientId === ownId
              const isGold = row.rank === 1
              const el = SAGA_ELEMENTS[row.primaryElement] ?? SAGA_ELEMENTS.fire
              return (
                <div
                  key={row.id}
                  className={`border-2 p-4 ${
                    isGold
                      ? 'border-amber-400 bg-gradient-to-br from-amber-100/85 via-orange-50/90 to-white dark:from-amber-500/18 dark:via-red-500/10 dark:to-[#180f24]'
                      : 'border-slate-900/20 dark:border-white/15 bg-white/85 dark:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] font-black px-2 py-0.5 border ${
                        isGold
                          ? 'border-slate-950 bg-amber-400 text-slate-950'
                          : 'border-slate-400 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white'
                      }`}
                    >
                      {isGold ? <Crown className="h-3 w-3" /> : <Medal className="h-3 w-3" />}
                      #{row.rank}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`font-mono text-[9px] font-black px-1.5 py-0.5 border ${el.badgeClass}`}>
                        {el.jp} LV.{row.level}
                      </span>
                      {isYou && (
                        <span className="bg-red-600 text-white font-mono text-[9px] font-black px-1.5 py-0.5">
                          YOU
                        </span>
                      )}
                    </div>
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
                        <span className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-300">
                          <Swords className="h-3 w-3" />
                          {row.bossesCleared}/6
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {row.pvpWins}W
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {rest.length > 0 && (
            <div className="border-2 border-slate-900/20 dark:border-white/15 bg-white/85 dark:bg-[#130d1e]/80 divide-y divide-slate-900/10 dark:divide-white/10">
              {rest.map((row) => {
                const isYou = row.clientId === ownId
                const el = SAGA_ELEMENTS[row.primaryElement] ?? SAGA_ELEMENTS.fire
                return (
                  <div
                    key={row.id}
                    className={`px-4 py-2.5 flex items-center justify-between gap-3 ${
                      isYou ? 'bg-amber-400/12' : ''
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
                      <span className={`font-mono text-[9px] font-black px-1 border ${el.badgeClass}`}>
                        {el.jp} LV.{row.level}
                      </span>
                      {isYou && (
                        <span className="bg-red-600 text-white font-mono text-[9px] font-black px-1.5 py-0.5">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 shrink-0 font-mono text-xs font-bold tabular-nums">
                      <span className="text-orange-600 dark:text-amber-300">{row.score} PWR</span>
                      <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
                        {row.bossesCleared}/6 BOSS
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
