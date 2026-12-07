import { Clock, Flame, RefreshCw, RotateCcw, ScrollText, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getAvatarMeta } from '../../../components/ShinobiAvatar'
import { usePlatform } from '../../../context/PlatformContext'
import { buildHandSealBlitzRun } from '../data/handSeals'
import {
  pickRandomPassage,
  TYPO_CATEGORIES,
  TYPO_DIFFICULTIES,
} from '../data/passages'
import { useTypingEngine, type TypingCompletionPayload } from '../hooks/useTypingEngine'
import type {
  RaceTrackRacer,
  TypoCategory,
  TypoDifficulty,
  TypoPassage,
  TypoRunResult,
} from '../types/typo'
import { formatRaceTime } from '../utils/scoring'
import { recordTypoRun } from '../utils/storage'
import type { TypoLeaderboardCategory } from '../utils/typoLeaderboard'
import { PassageDisplay } from './PassageDisplay'
import { RaceTrack } from './RaceTrack'
import { TypoBurstOverlay, type TypoBurstState } from './TypoBurstOverlay'
import { TypoResults } from './TypoResults'
import { WpmSpeedometer } from './WpmSpeedometer'

interface SinglePlayerArenaProps {
  focusRequestId?: number
  initialModeVariant?: 'scroll' | 'seals'
  onOpenLeaderboard?: (cat: TypoLeaderboardCategory) => void
}

