import { Clock, RefreshCw, RotateCcw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getAvatarMeta } from '../../../components/ShinobiAvatar'
import { usePlatform } from '../../../context/PlatformContext'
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
import { PassageDisplay } from './PassageDisplay'
import { RaceTrack } from './RaceTrack'
import { TypoBurstOverlay, type TypoBurstState } from './TypoBurstOverlay'
import { TypoResults } from './TypoResults'

interface SinglePlayerArenaProps {
  focusRequestId?: number
}

export function SinglePlayerArena({ focusRequestId = 0 }: SinglePlayerArenaProps) {
  const {
    avatar,
    isMuted,
    typoRecords: records,
    setTypoRecords,
    resetTypoRecords: handleResetPlatformTypoRecords,
    triggerJiraiyaYoow,
  } = usePlatform()
  const fighter = getAvatarMeta(avatar)

  const [difficulty, setDifficulty] = useState<TypoDifficulty>('easy')
  const [category, setCategory] = useState<TypoCategory>('shinobi')
  const [passage, setPassage] = useState<TypoPassage>(() =>
    pickRandomPassage('shinobi', 'easy'),
  )
  const [lastResult, setLastResult] = useState<{
    run: TypoRunResult
    isNewBest: boolean
  } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [burst, setBurst] = useState<TypoBurstState | null>(null)
  const burstTimerRef = useRef<number | null>(null)
  const lastMilestoneRef = useRef<number>(0)

  const inputRef = useRef<HTMLInputElement | null>(null)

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

  const handleComplete = useCallback(
    (payload: TypingCompletionPayload) => {
      const saved = recordTypoRun(passage.difficulty, {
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
          difficulty: passage.difficulty,
          category: passage.category,
          passageTitle: passage.title,
        },
        isNewBest: saved.isNewOverallBest,
      })

      if (saved.isNewOverallBest) {
        triggerJiraiyaYoow(`NEW RECORD · ${payload.wpm} WPM!!`, true)
      }
    },
    [passage.category, passage.difficulty, passage.title, setTypoRecords, triggerJiraiyaYoow],
  )

  const engine = useTypingEngine({
    targetText: passage.text,
    disabled: lastResult !== null,
    isMuted,
    onComplete: handleComplete,
  })

  // Eye-catchy milestone impact bursts on clean keystroke streaks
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

  // Focus ONLY when explicitly triggered (clicking hero CTA / switching passage / clicking scroll),
  // NEVER on initial page mount — so /shinobi-typo opens cleanly at the top scroll hero!
  useEffect(() => {
    if (focusRequestId > 0 && !lastResult) {
      window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true })
      }, 380)
    }
  }, [focusRequestId, lastResult])

  // Keyboard accessibility: Esc restarts the current passage quickly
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

  const loadNewPassage = (nextCat: TypoCategory, nextDiff: TypoDifficulty) => {
    setLastResult(null)
    setPassage((prev) => pickRandomPassage(nextCat, nextDiff, prev.id))
    focusInput()
  }

  const handleSelectDifficulty = (nextDiff: TypoDifficulty) => {
    setDifficulty(nextDiff)
    loadNewPassage(category, nextDiff)
  }

  const handleSelectCategory = (nextCat: TypoCategory) => {
    setCategory(nextCat)
    loadNewPassage(nextCat, difficulty)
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

  const activeDiffMeta =
    TYPO_DIFFICULTIES.find((d) => d.id === difficulty) ?? TYPO_DIFFICULTIES[0]
  const activeCatMeta =
    TYPO_CATEGORIES.find((c) => c.id === passage.category) ?? TYPO_CATEGORIES[0]
  const diffBest = records.perDifficulty[difficulty]

  return (
    <div className="space-y-6">
      <TypoBurstOverlay burst={burst} />
      {/* Top Control Strip: Difficulty + Category + Live Timer + Actions */}
      <section className="border-b-2 border-slate-900/15 dark:border-white/12 pb-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Difficulty Selector */}
          <div className="space-y-1.5">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              DIFFICULTY RANK
            </span>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Difficulty">
              {TYPO_DIFFICULTIES.map((diff) => {
                const active = difficulty === diff.id
                return (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => handleSelectDifficulty(diff.id)}
                    className={`px-3 py-1.5 border-2 font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      active
                        ? 'border-slate-950 dark:border-amber-400 bg-orange-500 text-slate-950 shadow-[2px_2px_0px_#0f172a]'
                        : 'border-slate-900/20 dark:border-white/15 bg-white/70 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 hover:border-slate-900 dark:hover:border-white/40'
                    }`}
                  >
                    {diff.jp} · {diff.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Timer & Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="border-2 border-slate-950 dark:border-white/20 bg-white/90 dark:bg-[#140d1c] px-3.5 py-1.5 flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-500" />
              <span className="font-mono text-base font-black tabular-nums text-slate-950 dark:text-white">
                {formatRaceTime(engine.elapsedMs)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleRestartSame}
              title="Restart current passage"
              className="inline-flex items-center gap-1.5 border-2 border-slate-900/25 dark:border-white/15 bg-white/80 dark:bg-white/5 hover:border-slate-900 dark:hover:border-amber-400 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={() => loadNewPassage(category, difficulty)}
              title="Load a new passage"
              className="inline-flex items-center gap-1.5 border-2 border-slate-950 dark:border-amber-400/60 bg-amber-300 dark:bg-amber-400/15 hover:bg-orange-500 hover:text-white px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-950 dark:text-amber-300 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>New Scroll</span>
            </button>
          </div>
        </div>

        {/* Category Selector */}
        <div className="space-y-1.5">
          <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            SCROLL CATEGORY
          </span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Category">
            {TYPO_CATEGORIES.map((cat) => {
              const active = category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`px-2.5 py-1 border font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    active
                      ? 'border-red-600 dark:border-amber-400 bg-red-600 text-white dark:bg-red-600'
                      : 'border-slate-900/15 dark:border-white/12 bg-white/60 dark:bg-white/[0.02] text-slate-600 dark:text-slate-300 hover:border-slate-900 dark:hover:border-white/35'
                  }`}
                >
                  {cat.jp} · {cat.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Live Shinobi Sprint Track */}
      <RaceTrack racers={[selfRacer]} title="SOLO TRAINING TRACK" />

      {lastResult ? (
        <TypoResults
          result={lastResult.run}
          personalBestWpm={records.bestWpm}
          isNewBest={lastResult.isNewBest}
          avatar={avatar}
          playerName={fighter.label}
          onNextPassage={() => loadNewPassage(category, difficulty)}
          onRetrySame={handleRestartSame}
        />
      ) : (
        <>
          {/* Middle Section: Green / Red / Grey Typing Passage */}
          <PassageDisplay
            targetText={passage.text}
            typed={engine.typed}
            title={passage.title}
            categoryLabel={activeCatMeta.label}
            difficultyLabel={`${activeDiffMeta.jp} ${activeDiffMeta.rank}`}
            hasError={engine.evaluation.hasError}
            isFinished={engine.isFinished}
            streak={engine.streak}
            onFocusRequest={focusInput}
          />

          {/* Bottom Section: Typing Input + Live Telemetry Strip */}
          <section className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="shinobi-typo-solo-input"
                className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400"
              >
                <span>
                  {engine.isStarted
                    ? 'TYPING LIVE — FINISH EVERY CHARACTER ACCURATELY'
                    : 'START TYPING BELOW — CLOCK STARTS ON YOUR FIRST KEYSTROKE'}
                </span>
                <span className="text-orange-600 dark:text-amber-300">PASTE DISABLED</span>
              </label>

              <input
                ref={inputRef}
                id="shinobi-typo-solo-input"
                type="text"
                value={engine.typed}
                onChange={(e) => engine.handleInputChange(e.target.value)}
                onPaste={(e) => e.preventDefault()}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="Type the shinobi scroll above..."
                className={`w-full border-2 px-4 py-4 font-mono text-base sm:text-lg font-bold outline-none transition-colors ${
                  engine.evaluation.hasError
                    ? 'border-red-600 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-200'
                    : 'border-slate-950 dark:border-amber-400/60 bg-white dark:bg-[#140d1c] text-slate-950 dark:text-white focus:border-orange-500 dark:focus:border-amber-400'
                }`}
              />
            </div>

            {/* Live Metrics Hairline Telemetry Bar */}
            <div className="border-y-2 border-slate-900/15 dark:border-white/12 py-4 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-y-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-900/15 dark:divide-white/12">
                <LiveMetric
                  label="LIVE WPM"
                  value={String(engine.wpm)}
                  accent="text-orange-600 dark:text-amber-300"
                />
                <LiveMetric
                  label="ACCURACY"
                  value={`${engine.accuracy}%`}
                  accent="text-emerald-600 dark:text-emerald-400"
                />
                <LiveMetric
                  label="PROGRESS"
                  value={`${engine.evaluation.progressPercent}%`}
                  accent="text-slate-950 dark:text-white"
                />
                <LiveMetric
                  label="ERRORS / CHARS"
                  value={`${engine.totalErrors} / ${engine.evaluation.correctPrefixLength}`}
                  accent={
                    engine.totalErrors > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-slate-900 dark:text-slate-200'
                  }
                />
                <LiveMetric
                  label={`BEST (${activeDiffMeta.label.toUpperCase()})`}
                  value={diffBest.bestWpm > 0 ? `${diffBest.bestWpm} WPM` : '—'}
                  accent="text-amber-600 dark:text-amber-400"
                />
              </div>

              {/* Overall Personal Best + Safe Reset */}
              <div className="pt-2 border-t border-slate-900/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                <span className="text-slate-500 dark:text-slate-400">
                  ALL-TIME BEST:{' '}
                  <strong className="text-orange-600 dark:text-amber-300">
                    {records.bestWpm} WPM
                  </strong>{' '}
                  · RACES: {records.racesCompleted}
                </span>

                {confirmReset ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleResetPlatformTypoRecords()
                        setConfirmReset(false)
                      }}
                      className="bg-red-600 text-white px-2 py-0.5 cursor-pointer hover:bg-red-500"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="border border-slate-900/20 dark:border-white/20 px-2 py-0.5 text-slate-600 dark:text-slate-300 cursor-pointer"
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
                    <span>Reset Typo Records</span>
                  </button>
                )}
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
    <div className="pt-2.5 sm:pt-0 sm:px-4 first:pt-0 first:sm:pl-0 last:sm:pr-0">
      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={`font-naruto text-3xl tabular-nums leading-none mt-1 ${accent}`}>{value}</p>
    </div>
  )
}
