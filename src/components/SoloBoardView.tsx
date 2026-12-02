import { AnimatePresence, motion } from 'framer-motion'
import { Clock, Flame, Trophy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DIFFICULTY_CONFIGS } from '../data/gameConfig'
import { useGameTimer } from '../hooks/useGameTimer'
import { useMemoryBoard } from '../hooks/useMemoryBoard'
import type { BestRecord, Difficulty, GameStats, PlayerRecords } from '../types/game'
import {
  calculateAccuracy,
  calculateCompletionBonus,
  calculateSoloMatchPoints,
  formatTime,
} from '../utils/scoring'
import {
  playFlipSound,
  playMatchSound,
  playMismatchSound,
  playShuffleSound,
  playVictorySound,
} from '../utils/sound'
import { recordSoloWin } from '../utils/storage'
import { CardGrid } from './CardGrid'
import { GameHeader } from './GameHeader'
import { PauseModal } from './PauseModal'
import { VictoryModal } from './VictoryModal'

interface SoloBoardViewProps {
  difficulty: Difficulty
  bestRecord: BestRecord
  isDark: boolean
  isMuted: boolean
  onSelectDifficulty: (difficulty: Difficulty) => void
  onRecordsUpdate: (records: PlayerRecords) => void
  onBackToMenu: () => void
  onToggleTheme: () => void
  onToggleMute: () => void
}

export function SoloBoardView({
  difficulty,
  bestRecord,
  isDark,
  isMuted,
  onSelectDifficulty,
  onRecordsUpdate,
  onBackToMenu,
  onToggleTheme,
  onToggleMute,
}: SoloBoardViewProps) {
  const config = DIFFICULTY_CONFIGS[difficulty]
  const [score, setScore] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [bannerText, setBannerText] = useState<string | null>(null)
  const [showVictory, setShowVictory] = useState(false)
  const [newRecordBadge, setNewRecordBadge] = useState<string | null>(null)

  const scoreRef = useRef(0)
  const elapsedRef = useRef(0)
  const mutedRef = useRef(isMuted)

  useEffect(() => {
    mutedRef.current = isMuted
  }, [isMuted])

  const triggerBanner = (text: string) => {
    setBannerText(text)
    window.setTimeout(() => {
      setBannerText((current) => (current === text ? null : current))
    }, 950)
  }

  const board = useMemoryBoard({
    pairs: config.pairs,
    disabled: isPaused || showVictory,
    onFlip: () => {
      playFlipSound(mutedRef.current)
    },
    onMatch: ({ streak }) => {
      playMatchSound(mutedRef.current, streak)
      const gained = calculateSoloMatchPoints(streak, difficulty)
      const nextScore = scoreRef.current + gained
      scoreRef.current = nextScore
      setScore(nextScore)

      if (streak >= 3) {
        triggerBanner(`SUPER COMBO x${streak}! +${gained}`)
      } else if (streak === 2) {
        triggerBanner(`COMBO x2! +${gained}`)
      } else {
        triggerBanner(`MATCH! +${gained}`)
      }
    },
    onMismatch: () => {
      playMismatchSound(mutedRef.current)
    },
    onBoardComplete: ({ moves, totalPairs }) => {
      playVictorySound(mutedRef.current)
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

  const timer = useGameTimer(board.hasStarted && !isPaused && !showVictory)

  useEffect(() => {
    elapsedRef.current = timer.elapsedSeconds
  }, [timer.elapsedSeconds])

  // Escape key pauses / resumes game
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
    scoreRef.current = 0
    elapsedRef.current = 0
    setScore(0)
    timer.resetTimer()
    board.resetBoard(nextPairs)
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
      <GameHeader
        title="MEMORYMATCH · SOLO"
        subtitle={`${config.jpLabel} ${config.label} · ${config.description}`}
        stats={stats}
        isDark={isDark}
        isMuted={isMuted}
        isPaused={isPaused}
        onBackToMenu={onBackToMenu}
        onToggleTheme={onToggleTheme}
        onToggleMute={onToggleMute}
        onTogglePause={() => setIsPaused((prev) => !prev)}
        onRestart={handleRestart}
        onShuffle={handleShuffle}
        pauseDisabled={showVictory}
      />

      {/* Difficulty Switcher + Personal Best + Live Combo Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/90 dark:bg-[#171233] border-2 border-slate-900/20 dark:border-fuchsia-400/30 shadow-sm">
          {Object.values(DIFFICULTY_CONFIGS).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleDifficultyChange(item.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                difficulty === item.id
                  ? 'bg-pink-500 text-white border border-slate-900 shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-slate-800'
              }`}
            >
              {item.jpLabel} {item.label} ({item.rows}×{item.cols})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-[#171233] border-2 border-slate-900/15 dark:border-fuchsia-400/25 px-3 py-1 text-xs font-black text-slate-700 dark:text-slate-200">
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
                className="inline-flex items-center gap-1 -skew-x-6 rounded-xl bg-amber-300 border-2 border-slate-900 px-3 py-1 text-xs font-black text-slate-900 shadow-[2px_2px_0px_#0f172a]"
              >
                <Flame className="h-3.5 w-3.5 text-rose-600" />
                {bannerText}
              </motion.span>
            ) : (
              board.streak >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-pink-100 dark:bg-pink-500/20 px-3 py-1 text-xs font-black text-pink-600 dark:text-pink-300">
                  <Flame className="h-3.5 w-3.5" />
                  Streak x{board.streak}
                </span>
              )
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Playable Anime Board (blurs while paused to prevent peeking) */}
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
            disabled={isPaused || board.isChecking || showVictory}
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
        jpTag="完全勝利 · STAGE CLEAR!"
        title="You Matched Them All!"
        subtitle={`Cleared ${config.label} (${config.rows}×${config.cols}) stage!`}
        newRecordBadge={newRecordBadge}
        stats={[
          { label: 'Final Score', value: String(score) },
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
