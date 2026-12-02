import { AnimatePresence, motion } from 'framer-motion'
import { Clock, Flame, Trophy } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { DIFFICULTY_CONFIGS } from '../data/gameConfig'
import { useGameTimer } from '../hooks/useGameTimer'
import { useMemorizeCountdown } from '../hooks/useMemorizeCountdown'
import { useMemoryBoard } from '../hooks/useMemoryBoard'
import type { BestRecord, Difficulty, GameStats, PlayerRecords } from '../types/game'
import {
  calculateAccuracy,
  calculateCompletionBonus,
  calculateSoloMatchPoints,
  formatTime,
} from '../utils/scoring'
import {
  playCountdownTickSound,
  playDuelGoSound,
  playFlipSound,
  playMatchSound,
  playMismatchSound,
  playShuffleSound,
  playVictorySound,
} from '../utils/sound'
import { recordSoloWin } from '../utils/storage'
import { CardGrid } from './CardGrid'
import { GameHeader } from './GameHeader'
import {
  MatchBurstOverlay,
  pickMatchBurstWord,
  type MatchBurstEvent,
} from './MatchBurstOverlay'
import { MemorizeBanner } from './MemorizeBanner'
import { PauseModal } from './PauseModal'
import { VictoryModal } from './VictoryModal'

interface SoloBoardViewProps {
  difficulty: Difficulty
  bestRecord: BestRecord
  isDark: boolean
  isMuted: boolean
  isBgmOn: boolean
  onSelectDifficulty: (difficulty: Difficulty) => void
  onRecordsUpdate: (records: PlayerRecords) => void
  onBackToMenu: () => void
  onToggleTheme: () => void
  onToggleMute: () => void
  onToggleBgm: () => void
  onJiraiyaYoow: (subtitle?: string, silent?: boolean) => void
}

