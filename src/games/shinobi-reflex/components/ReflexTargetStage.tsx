import { CloudFog, Crosshair, Flame, Skull, Sparkles } from 'lucide-react'
import { memo, useEffect, useRef, useState } from 'react'
import type {
  ReflexDifficulty,
  ReflexHitPopup,
  ReflexRoundSummary,
  ReflexTarget,
} from '../types/reflex'
import {
  calculateAvgReactionMs,
  calculateReflexAccuracy,
  computeStreakMultiplier,
  createSeededRng,
  REFLEX_DIFFICULTY_CONFIGS,
  scoreDecoyPenalty,
  scoreTargetHit,
  spawnReflexTarget,
} from '../utils/reflexLogic'
import { playDecoyBlastSound, playGoldenHitSound, playKunaiHitSound } from '../utils/sound'

export interface LiveReflexTelemetry {
  score: number
  hits: number
  misses: number
  decoyHits: number
  streak: number
  bestStreak: number
  avgReactionMs: number
  accuracy: number
  remainingMs: number
}

interface ReflexTargetStageProps {
  difficulty: ReflexDifficulty
  active: boolean
  seed: number
  isMuted: boolean
  smokeActive?: boolean
  trapNonce?: number
  onTelemetry?: (stats: LiveReflexTelemetry) => void
  onRoundComplete?: (summary: ReflexRoundSummary) => void
  idleOverlay?: React.ReactNode
}

