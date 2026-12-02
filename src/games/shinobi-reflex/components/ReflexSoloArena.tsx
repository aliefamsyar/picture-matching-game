import { Crosshair, Play, RotateCcw, Send, Trophy } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { getAvatarMeta } from '../../../components/ShinobiAvatar'
import { usePlatform } from '../../../context/PlatformContext'
import { loadShinobiCallsign } from '../../../utils/matchLeaderboard'
import type {
  ReflexDifficulty,
  ReflexLeaderboardCategory,
  ReflexRoundSummary,
} from '../types/reflex'
import { formatReactionMs, REFLEX_DIFFICULTY_CONFIGS } from '../utils/reflexLogic'
import { recordReflexRound, submitReflexLeaderboardScore } from '../utils/storage'
import { ReflexTargetStage, type LiveReflexTelemetry } from './ReflexTargetStage'

interface ReflexSoloArenaProps {
  difficulty: ReflexDifficulty
  onChangeDifficulty: (d: ReflexDifficulty) => void
  onOpenLeaderboard: (category: ReflexLeaderboardCategory) => void
}

export function ReflexSoloArena({
  difficulty,
  onChangeDifficulty,
  onOpenLeaderboard,
}: ReflexSoloArenaProps) {
  const { avatar, isMuted, reflexRecords, setReflexRecords } = usePlatform()
  const avatarMeta = getAvatarMeta(avatar)

  const [status, setStatus] = useState<'idle' | 'playing' | 'finished'>('idle')
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1)
  const [telemetry, setTelemetry] = useState<LiveReflexTelemetry>({
    score: 0,
    hits: 0,
    misses: 0,
    decoyHits: 0,
    streak: 0,
    bestStreak: 0,
    avgReactionMs: 0,
    accuracy: 100,
    remainingMs: REFLEX_DIFFICULTY_CONFIGS[difficulty].durationMs,
  })
  const [summary, setSummary] = useState<ReflexRoundSummary | null>(null)
  const [isNewBest, setIsNewBest] = useState(false)
  const [callsign, setCallsign] = useState(() => loadShinobiCallsign(avatarMeta.label))
  const [posting, setPosting] = useState(false)
  const [postedRank, setPostedRank] = useState<number | null>(null)
  const [didPost, setDidPost] = useState(false)

  const startRound = useCallback(
    (nextDiff?: ReflexDifficulty) => {
      const targetDiff = nextDiff ?? difficulty
      setSeed(Math.floor(Math.random() * 1_000_000_000) + 1)
      setSummary(null)
      setIsNewBest(false)
      setDidPost(false)
      setPostedRank(null)
      setTelemetry({
        score: 0,
        hits: 0,
        misses: 0,
        decoyHits: 0,
        streak: 0,
        bestStreak: 0,
        avgReactionMs: 0,
        accuracy: 100,
        remainingMs: REFLEX_DIFFICULTY_CONFIGS[targetDiff].durationMs,
      })
      setStatus('playing')
    },
    [difficulty],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && status === 'playing') {
        startRound()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [status, startRound])

  const handleComplete = useCallback(
    (result: ReflexRoundSummary) => {
      setStatus('finished')
      setSummary(result)
      setCallsign(loadShinobiCallsign(avatarMeta.label))
      const saved = recordReflexRound(difficulty, result)
      setReflexRecords(saved.records)
      setIsNewBest(saved.isNewBestScore)
    },
    [difficulty, avatarMeta.label, setReflexRecords],
  )

  const handlePostScore = async () => {
    if (!summary || posting || didPost || summary.hits < 1 || summary.score < 50) return
    setPosting(true)
    const res = await submitReflexLeaderboardScore({
      category: difficulty,
      playerName: callsign.trim() || avatarMeta.label,
      avatar,
      score: summary.score,
      avgReactionMs: summary.avgReactionMs || 450,
      fastestReactionMs: summary.fastestReactionMs,
      accuracy: summary.accuracy,
      hits: summary.hits,
      bestStreak: summary.bestStreak,
    })
    setPosting(false)
    setDidPost(res.ok)
    setPostedRank(res.rank)
  }

  const diffRec = reflexRecords.byDifficulty[difficulty]
  const cfg = REFLEX_DIFFICULTY_CONFIGS[difficulty]
  const timePct = Math.max(0, Math.min(100, (telemetry.remainingMs / cfg.durationMs) * 100))

  return (
    <div className="space-y-4">
      {/* Compact Controls + Difficulty Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.values(REFLEX_DIFFICULTY_CONFIGS)).map((item) => {
            const active = item.id === difficulty
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onChangeDifficulty(item.id)
                  setStatus('idle')
                  setSummary(null)
                  setTelemetry((prev) => ({ ...prev, remainingMs: item.durationMs }))
                }}
                className={`inline-flex items-center gap-1.5 border-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                  active
                    ? 'border-slate-950 dark:border-cyan-300 bg-cyan-400 text-slate-950 shadow-[2px_2px_0px_#0f172a]'
                    : 'border-slate-900/15 dark:border-white/15 bg-white/75 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-cyan-400'
                }`}
              >
                <span className="opacity-70">{item.jp}</span>
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300 border border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] px-3 py-1">
            BEST: <strong className="text-orange-600 dark:text-amber-300">{diffRec.bestScore}</strong>
          </span>
          {status === 'playing' && (
            <button
              type="button"
              onClick={() => startRound()}
              className="inline-flex items-center gap-1.5 border-2 border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/[0.06] hover:border-orange-500 px-3 py-1 font-mono text-[11px] font-bold uppercase text-slate-800 dark:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ESC</span>
            </button>
          )}
        </div>
      </div>

      {/* Live 5-Metric Telemetry Bar + Timer Progress */}
      <div className="border-2 border-slate-950/20 dark:border-white/15 bg-white/85 dark:bg-[#120e1f]/85 backdrop-blur-md">
        <div className="h-1.5 w-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 via-sky-500 to-orange-500 origin-left transition-transform duration-75"
            style={{ transform: `scaleX(${timePct / 100})` }}
          />
        </div>
        <div className="grid grid-cols-5 divide-x divide-slate-900/10 dark:divide-white/10 py-2.5 px-2 text-center">
          <HudCell label="TIME" value={`${(telemetry.remainingMs / 1000).toFixed(1)}s`} accent="text-cyan-600 dark:text-cyan-300" />
          <HudCell label="SCORE" value={String(telemetry.score)} accent="text-orange-600 dark:text-amber-300" />
          <HudCell label="STREAK" value={`x${telemetry.streak}`} accent="text-red-600 dark:text-red-400" />
          <HudCell label="AVG MS" value={formatReactionMs(telemetry.avgReactionMs || null)} accent="text-slate-950 dark:text-white" />
          <HudCell label="ACC" value={`${telemetry.accuracy}%`} accent="text-emerald-600 dark:text-emerald-400" />
        </div>
      </div>

      {/* Interactive 60fps Kunai Dojo Stage */}
      <ReflexTargetStage
        difficulty={difficulty}
        active={status === 'playing'}
        seed={seed}
        isMuted={isMuted}
        onTelemetry={setTelemetry}
        onRoundComplete={handleComplete}
        idleOverlay={
          status === 'idle' ? (
            <div className="absolute inset-0 z-30 bg-slate-950/55 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center gap-4">
              <Crosshair className="h-12 w-12 text-cyan-400" />
              <div>
                <h2 className="font-naruto text-4xl sm:text-5xl text-white tracking-wider">
                  {cfg.jp} {cfg.label.toUpperCase()} DOJO
                </h2>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300 mt-1">
                  30s · STRIKE TARGETS &amp; ORBS · DODGE SKULL DECOYS
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  startRound()
                }}
                className="inline-flex items-center gap-2 border-2 border-slate-950 bg-gradient-to-r from-cyan-400 to-amber-300 hover:brightness-110 text-slate-950 px-7 py-3 font-naruto text-2xl tracking-widest shadow-[4px_4px_0px_#000] cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>START STRIKE</span>
              </button>
            </div>
          ) : status === 'finished' && summary ? (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 bg-slate-950/88 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center"
            >
              <div className="w-full max-w-md space-y-4">
                <div className="space-y-1">
                  {isNewBest && (
                    <span className="inline-block bg-amber-400 text-slate-950 font-mono text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5">
                      NEW PERSONAL BEST!
                    </span>
                  )}
                  <h2 className="font-naruto text-5xl text-white tracking-wider leading-none">
                    {summary.score} <span className="text-cyan-400">PTS</span>
                  </h2>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <MiniStat label="AVG MS" value={formatReactionMs(summary.avgReactionMs || null)} />
                  <MiniStat label="FASTEST" value={formatReactionMs(summary.fastestReactionMs)} />
                  <MiniStat label="ACC" value={`${summary.accuracy}%`} />
                  <MiniStat label="STREAK" value={`x${summary.bestStreak}`} />
                </div>

                {/* 1-Click Leaderboard Post */}
                {summary.hits >= 1 && summary.score >= 50 && (
                  <div className="border-2 border-cyan-400/50 bg-cyan-500/10 p-2.5">
                    {didPost ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black text-cyan-300">
                          <Trophy className="h-4 w-4 text-amber-400" />
                          {postedRank ? `RANK #${postedRank} POSTED!` : 'SCORE POSTED!'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenLeaderboard(difficulty)}
                          className="bg-cyan-400 text-slate-950 px-3 py-1 font-mono text-[10px] font-black uppercase cursor-pointer"
                        >
                          BOARD →
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          void handlePostScore()
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={callsign}
                          onChange={(e) => setCallsign(e.target.value)}
                          maxLength={16}
                          placeholder="Shinobi name"
                          className="min-w-0 flex-1 bg-black/60 border border-white/25 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:border-cyan-400"
                        />
                        <button
                          type="submit"
                          disabled={posting}
                          className="inline-flex items-center gap-1 bg-cyan-400 hover:bg-amber-300 text-slate-950 font-black px-3.5 py-1.5 text-xs uppercase cursor-pointer disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>{posting ? '...' : 'POST'}</span>
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => startRound()}
                    className="flex-1 inline-flex items-center justify-center gap-2 border-2 border-cyan-300 bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 py-2.5 px-5 font-naruto text-2xl tracking-wider cursor-pointer"
                  >
                    <RotateCcw className="h-5 w-5" />
                    <span>PLAY AGAIN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLeaderboard(difficulty)}
                    className="inline-flex items-center gap-1.5 border-2 border-white/25 bg-white/10 hover:bg-white/20 text-white py-2.5 px-4 font-naruto text-xl tracking-wider cursor-pointer"
                  >
                    <Trophy className="h-4 w-4 text-amber-300" />
                    <span>BOARD</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null
        }
      />
    </div>
  )
}

function HudCell({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="px-1">
      <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={`font-naruto text-xl sm:text-2xl tabular-nums leading-none mt-0.5 ${accent}`}>
        {value}
      </p>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white/10 border border-white/15 py-2 px-1">
      <p className="font-mono text-[9px] font-bold text-slate-400">{label}</p>
      <p className="font-naruto text-xl text-white tabular-nums leading-none mt-1">{value}</p>
    </div>
  )
}