export function SoloBoardView({
  difficulty,
  bestRecord,
  isDark,
  isMuted,
  isBgmOn,
  onSelectDifficulty,
  onRecordsUpdate,
  onBackToMenu,
  onToggleTheme,
  onToggleMute,
  onToggleBgm,
  onJiraiyaYoow,
}: SoloBoardViewProps) {
  const config = DIFFICULTY_CONFIGS[difficulty]
  const [score, setScore] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [bannerText, setBannerText] = useState<string | null>(null)
  const [burst, setBurst] = useState<MatchBurstEvent | null>(null)
  const [showVictory, setShowVictory] = useState(false)
  const [newRecordBadge, setNewRecordBadge] = useState<string | null>(null)

  const scoreRef = useRef(0)
  const elapsedRef = useRef(0)
  const mutedRef = useRef(isMuted)
  const burstSeqRef = useRef(0)
  const burstTimerRef = useRef<number | null>(null)

  useEffect(() => {
    mutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current)
      }
    }
  }, [])

  const triggerBanner = useCallback((text: string) => {
    setBannerText(text)
    window.setTimeout(() => {
      setBannerText((current) => (current === text ? null : current))
    }, 950)
  }, [])

  const triggerMatchBurst = useCallback((streak: number, gained: number, customWord?: string) => {
    burstSeqRef.current += 1
    const picked = pickMatchBurstWord(streak, burstSeqRef.current)
    setBurst({
      id: burstSeqRef.current,
      word: customWord ?? picked.word,
      subtext: streak >= 2 ? `COMBO x${streak} · +${gained} PTS` : `+${gained} PTS`,
      accent: customWord ? 'red' : picked.accent,
    })

    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current)
    }
    burstTimerRef.current = window.setTimeout(() => {
      setBurst(null)
      burstTimerRef.current = null
    }, 780)
  }, [])

  const peek = useMemorizeCountdown({
    durationSeconds: 10,
    paused: isPaused || showVictory,
    onTick: (sec) => {
      if (sec <= 3) {
        playCountdownTickSound(mutedRef.current)
      }
    },
    onFinish: () => {
      playDuelGoSound(mutedRef.current)
      triggerBanner('GO! MATCH THEM ALL!')
    },
  })

  // Start 10-second Sharingan preview on first enter
  useEffect(() => {
    peek.startPeek(10)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const board = useMemoryBoard({
    pairs: config.pairs,
    disabled: peek.isPeeking || isPaused || showVictory,
    onFlip: () => {
      playFlipSound(mutedRef.current)
    },
    onMatch: ({ pairId, streak, matchedPairs, totalPairs }) => {
      const isToadSageMatch = pairId === 'neko' || pairId === 'dragon'
      const gained = calculateSoloMatchPoints(streak, difficulty)
      const nextScore = scoreRef.current + gained
      scoreRef.current = nextScore
      setScore(nextScore)

      if (matchedPairs < totalPairs) {
        if (isToadSageMatch) {
          onJiraiyaYoow(pairId === 'neko' ? 'TOAD SAGE PAIR MATCHED!' : 'SUMMONING GAMABUNTA!')
          triggerMatchBurst(streak, gained, 'SAGE BOOM!!')
          triggerBanner(`SAGE JUTSU! +${gained}`)
        } else if (streak >= 3) {
          onJiraiyaYoow(`SAGE COMBO x${streak}!`)
          triggerMatchBurst(streak, gained)
          triggerBanner(`SAGE COMBO x${streak}! +${gained}`)
        } else {
          playMatchSound(mutedRef.current, streak)
          triggerMatchBurst(streak, gained)
          triggerBanner(streak === 2 ? `COMBO x2! +${gained}` : `BOOM! +${gained}`)
        }
      } else {
        triggerMatchBurst(Math.max(streak, 3), gained, 'KO!! FINISH!!')
      }
    },
    onMismatch: () => {
      playMismatchSound(mutedRef.current)
    },
    onBoardComplete: ({ moves, totalPairs }) => {
      playVictorySound(mutedRef.current)
      onJiraiyaYoow('MISSION COMPLETE! HOKAGE STYLE!', true)
      const finalAccuracy = calculateAccuracy(totalPairs, moves)
      const bonus = calculateCompletionBonus(elapsedRef.current, totalPairs, finalAccuracy)
      const finalScore = scoreRef.current + bonus
      scoreRef.current = finalScore
      setScore(finalScore)

      const saved = recordSoloWin(difficulty, {
        score: finalScore,
        elapsedSeconds: elapsedRef.current,
        accuracy: finalAccuracy,
      })
      onRecordsUpdate(saved.records)

      if (saved.isNewBestScore && saved.isNewBestTime) {
        setNewRecordBadge('NEW SCORE & TIME!')
      } else if (saved.isNewBestScore) {
        setNewRecordBadge('NEW HIGH SCORE!')
      } else if (saved.isNewBestTime) {
        setNewRecordBadge('NEW BEST TIME!')
      } else {
        setNewRecordBadge(null)
      }

      setShowVictory(true)
    },
  })

  const timer = useGameTimer(!peek.isPeeking && board.hasStarted && !isPaused && !showVictory)

  useEffect(() => {
    elapsedRef.current = timer.elapsedSeconds
  }, [timer.elapsedSeconds])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !showVictory) {
        setIsPaused((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showVictory])

  const resetAll = (nextPairs: number) => {
    setIsPaused(false)
    setShowVictory(false)
    setNewRecordBadge(null)
    setBurst(null)
    scoreRef.current = 0
    elapsedRef.current = 0
    setScore(0)
    timer.resetTimer()
    board.resetBoard(nextPairs)
    peek.startPeek(10)
  }

  const handleDifficultyChange = (nextDiff: Difficulty) => {
    const nextConfig = DIFFICULTY_CONFIGS[nextDiff]
    onSelectDifficulty(nextDiff)
    resetAll(nextConfig.pairs)
  }

  const handleRestart = () => {
    playShuffleSound(mutedRef.current)
    resetAll(config.pairs)
  }

  const handleShuffle = () => {
    playShuffleSound(mutedRef.current)
    board.shuffleRemaining()
  }

  const accuracy = calculateAccuracy(board.matchedPairs, board.moves)

  const stats: GameStats = {
    score,
    moves: board.moves,
    elapsedSeconds: timer.elapsedSeconds,
    matchedPairs: board.matchedPairs,
    totalPairs: board.totalPairs,
    accuracy,
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 space-y-5">
      <MatchBurstOverlay burst={burst} />

      <GameHeader
        title="SHINOBIMATCH · SOLO"
        subtitle={`${config.jpLabel} ${config.label} · ${config.description}`}
        stats={stats}
        isDark={isDark}
        isMuted={isMuted}
        isBgmOn={isBgmOn}
        isPaused={isPaused}
        onBackToMenu={onBackToMenu}
        onToggleTheme={onToggleTheme}
        onToggleMute={onToggleMute}
        onToggleBgm={onToggleBgm}
        onTogglePause={() => setIsPaused((prev) => !prev)}
        onRestart={handleRestart}
        onShuffle={peek.isPeeking ? undefined : handleShuffle}
        onJiraiyaYoow={() => onJiraiyaYoow('TOAD SAGE OF MOUNT MYOBOKU!')}
        pauseDisabled={showVictory}
      />

      <MemorizeBanner
        secondsLeft={peek.secondsLeft}
        totalSeconds={10}
        label="Sharingan Peek — Memorize All Pictures!"
        allowSkip
        onSkip={peek.skipPeek}
      />

      {/* Rank Switcher + Personal Best + Live Combo Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/90 dark:bg-[#191122] border-2 border-slate-900/20 dark:border-red-500/35 shadow-sm">
          {Object.values(DIFFICULTY_CONFIGS).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleDifficultyChange(item.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                difficulty === item.id
                  ? 'bg-orange-500 text-white border border-slate-900 shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-800'
              }`}
            >
              {item.jpLabel} {item.label} ({item.rows}×{item.cols})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-[#191122] border-2 border-slate-900/15 dark:border-red-500/30 px-3 py-1 text-xs font-black text-slate-700 dark:text-slate-200">
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            Best: {bestRecord.bestScore}
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <Clock className="h-3.5 w-3.5 text-sky-500" />
            {formatTime(bestRecord.bestTimeSeconds)}
          </span>

          <AnimatePresence mode="wait">
            {bannerText ? (
              <motion.span
                key={bannerText}
                initial={{ opacity: 0, scale: 0.75, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85, y: -4 }}
                className="font-naruto inline-flex items-center gap-1 -skew-x-6 rounded-xl bg-amber-300 border-2 border-slate-900 px-3 py-1 text-sm text-slate-900 shadow-[2px_2px_0px_#0f172a]"
              >
                <Flame className="h-3.5 w-3.5 text-red-600" />
                {bannerText}
              </motion.span>
            ) : (
              board.streak >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-orange-100 dark:bg-orange-500/20 px-3 py-1 text-xs font-black text-orange-700 dark:text-orange-300">
                  <Flame className="h-3.5 w-3.5" />
                  Sage Streak x{board.streak}
                </span>
              )
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Playable Shinobi Board */}
      <section className="anime-panel p-4 sm:p-6">
        <div
          className={`${config.cols === 4 ? 'max-w-lg' : 'max-w-2xl'} mx-auto transition-all duration-200 ${
            isPaused ? 'blur-md opacity-40 pointer-events-none select-none' : ''
          }`}
        >
          <CardGrid
            cards={board.cards}
            cols={config.cols}
            onSelectCard={board.selectCard}
            disabled={peek.isPeeking || isPaused || board.isChecking || showVictory}
            forceReveal={peek.isPeeking}
          />
        </div>
      </section>

      <PauseModal
        open={isPaused && !showVictory}
        onResume={() => setIsPaused(false)}
        onRestart={handleRestart}
        onBackToMenu={onBackToMenu}
      />

      <VictoryModal
        open={showVictory}
        jpTag="任務完了 · MISSION COMPLETE!"
        title="Dattebayo! Stage Clear!"
        subtitle={`Cleared ${config.label} (${config.rows}×${config.cols}) mission!`}
        newRecordBadge={newRecordBadge}
        stats={[
          { label: 'Chakra Score', value: String(score) },
          { label: 'Time', value: formatTime(timer.elapsedSeconds) },
          { label: 'Moves', value: String(board.moves) },
          { label: 'Accuracy', value: `${accuracy}%` },
        ]}
        primaryLabel="Play Again"
        onPrimaryAction={handleRestart}
        onBackToMenu={onBackToMenu}
      />
    </div>
  )
}