export const ReflexTargetStage = memo(function ReflexTargetStage({
  difficulty,
  active,
  seed,
  isMuted,
  smokeActive = false,
  trapNonce = 0,
  onTelemetry,
  onRoundComplete,
  idleOverlay,
}: ReflexTargetStageProps) {
  const config = REFLEX_DIFFICULTY_CONFIGS[difficulty]
  const [targets, setTargets] = useState<ReflexTarget[]>([])
  const [popups, setPopups] = useState<ReflexHitPopup[]>([])
  const [shakeFlash, setShakeFlash] = useState(false)
  const [nowMs, setNowMs] = useState(0)

  const targetsRef = useRef<ReflexTarget[]>([])
  const rngRef = useRef<() => number>(createSeededRng(seed))
  const seqRef = useRef(0)
  const popupSeqRef = useRef(0)
  const startTimeRef = useRef(0)
  const lastSpawnRef = useRef(0)
  const lastTickRef = useRef(0)
  const lastTelemetryRef = useRef(0)
  const completedRef = useRef(false)
  const mutedRef = useRef(isMuted)
  const onTelemetryRef = useRef(onTelemetry)
  const onRoundCompleteRef = useRef(onRoundComplete)

  const statsRef = useRef({
    score: 0,
    hits: 0,
    goldenHits: 0,
    misses: 0,
    decoyHits: 0,
    decoysDodged: 0,
    streak: 0,
    bestStreak: 0,
    reactions: [] as number[],
  })

  useEffect(() => {
    mutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    onTelemetryRef.current = onTelemetry
    onRoundCompleteRef.current = onRoundComplete
  }, [onTelemetry, onRoundComplete])

  const pushPopup = (x: number, y: number, text: string, accent: ReflexHitPopup['accent']) => {
    popupSeqRef.current += 1
    const id = popupSeqRef.current
    setPopups((prev) => [...prev.slice(-6), { id, x, y, text, accent }])
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id))
    }, 620)
  }

  const emitTelemetry = (remainingMs: number) => {
    const s = statsRef.current
    onTelemetryRef.current?.({
      score: s.score,
      hits: s.hits,
      misses: s.misses,
      decoyHits: s.decoyHits,
      streak: s.streak,
      bestStreak: s.bestStreak,
      avgReactionMs: calculateAvgReactionMs(s.reactions),
      accuracy: calculateReflexAccuracy(s.hits, s.misses, s.decoyHits),
      remainingMs: Math.max(0, remainingMs),
    })
  }

  // Inject 2 bonus decoy bombs whenever a rival casts Clone Trap
  const lastTrapNonceRef = useRef(trapNonce)
  useEffect(() => {
    if (!active || trapNonce === lastTrapNonceRef.current) return
    lastTrapNonceRef.current = trapNonce
    const now = performance.now()
    const next = [...targetsRef.current]
    for (let i = 0; i < 2; i++) {
      seqRef.current += 1
      next.push(
        spawnReflexTarget({
          rng: rngRef.current,
          config,
          now,
          seq: seqRef.current,
          existing: next,
          forceKind: 'decoy',
        }),
      )
    }
    targetsRef.current = next
    setTargets(next)
  }, [trapNonce, active, config])

  // Main 60fps loop (runs ONLY while round is active)
  useEffect(() => {
    if (!active) {
      targetsRef.current = []
      setTargets([])
      return
    }

    const now = performance.now()
    rngRef.current = createSeededRng(seed)
    seqRef.current = 0
    startTimeRef.current = now
    lastSpawnRef.current = now - config.spawnIntervalMs + 180
    lastTickRef.current = now
    lastTelemetryRef.current = 0
    completedRef.current = false
    statsRef.current = {
      score: 0,
      hits: 0,
      goldenHits: 0,
      misses: 0,
      decoyHits: 0,
      decoysDodged: 0,
      streak: 0,
      bestStreak: 0,
      reactions: [],
    }
    targetsRef.current = []
    setTargets([])
    setPopups([])
    emitTelemetry(config.durationMs)

    let rafId = 0
    const step = (ts: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (ts - lastTickRef.current) / 1000))
      lastTickRef.current = ts
      const elapsed = ts - startTimeRef.current
      const remaining = config.durationMs - elapsed

      if (remaining <= 0) {
        if (!completedRef.current) {
          completedRef.current = true
          targetsRef.current = []
          setTargets([])
          emitTelemetry(0)
          const s = statsRef.current
          const fastest = s.reactions.length > 0 ? Math.min(...s.reactions) : null
          onRoundCompleteRef.current?.({
            score: s.score,
            hits: s.hits,
            goldenHits: s.goldenHits,
            misses: s.misses,
            decoyHits: s.decoyHits,
            decoysDodged: s.decoysDodged,
            bestStreak: s.bestStreak,
            avgReactionMs: calculateAvgReactionMs(s.reactions),
            fastestReactionMs: fastest ? Math.round(fastest) : null,
            accuracy: calculateReflexAccuracy(s.hits, s.misses, s.decoyHits),
          })
        }
        return
      }

      let changed = false
      const surviving: ReflexTarget[] = []
      for (const t of targetsRef.current) {
        if (ts >= t.expiresAt) {
          changed = true
          if (t.kind === 'decoy') {
            statsRef.current.decoysDodged += 1
          } else {
            statsRef.current.misses += 1
            statsRef.current.streak = 0
          }
          continue
        }

        // Smooth drift in Medium/Hard modes
        if (t.vx !== 0 || t.vy !== 0) {
          let nx = t.x + t.vx * dtSec
          let ny = t.y + t.vy * dtSec
          let nvx = t.vx
          let nvy = t.vy
          if (nx < 10 || nx > 90) {
            nvx = -nvx
            nx = Math.max(10, Math.min(90, nx))
          }
          if (ny < 14 || ny > 86) {
            nvy = -nvy
            ny = Math.max(14, Math.min(86, ny))
          }
          surviving.push({ ...t, x: nx, y: ny, vx: nvx, vy: nvy })
          changed = true
        } else {
          surviving.push(t)
        }
      }

      // Spawn new target if under active cap
      if (ts - lastSpawnRef.current >= config.spawnIntervalMs && surviving.length < config.maxActive) {
        lastSpawnRef.current = ts
        seqRef.current += 1
        surviving.push(
          spawnReflexTarget({
            rng: rngRef.current,
            config,
            now: ts,
            seq: seqRef.current,
            existing: surviving,
          }),
        )
        changed = true
      }

      if (changed) {
        targetsRef.current = surviving
        setTargets(surviving)
      }

      // Throttle visual ring + telemetry updates (~15fps for rings, ~10fps for HUD)
      if (ts - lastTelemetryRef.current >= 80) {
        lastTelemetryRef.current = ts
        setNowMs(ts)
        emitTelemetry(remaining)
      }

      rafId = window.requestAnimationFrame(step)
    }

    rafId = window.requestAnimationFrame(step)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, seed, difficulty])

  const handleTargetStrike = (target: ReflexTarget, e: React.PointerEvent) => {
    e.stopPropagation()
    if (!active) return
    const ts = performance.now()
    const exists = targetsRef.current.some((t) => t.id === target.id)
    if (!exists) return

    const remainingTargets = targetsRef.current.filter((t) => t.id !== target.id)
    targetsRef.current = remainingTargets
    setTargets(remainingTargets)

    const s = statsRef.current
    if (target.kind === 'decoy') {
      playDecoyBlastSound(mutedRef.current)
      s.decoyHits += 1
      s.streak = 0
      s.score = Math.max(0, s.score + scoreDecoyPenalty())
      setShakeFlash(true)
      window.setTimeout(() => setShakeFlash(false), 260)
      pushPopup(target.x, target.y, 'DECOY! -120', 'red')
    } else {
      const reactionMs = Math.max(80, Math.round(ts - target.spawnedAt))
      const streakBoost = target.kind === 'golden' ? 2 : 1
      s.hits += 1
      if (target.kind === 'golden') s.goldenHits += 1
      s.streak += streakBoost
      s.bestStreak = Math.max(s.bestStreak, s.streak)
      s.reactions.push(reactionMs)
      const { points, tag } = scoreTargetHit(target.kind, reactionMs, s.streak)
      s.score += points
      if (target.kind === 'golden') {
        playGoldenHitSound(mutedRef.current)
        pushPopup(target.x, target.y, `${tag} +${points}`, 'cyan')
      } else {
        playKunaiHitSound(mutedRef.current, s.streak)
        pushPopup(
          target.x,
          target.y,
          `${reactionMs}ms · +${points}`,
          reactionMs <= 340 ? 'gold' : 'emerald',
        )
      }
    }

    emitTelemetry(config.durationMs - (ts - startTimeRef.current))
  }

  const handleStageMiss = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active) return
    const rect = e.currentTarget.getBoundingClientRect()
    const xPct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100
    const yPct = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100
    statsRef.current.misses += 1
    statsRef.current.streak = 0
    pushPopup(xPct, yPct, 'MISS', 'red')
    emitTelemetry(config.durationMs - (performance.now() - startTimeRef.current))
  }

  const mult = computeStreakMultiplier(statsRef.current.streak)

  return (
    <div
      onPointerDown={handleStageMiss}
      className={`relative w-full h-[420px] sm:h-[470px] overflow-hidden select-none touch-none border-2 transition-colors ${
        shakeFlash
          ? 'border-red-500 bg-red-950/85'
          : mult >= 3
            ? 'border-cyan-400/80 bg-[#0d1222]/95 shadow-[0_0_32px_rgba(34,211,238,0.28)]'
            : 'border-slate-950 dark:border-cyan-400/35 bg-[#10131f]/95 dark:bg-[#0c0d18]/95'
      } cursor-crosshair`}
    >
      {/* Subtle Training Dojo Grid + Chakra Crosshair Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(rgba(56,189,248,0.35) 1px, transparent 1px), linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '28px 28px, 84px 84px, 84px 84px',
        }}
      />

      {/* Legend Micro Strip (Top-Left) */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 border border-orange-500/40 px-2.5 py-0.5 text-orange-300">
          <Crosshair className="h-3 w-3" /> STRIKE
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 border border-cyan-400/40 px-2.5 py-0.5 text-cyan-300">
          <Sparkles className="h-3 w-3" /> 2.5× ORB
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 border border-purple-400/40 px-2.5 py-0.5 text-purple-300">
          <Skull className="h-3 w-3" /> DODGE
        </span>
      </div>

      {/* Overdrive Multiplier Badge */}
      {active && mult >= 2 && (
        <div className="pointer-events-none absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-cyan-500 to-amber-400 px-3 py-0.5 font-naruto text-lg text-slate-950 shadow-lg">
          <Flame className="h-4 w-4" />
          <span>{mult}× CHAKRA</span>
        </div>
      )}

      {/* Active Targets */}
      {targets.map((t) => {
        const totalTtl = Math.max(1, t.expiresAt - t.spawnedAt)
        const lifeFrac = Math.max(0, Math.min(1, (t.expiresAt - nowMs) / totalTtl))
        const dashOffset = 188.5 * (1 - lifeFrac)
        const size = t.radiusPx * 2

        return (
          <button
            key={t.id}
            type="button"
            onPointerDown={(e) => handleTargetStrike(t, e)}
            aria-label={
              t.kind === 'decoy'
                ? 'Shadow decoy bomb - do not click'
                : t.kind === 'golden'
                  ? 'Golden chakra orb'
                  : 'Kunai bullseye target'
            }
            style={{
              left: `${t.x}%`,
              top: `${t.y}%`,
              width: size,
              height: size,
              transform: `translate(-50%, -50%) scale(${0.72 + lifeFrac * 0.3})`,
            }}
            className="absolute z-20 rounded-full flex items-center justify-center focus:outline-none cursor-crosshair will-change-transform"
          >
            {/* Shrinking Life Fuse Ring */}
            <svg
              viewBox="0 0 68 68"
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            >
              <circle
                cx="34"
                cy="34"
                r="30"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="4"
              />
              <circle
                cx="34"
                cy="34"
                r="30"
                fill="none"
                stroke={
                  t.kind === 'golden' ? '#38bdf8' : t.kind === 'decoy' ? '#c084fc' : '#fb923c'
                }
                strokeWidth="4"
                strokeDasharray="188.5"
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
              />
            </svg>

            {t.kind === 'bullseye' && (
              <span className="h-[78%] w-[78%] rounded-full border-2 border-white/90 bg-gradient-to-br from-orange-500 via-red-600 to-rose-700 shadow-[0_0_18px_rgba(249,115,22,0.75)] flex items-center justify-center">
                <span className="h-4 w-4 rounded-full bg-amber-200 border-2 border-slate-950" />
              </span>
            )}

            {t.kind === 'golden' && (
              <span className="h-[80%] w-[80%] rounded-full border-2 border-cyan-100 bg-gradient-to-br from-cyan-300 via-sky-500 to-amber-300 shadow-[0_0_26px_rgba(56,189,248,0.95)] flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-slate-950" />
              </span>
            )}

            {t.kind === 'decoy' && (
              <span className="h-[80%] w-[80%] rounded-full border-2 border-purple-300 bg-gradient-to-br from-purple-900 via-slate-950 to-red-950 shadow-[0_0_20px_rgba(168,85,247,0.75)] flex items-center justify-center">
                <Skull className="h-5 w-5 text-purple-200" />
              </span>
            )}
          </button>
        )
      })}

      {/* Floating Impact Popups */}
      {popups.map((p) => (
        <span
          key={p.id}
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
          className={`pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full font-naruto text-xl sm:text-2xl tracking-wider drop-shadow-[0_2px_0_#000] ${
            p.accent === 'gold'
              ? 'text-amber-300'
              : p.accent === 'cyan'
                ? 'text-cyan-300'
                : p.accent === 'emerald'
                  ? 'text-emerald-300'
                  : 'text-red-400'
          }`}
        >
          {p.text}
        </span>
      ))}

      {/* Multiplayer Smoke Screen Sabotage Overlay (2.0s) */}
      {smokeActive && active && (
        <div className="pointer-events-none absolute inset-0 z-30 bg-slate-900/90 backdrop-blur-md flex flex-col items-center justify-center gap-2">
          <CloudFog className="h-12 w-12 text-slate-300 animate-pulse" />
          <span className="font-naruto text-3xl tracking-widest text-amber-300">
            SMOKE SCREEN!!
          </span>
        </div>
      )}

      {/* Idle / Countdown / Result Overlay Slot */}
      {idleOverlay}
    </div>
  )
})