export function SinglePlayerArena({
  focusRequestId = 0,
  initialModeVariant = 'scroll',
  onOpenLeaderboard,
}: SinglePlayerArenaProps) {
  const {
    avatar,
    isMuted,
    typoRecords: records,
    setTypoRecords,
    resetTypoRecords: handleResetPlatformTypoRecords,
    triggerJiraiyaYoow,
  } = usePlatform()
  const fighter = getAvatarMeta(avatar)

  const [variant, setVariant] = useState<'scroll' | 'seals'>(initialModeVariant)
  const [difficulty, setDifficulty] = useState<TypoDifficulty>('easy')
  const [category, setCategory] = useState<TypoCategory>('shinobi')
  const [passage, setPassage] = useState<TypoPassage>(() =>
    pickRandomPassage('shinobi', 'easy'),
  )
  const [sealRun, setSealRun] = useState(() => buildHandSealBlitzRun())
  const [lastResult, setLastResult] = useState<{
    run: TypoRunResult
    isNewBest: boolean
  } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [burst, setBurst] = useState<TypoBurstState | null>(null)
  const burstTimerRef = useRef<number | null>(null)
  const lastMilestoneRef = useRef<number>(0)

  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    setVariant(initialModeVariant)
  }, [initialModeVariant])

  const triggerBurst = useCallback((text: string, subtext: string, tone: TypoBurstState['tone']) => {
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current)
    setBurst({ id: Date.now(), text, subtext, tone })
    burstTimerRef.current = window.setTimeout(() => {
      setBurst(null)
      burstTimerRef.current = null
    }, 950)
  }, [])

  const focusInput = useCallback(() => {
    window.setTimeout(() => {
      inputRef.current?.focus()
    }, 10)
  }, [])

  const activeTargetText = variant === 'seals' ? sealRun.text : passage.text
  const activeTitle = variant === 'seals' ? sealRun.title : passage.title

  const handleComplete = useCallback(
    (payload: TypingCompletionPayload) => {
      const effDiff: TypoDifficulty = variant === 'seals' ? 'medium' : passage.difficulty
      const saved = recordTypoRun(effDiff, {
        wpm: payload.wpm,
        accuracy: payload.accuracy,
        elapsedSeconds: payload.elapsedSeconds,
      })
      setTypoRecords(saved.records)
      setLastResult({
        run: {
          wpm: payload.wpm,
          accuracy: payload.accuracy,
          elapsedSeconds: payload.elapsedSeconds,
          charactersTyped: payload.charactersTyped,
          totalErrors: payload.totalErrors,
          difficulty: effDiff,
          category: variant === 'seals' ? 'shinobi' : passage.category,
          passageTitle: activeTitle,
          wpmHistory: payload.wpmHistory,
          leaderboardCategory: variant === 'seals' ? 'seals' : passage.difficulty,
        },
        isNewBest: saved.isNewOverallBest,
      })

      if (saved.isNewOverallBest) {
        triggerJiraiyaYoow(`NEW RECORD · ${payload.wpm} WPM!!`, true)
      }
    },
    [activeTitle, passage.category, passage.difficulty, setTypoRecords, triggerJiraiyaYoow, variant],
  )

  const engine = useTypingEngine({
    targetText: activeTargetText,
    disabled: lastResult !== null,
    isMuted,
    onComplete: handleComplete,
  })

  useEffect(() => {
    if (engine.streak === 0) {
      lastMilestoneRef.current = 0
      return
    }
    if (engine.streak >= 65 && lastMilestoneRef.current < 65) {
      lastMilestoneRef.current = 65
      triggerBurst('HOKAGE OVERDRIVE!!', '65 CLEAN KEYSTROKES', 'gold')
    } else if (engine.streak >= 40 && lastMilestoneRef.current < 40) {
      lastMilestoneRef.current = 40
      triggerBurst('LIGHTNING HANDS!!', '40 CLEAN KEYSTROKES', 'electric')
    } else if (engine.streak >= 20 && lastMilestoneRef.current < 20) {
      lastMilestoneRef.current = 20
      triggerBurst('SHINOBI FLOW!!', '20 CLEAN KEYSTROKES', 'fire')
    }
  }, [engine.streak, triggerBurst])

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (focusRequestId > 0 && !lastResult) {
      window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true })
      }, 380)
    }
  }, [focusRequestId, lastResult])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (engine.typed.length > 0 || lastResult !== null)) {
        e.preventDefault()
        setLastResult(null)
        engine.reset()
        focusInput()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [engine, focusInput, lastResult])

  const loadNewRun = (nextCat: TypoCategory, nextDiff: TypoDifficulty) => {
    setLastResult(null)
    if (variant === 'seals') {
      setSealRun((prev) => buildHandSealBlitzRun(prev.id))
    } else {
      setPassage((prev) => pickRandomPassage(nextCat, nextDiff, prev.id))
    }
    focusInput()
  }

  const handleSelectDifficulty = (nextDiff: TypoDifficulty) => {
    setDifficulty(nextDiff)
    setLastResult(null)
    setPassage((prev) => pickRandomPassage(category, nextDiff, prev.id))
    focusInput()
  }

  const handleSelectCategory = (nextCat: TypoCategory) => {
    setCategory(nextCat)
    setLastResult(null)
    setPassage((prev) => pickRandomPassage(nextCat, difficulty, prev.id))
    focusInput()
  }

  const handleSwitchVariant = (next: 'scroll' | 'seals') => {
    setVariant(next)
    setLastResult(null)
    if (next === 'seals') {
      setSealRun((prev) => buildHandSealBlitzRun(prev.id))
    }
    focusInput()
  }

  const handleRestartSame = () => {
    setLastResult(null)
    engine.reset()
    focusInput()
  }

  const selfRacer: RaceTrackRacer = useMemo(
    () => ({
      id: 'solo-player',
      name: fighter.label,
      avatar,
      progress: engine.evaluation.progressPercent,
      wpm: engine.wpm,
      accuracy: engine.accuracy,
      finished: engine.isFinished,
      isSelf: true,
    }),
    [avatar, engine.accuracy, engine.evaluation.progressPercent, engine.isFinished, engine.wpm, fighter.label],
  )

  // Compute completed hand seal count for visual Kanji medallions in Seal Blitz mode
  const completedSealsCount = useMemo(() => {
    if (variant !== 'seals') return 0
    const prefix = activeTargetText.slice(0, engine.evaluation.correctPrefixLength)
    if (!prefix) return 0
    let acc = 0
    let done = 0
    for (let i = 0; i < sealRun.seals.length; i++) {
      const end = acc + sealRun.seals[i].word.length
      if (prefix.length >= end) {
        done += 1
      }
      acc = end + 1
    }
    return done
  }, [activeTargetText, engine.evaluation.correctPrefixLength, sealRun.seals, variant])

  const activeDiffMeta =
    TYPO_DIFFICULTIES.find((d) => d.id === difficulty) ?? TYPO_DIFFICULTIES[0]
  const activeCatMeta =
    TYPO_CATEGORIES.find((c) => c.id === passage.category) ?? TYPO_CATEGORIES[0]
  const diffBest = records.perDifficulty[difficulty]

  return (
    <div className="space-y-6">
      <TypoBurstOverlay burst={burst} />

      {/* Top Mode Variant + Difficulty / Category Control Cloud Strip */}
      <section className="rounded-3xl border-2 border-slate-950/15 dark:border-white/12 bg-white/85 dark:bg-[#140d1c]/85 backdrop-blur-md p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Scroll Sprint vs Hand-Seal Blitz Switch */}
            <div className="inline-flex rounded-full border-2 border-slate-900/20 dark:border-amber-400/35 p-0.5 bg-slate-900/[0.04] dark:bg-black/35">
              <button
                type="button"
                onClick={() => handleSwitchVariant('scroll')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-xs font-black uppercase transition-all cursor-pointer ${
                  variant === 'scroll'
                    ? 'bg-orange-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:text-orange-500'
                }`}
              >
                <ScrollText className="h-3.5 w-3.5" />
                <span>SCROLLS</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchVariant('seals')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-xs font-black uppercase transition-all cursor-pointer ${
                  variant === 'seals'
                    ? 'bg-gradient-to-r from-red-600 to-amber-400 text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:text-amber-400'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>印 SEAL BLITZ</span>
              </button>
            </div>

            {variant === 'scroll' && (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Difficulty">
                {TYPO_DIFFICULTIES.map((diff) => {
                  const active = difficulty === diff.id
                  return (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => handleSelectDifficulty(diff.id)}
                      className={`rounded-full px-3 py-1 border-2 font-mono text-xs font-bold uppercase transition-all cursor-pointer ${
                        active
                          ? 'border-slate-950 dark:border-amber-400 bg-amber-400 text-slate-950'
                          : 'border-slate-900/15 dark:border-white/15 bg-white/70 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 hover:border-amber-400'
                      }`}
                    >
                      {diff.jp} · {diff.label}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-full border-2 border-slate-950/20 dark:border-white/20 bg-white/90 dark:bg-black/40 px-3.5 py-1.5 flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-500" />
              <span className="font-mono text-base font-black tabular-nums text-slate-950 dark:text-white">
                {formatRaceTime(engine.elapsedMs)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleRestartSame}
              title="Restart (Esc)"
              className="inline-flex items-center gap-1 rounded-full border-2 border-slate-900/20 dark:border-white/15 bg-white/80 dark:bg-white/5 hover:border-amber-400 px-3 py-2 font-mono text-[11px] font-bold uppercase text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => loadNewRun(category, difficulty)}
              title="New Scroll"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-slate-950 dark:border-amber-400/60 bg-amber-300 dark:bg-amber-400/20 hover:bg-orange-500 hover:text-white px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-slate-950 dark:text-amber-300 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Next</span>
            </button>
          </div>
        </div>

        {variant === 'scroll' ? (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Category">
            {TYPO_CATEGORIES.map((cat) => {
              const active = category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`rounded-full px-3 py-1 border font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                    active
                      ? 'border-red-600 dark:border-amber-400 bg-red-600 text-white'
                      : 'border-slate-900/15 dark:border-white/12 bg-white/60 dark:bg-white/[0.02] text-slate-600 dark:text-slate-300 hover:border-amber-400'
                  }`}
                >
                  {cat.label}
                </button>
              )
            })}
          </div>
        ) : (
          /* Visual Hand-Seal Kanji Medallions Strip */
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {sealRun.seals.map((seal, i) => {
              const done = i < completedSealsCount
              const active = i === completedSealsCount && !engine.isFinished
              return (
                <span
                  key={`${seal.word}-${i}`}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-black uppercase transition-all ${
                    done
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 scale-95'
                      : active
                        ? 'border-amber-400 bg-amber-400 text-slate-950 scale-105 shadow-[0_0_12px_rgba(251,191,36,0.65)]'
                        : 'border-slate-900/15 dark:border-white/12 text-slate-400'
                  }`}
                >
                  <span>{seal.kanji}</span>
                  <span>{seal.word}</span>
                </span>
              )
            })}
          </div>
        )}
      </section>

      {/* Live Shinobi Sprint Track */}
      <RaceTrack
        racers={[selfRacer]}
        title={variant === 'seals' ? 'HAND-SEAL CHAKRA CHANNELING' : 'SOLO TRAINING TRACK'}
      />

      {lastResult ? (
        <TypoResults
          result={lastResult.run}
          personalBestWpm={records.bestWpm}
          isNewBest={lastResult.isNewBest}
          avatar={avatar}
          playerName={fighter.label}
          onNextPassage={() => loadNewRun(category, difficulty)}
          onRetrySame={handleRestartSame}
          onOpenLeaderboard={onOpenLeaderboard}
        />
      ) : (
        <>
          <PassageDisplay
            targetText={activeTargetText}
            typed={engine.typed}
            title={activeTitle}
            categoryLabel={variant === 'seals' ? sealRun.jp : activeCatMeta.label}
            difficultyLabel={
              variant === 'seals' ? '印 SEAL BLITZ' : `${activeDiffMeta.jp} ${activeDiffMeta.rank}`
            }
            hasError={engine.evaluation.hasError}
            isFinished={engine.isFinished}
            streak={engine.streak}
            onFocusRequest={focusInput}
          />

          {/* Bottom Section: Minimal Input + Arc Speedometer + Live Telemetry */}
          <section className="space-y-4">
            <input
              ref={inputRef}
              id="shinobi-typo-solo-input"
              aria-label="Typing input"
              type="text"
              value={engine.typed}
              onChange={(e) => engine.handleInputChange(e.target.value)}
              onPaste={(e) => e.preventDefault()}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={variant === 'seals' ? 'Weave hand seals fast...' : 'Start typing...'}
              className={`w-full rounded-2xl border-2 px-5 py-3.5 font-mono text-base sm:text-lg font-bold outline-none transition-colors ${
                engine.evaluation.hasError
                  ? 'border-red-600 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-200'
                  : 'border-slate-950/30 dark:border-amber-400/60 bg-white dark:bg-[#140d1c] text-slate-950 dark:text-white focus:border-orange-500 dark:focus:border-amber-400'
              }`}
            />

            <div className="flex flex-col lg:flex-row items-stretch gap-4">
              <WpmSpeedometer
                wpm={engine.wpm}
                streak={engine.streak}
                bestWpm={records.bestWpm}
              />

              <div className="flex-1 rounded-3xl border-2 border-slate-950/15 dark:border-white/12 bg-white/85 dark:bg-[#140d1c]/85 px-5 py-3.5 flex flex-col justify-between gap-2.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-900/15 dark:divide-white/12">
                  <LiveMetric label="ACC" value={`${engine.accuracy}%`} accent="text-emerald-600 dark:text-emerald-400" />
                  <LiveMetric label="PROGRESS" value={`${engine.evaluation.progressPercent}%`} accent="text-slate-950 dark:text-white" />
                  <LiveMetric
                    label="ERRORS"
                    value={String(engine.totalErrors)}
                    accent={engine.totalErrors > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-200'}
                  />
                  <LiveMetric
                    label="BEST"
                    value={diffBest.bestWpm > 0 ? `${diffBest.bestWpm}` : '—'}
                    accent="text-amber-600 dark:text-amber-400"
                  />
                </div>

                <div className="pt-2 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between font-mono text-[10px] font-bold uppercase">
                  <span className="text-slate-500 dark:text-slate-400">
                    BEST: <strong className="text-orange-600 dark:text-amber-300">{records.bestWpm} WPM</strong> · ESC = RESTART
                  </span>

                  {confirmReset ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          handleResetPlatformTypoRecords()
                          setConfirmReset(false)
                        }}
                        className="rounded-full bg-red-600 text-white px-2.5 py-0.5 cursor-pointer hover:bg-red-500"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-full border border-slate-900/20 dark:border-white/20 px-2.5 py-0.5 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

function LiveMetric({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="pt-2 sm:pt-0 sm:px-4 first:pt-0 first:sm:pl-0 last:sm:pr-0">
      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={`font-naruto text-3xl tabular-nums leading-none mt-1 ${accent}`}>{value}</p>
    </div>
  )
}
