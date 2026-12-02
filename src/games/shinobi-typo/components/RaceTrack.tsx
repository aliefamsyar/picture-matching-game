import { CloudFog, Crown, Eye, Flag, Shield, WifiOff, Zap } from 'lucide-react'
import { memo } from 'react'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import type { RaceTrackRacer } from '../types/typo'

interface RaceTrackProps {
  racers: RaceTrackRacer[]
  title?: string
}

const LANE_COLORS = [
  'from-orange-500 via-red-600 to-amber-400',
  'from-red-600 via-rose-500 to-orange-400',
  'from-amber-400 via-orange-500 to-yellow-300',
  'from-sky-500 via-indigo-500 to-cyan-400',
  'from-emerald-500 via-teal-500 to-lime-400',
  'from-fuchsia-500 via-pink-500 to-rose-400',
]

export const RaceTrack = memo(function RaceTrack({
  racers,
  title = 'SPRINT TRACK',
}: RaceTrackProps) {
  const showLeaderBadge = racers.length > 1
  const leaderId = showLeaderBadge
    ? [...racers].sort((a, b) => {
        if (a.finished && !b.finished) return -1
        if (!a.finished && b.finished) return 1
        if (a.rank && b.rank && a.rank !== b.rank) return a.rank - b.rank
        if (b.progress !== a.progress) return b.progress - a.progress
        return b.wpm - a.wpm
      })[0]?.id
    : null

  return (
    <section
      aria-label="Live shinobi typing race track"
      className="border-2 border-slate-950 dark:border-white/15 bg-white/85 dark:bg-[#140d1c]/90 backdrop-blur-md p-4 space-y-3 shadow-[5px_5px_0px_#0f172a] dark:shadow-[0_14px_34px_-12px_rgba(220,38,38,0.3)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          {title}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-red-600 dark:text-amber-400">
          <Flag className="h-3 w-3" />
          FINISH
        </span>
      </div>

      <div className="space-y-2.5">
        {racers.map((racer, idx) => {
          const isLeader =
            showLeaderBadge && leaderId === racer.id && (racer.progress > 0 || racer.finished)
          const clampedPct = Math.max(0, Math.min(100, racer.progress))
          const laneGradient = LANE_COLORS[idx % LANE_COLORS.length]

          return (
            <div
              key={racer.id}
              className={`border px-3 py-2 transition-colors ${
                isLeader
                  ? 'border-amber-500 dark:border-amber-400/70 bg-amber-500/10'
                  : racer.isSelf
                    ? 'border-slate-900/25 dark:border-orange-400/35 bg-orange-500/[0.06]'
                    : 'border-slate-900/12 dark:border-white/10 bg-slate-900/[0.02] dark:bg-white/[0.02]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-xs font-black text-slate-950 dark:text-white truncate">
                    {racer.name}
                  </span>
                  {racer.isSelf && (
                    <span className="bg-orange-500 text-slate-950 font-mono text-[9px] font-black px-1.5 py-0.5">
                      YOU
                    </span>
                  )}
                  {isLeader && (
                    <span className="inline-flex items-center gap-0.5 bg-amber-400 text-slate-950 font-mono text-[9px] font-black px-1.5 py-0.5">
                      <Crown className="h-2.5 w-2.5" />
                      1ST
                    </span>
                  )}
                  {racer.rank && (
                    <span className="bg-emerald-400 text-slate-950 font-mono text-[9px] font-black px-1.5 py-0.5">
                      #{racer.rank}
                    </span>
                  )}
                  {racer.isBlinded && (
                    <span className="inline-flex items-center gap-0.5 bg-purple-900 text-amber-200 font-mono text-[9px] font-black px-1.5 py-0.5">
                      <CloudFog className="h-2.5 w-2.5" />
                      FOG
                    </span>
                  )}
                  {racer.isTsukuyomi && (
                    <span className="inline-flex items-center gap-0.5 bg-red-700 text-white font-mono text-[9px] font-black px-1.5 py-0.5">
                      <Eye className="h-2.5 w-2.5" />
                      WAVE
                    </span>
                  )}
                  {racer.isFrozen && (
                    <span className="inline-flex items-center gap-0.5 bg-sky-600 text-white font-mono text-[9px] font-black px-1.5 py-0.5">
                      <Zap className="h-2.5 w-2.5" />
                      LOCK
                    </span>
                  )}
                  {racer.isShielded && (
                    <span className="inline-flex items-center gap-0.5 bg-amber-400 text-slate-950 font-mono text-[9px] font-black px-1.5 py-0.5">
                      <Shield className="h-2.5 w-2.5" />
                    </span>
                  )}
                  {racer.isOnline === false && (
                    <WifiOff className="h-3 w-3 text-red-500" aria-label="Offline" />
                  )}
                </div>

                <div className="flex items-center gap-3 font-mono text-xs font-bold tabular-nums">
                  <span className="text-orange-600 dark:text-amber-300">{racer.wpm} WPM</span>
                  <span className="text-slate-500 dark:text-slate-400">{racer.accuracy}%</span>
                  <span className="text-slate-900 dark:text-white w-8 text-right">
                    {clampedPct}%
                  </span>
                </div>
              </div>

              {/* Pure GPU-Composited Track Fill (scaleX) & Runner Position (translate3d) */}
              <div className="relative h-8 flex items-center">
                <div className="relative w-full h-2.5 bg-slate-200 dark:bg-white/10 overflow-hidden border border-slate-900/15 dark:border-white/10">
                  <div
                    className={`h-full w-full origin-left bg-gradient-to-r ${laneGradient} will-change-transform transition-transform duration-200 ease-out`}
                    style={{ transform: `scaleX(${clampedPct / 100})` }}
                  />
                </div>

                <div
                  aria-hidden="true"
                  className="absolute right-0 top-1 bottom-1 w-1 bg-red-600 dark:bg-red-500"
                />

                {/* Full-width runner wrapper translated on GPU — zero layout thrash */}
                <div className="pointer-events-none absolute inset-y-0 left-0 right-8 flex items-center">
                  <div
                    className="w-full will-change-transform transition-transform duration-200 ease-out"
                    style={{ transform: `translate3d(${clampedPct}%, 0, 0)` }}
                  >
                    <ShinobiAvatar avatar={racer.avatar} size="sm" sharp />
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
})
