import { Crown, Keyboard, RefreshCw, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import { getMatchClientId } from '../../../utils/matchLeaderboard'
import {
  fetchTypoLeaderboard,
  type TypoLeaderboardCategory,
  type TypoLeaderboardEntry,
} from '../utils/typoLeaderboard'

interface TypoLeaderboardProps {
  initialCategory?: TypoLeaderboardCategory
  onJumpPlay: (cat: TypoLeaderboardCategory) => void
}

const TABS: { id: TypoLeaderboardCategory; label: string; jp: string }[] = [
  { id: 'easy', label: 'EASY', jp: '下忍' },
  { id: 'medium', label: 'MEDIUM', jp: '中忍' },
  { id: 'hard', label: 'HARD', jp: '上忍' },
  { id: 'seals', label: 'SEAL BLITZ', jp: '印戦' },
  { id: 'multiplayer', label: '2–6P RACE', jp: '対戦' },
]

export function TypoLeaderboard({
  initialCategory = 'easy',
  onJumpPlay,
}: TypoLeaderboardProps) {
  const [category, setCategory] = useState<TypoLeaderboardCategory>(initialCategory)
  const [entries, setEntries] = useState<TypoLeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState<'global' | 'local'>('global')
  const myClientId = getMatchClientId()

  useEffect(() => {
    setCategory(initialCategory)
  }, [initialCategory])

  const refresh = useCallback(async (cat: TypoLeaderboardCategory) => {
    setLoading(true)
    const res = await fetchTypoLeaderboard(cat)
    setEntries(res.entries)
    setSource(res.source)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh(category)
  }, [category, refresh])

  return (
    <section className="rounded-3xl border-2 border-slate-950/20 dark:border-amber-400/35 bg-white/90 dark:bg-[#140d1c]/90 backdrop-blur-md p-5 sm:p-6 space-y-5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.45)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-full bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center text-amber-500">
            <Trophy className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-naruto text-3xl text-slate-950 dark:text-white leading-none">
              SPEED RANKINGS
            </h3>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              {source === 'global' ? 'GLOBAL RUNTIME BOARD' : 'LOCAL DOJO BOARD'} · TOP 20
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh(category)}
            className="inline-flex items-center gap-1 rounded-full border-2 border-slate-900/20 dark:border-white/20 px-3 py-1.5 font-mono text-[10px] font-black uppercase text-slate-700 dark:text-slate-200 hover:border-amber-400 cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            <span>SYNC</span>
          </button>
          <button
            type="button"
            onClick={() => onJumpPlay(category)}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-4 py-1.5 font-mono text-[10px] font-black uppercase cursor-pointer"
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>RACE NOW</span>
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const active = category === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setCategory(t.id)}
              className={`rounded-full border-2 px-3.5 py-1.5 font-mono text-xs font-black uppercase transition-all cursor-pointer ${
                active
                  ? 'border-slate-950 dark:border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-slate-900/15 dark:border-white/15 bg-white/60 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:border-amber-400'
              }`}
            >
              {t.jp} · {t.label}
            </button>
          )
        })}
      </div>

      {/* Rows */}
      {loading ? (
        <div className="py-10 text-center font-mono text-xs font-bold uppercase text-slate-400">
          LOADING SCROLL RECORDS...
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-900/20 dark:border-white/15 py-10 text-center space-y-2">
          <p className="font-naruto text-2xl text-slate-700 dark:text-slate-200">
            NO SCRIBES RECORDED YET
          </p>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
            Finish a run and claim Rank #1!
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((row) => {
            const isMe = row.clientId === myClientId
            const rankTone =
              row.rank === 1
                ? 'bg-amber-400 text-slate-950'
                : row.rank === 2
                  ? 'bg-slate-300 text-slate-950'
                  : row.rank === 3
                    ? 'bg-orange-400 text-slate-950'
                    : 'bg-slate-900/10 dark:bg-white/10 text-slate-700 dark:text-slate-300'

            return (
              <div
                key={row.id}
                className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                  isMe
                    ? 'border-amber-400 bg-amber-400/10'
                    : 'border-slate-900/10 dark:border-white/10 bg-slate-900/[0.02] dark:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-7 w-7 shrink-0 rounded-full font-mono text-xs font-black flex items-center justify-center ${rankTone}`}
                  >
                    {row.rank === 1 ? <Crown className="h-3.5 w-3.5" /> : `#${row.rank}`}
                  </span>
                  <ShinobiAvatar avatar={row.avatar} size="xs" />
                  <div className="min-w-0">
                    <span className="font-bold text-sm text-slate-950 dark:text-white truncate block">
                      {row.playerName} {isMe && <em className="not-italic text-amber-400">(YOU)</em>}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 font-mono text-xs font-black tabular-nums">
                  <span className="font-naruto text-2xl text-orange-600 dark:text-amber-300 leading-none">
                    {row.wpm} WPM
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">{row.accuracy}%</span>
                  <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
                    {row.elapsedSeconds.toFixed(1)}s
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
