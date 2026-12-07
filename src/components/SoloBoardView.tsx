import { AnimatePresence, motion } from 'framer-motion'
import { Calendar, Clock, Eye, Flame, Snowflake, Trophy, Zap } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { DIFFICULTY_CONFIGS } from '../data/gameConfig'
import { useGameTimer } from '../hooks/useGameTimer'
import { useMemorizeCountdown } from '../hooks/useMemorizeCountdown'
import { useMemoryBoard } from '../hooks/useMemoryBoard'
import type {
  BestRecord,
  Difficulty,
  GameStats,
  PlayerRecords,
  ShinobiAvatarId,
} from '../types/game'
import { getTodayDateKey } from '../utils/deck'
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
import type { MatchLeaderboardCategory } from '../utils/matchLeaderboard'
import { recordBestCombo, recordDailyWin, recordSoloWin } from '../utils/storage'
import { CardGrid } from './CardGrid'
import { GameHeader } from './GameHeader'
import {
  MatchBurstOverlay,
  pickMatchBurstWord,
  type MatchBurstEvent,
} from './MatchBurstOverlay'
import { MemorizeBanner } from './MemorizeBanner'
import { PauseModal } from './PauseModal'
import { getAvatarMeta } from './ShinobiAvatar'
import { VictoryModal } from './VictoryModal'

interface SoloBoardViewProps {
  difficulty: Difficulty
  isDaily?: boolean
  avatar: ShinobiAvatarId
  bestRecord: BestRecord
  isDark: boolean
  isMuted: boolean
  isBgmOn: boolean
  onSelectDifficulty: (difficulty: Difficulty) => void
  onRecordsUpdate: (records: PlayerRecords) => void
  onBackToMenu: () => void
  onOpenLeaderboard: (category: MatchLeaderboardCategory) => void
  onToggleTheme: () => void
  onToggleMute: () => void
  onToggleBgm: () => void
  onJiraiyaYoow: (subtitle?: string, silent?: boolean) => void
}

export function SoloBoardView({
  difficulty,
  isDaily = false,
  avatar,
  bestRecord,
  isDark,
  isMuted,
  isBgmOn,
  onSelectDifficulty,
  onRecordsUpdate,
  onBackToMenu,
  onOpenLeaderboard,
  onToggleTheme,
  onToggleMute,
  onToggleBgm,
  onJiraiyaYoow,
}: SoloBoardViewProps) {
  const effectiveDifficulty: Difficulty = isDaily ? 'medium' : difficulty
  const config = DIFFICULTY_CONFIGS[effectiveDifficulty]
  const todayKey = getTodayDateKey()
  const seedKey = isDaily ? todayKey : undefined

  const [score, setScore] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [bannerText, setBannerText] = useState<string | null>(null)
  const [burst, setBurst] = useState<MatchBurstEvent | null>(null)
  const [showVictory, setShowVictory] = useState(false)
  const [newRecordBadge, setNewRecordBadge] = useState<string | null>(null)
  const [scrollUses, setScrollUses] = useState({ byakugan: 1, freeze: 1, clone: 1 })
  const [freezeLeft, setFreezeLeft] = useState(0)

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

  useEffect(() => {
    peek.startPeek(10)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDaily])

  const board = useMemoryBoard({
    pairs: config.pairs,
    seedKey,
    disabled: peek.isPeeking || isPaused || showVictory,
    onFlip: () => {
      playFlipSound(mutedRef.current)
    },
    onMatch: ({ pairId, streak, matchedPairs, totalPairs }) => {
      const isToadSageMatch = pairId === 'neko' || pairId === 'dragon'
      const gained = calculateSoloMatchPoints(streak, effectiveDifficulty)
      const nextScore = scoreRef.current + gained
      scoreRef.current = nextScore
      setScore(nextScore)

      const updatedCombo = recordBestCombo(streak)
      if (updatedCombo) {
        onRecordsUpdate(updatedCombo)
      }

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
      onJiraiyaYoow(
        isDaily ? 'DAILY SHINOBI MISSION CLEARED!' : 'MISSION COMPLETE! HOKAGE STYLE!',
        true,
      )
      const finalAccuracy = calculateAccuracy(totalPairs, moves)
      const bonus = calculateCompletionBonus(elapsedRef.current, totalPairs, finalAccuracy)
      const finalScore = scoreRef.current + bonus
      scoreRef.current = finalScore
      setScore(finalScore)

      if (isDaily) {
        const saved = recordDailyWin(todayKey, {
          score: finalScore,
          elapsedSeconds: elapsedRef.current,
          accuracy: finalAccuracy,
        })
        onRecordsUpdate(saved.records)
        setNewRecordBadge(saved.isFirstClearToday ? 'DAILY STAMP EARNED!' : 'DAILY COMPLETED!')
      } else {
        const saved = recordSoloWin(effectiveDifficulty, {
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
      }

      setShowVictory(true)
    },
  })

  const timer = useGameTimer(
    !peek.isPeeking && board.hasStarted && !isPaused && !showVictory && freezeLeft <= 0,
  )

  useEffect(() => {
    if (freezeLeft <= 0 || isPaused || showVictory) return
    const id = window.setInterval(() => {
      setFreezeLeft((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [freezeLeft, isPaused, showVictory])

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

  const resetAll = (nextPairs: number, nextSeedKey?: string) => {
    setIsPaused(false)
    setShowVictory(false)
    setNewRecordBadge(null)
    setBurst(null)
    setScrollUses({ byakugan: 1, freeze: 1, clone: 1 })
    setFreezeLeft(0)
    scoreRef.current = 0
    elapsedRef.current = 0
    setScore(0)
    timer.resetTimer()
    board.resetBoard(nextPairs, nextSeedKey)
    peek.startPeek(10)
  }

  const handleDifficultyChange = (nextDiff: Difficulty) => {
    const nextConfig = DIFFICULTY_CONFIGS[nextDiff]
    onSelectDifficulty(nextDiff)
    resetAll(nextConfig.pairs, undefined)
  }

  const handleRestart = () => {
    playShuffleSound(mutedRef.current)
    resetAll(config.pairs, seedKey)
  }

  const handleShuffle = () => {
    playShuffleSound(mutedRef.current)
    board.shuffleRemaining()
  }

  const canUseScrolls = !isDaily && !peek.isPeeking && !isPaused && !showVictory && !board.isComplete

  const useByakuganScroll = useCallback(() => {
    if (!canUseScrolls || scrollUses.byakugan <= 0) return
    setScrollUses((prev) => ({ ...prev, byakugan: 0 }))
    playFlipSound(mutedRef.current)
    board.peekRandomCards(2, 2400)
    triggerBanner('BYAKUGAN! 2 CARDS REVEALED!')
  }, [board, canUseScrolls, scrollUses.byakugan, triggerBanner])

  const useTimeSealScroll = useCallback(() => {
    if (!canUseScrolls || scrollUses.freeze <= 0) return
    setScrollUses((prev) => ({ ...prev, freeze: 0 }))
    setFreezeLeft(5)
    playCountdownTickSound(mutedRef.current)
    triggerBanner('ICE SEAL! TIMER FROZEN 5S!')
  }, [canUseScrolls, scrollUses.freeze, triggerBanner])

  const useCloneScroll = useCallback(() => {
    if (!canUseScrolls || scrollUses.clone <= 0 || board.isChecking) return
    const ok = board.autoMatchRandomPair()
    if (ok) {
      setScrollUses((prev) => ({ ...prev, clone: 0 }))
    }
  }, [board, canUseScrolls, scrollUses.clone])

  useEffect(() => {
    if (!canUseScrolls) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === '1') useByakuganScroll()
      else if (e.key === '2') useTimeSealScroll()
      else if (e.key === '3') useCloneScroll()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canUseScrolls, useByakuganScroll, useTimeSealScroll, useCloneScroll])

  const accuracy = calculateAccuracy(board.matchedPairs, board.moves)

  const stats: GameStats = {
    score,
    moves: board.moves,
    elapsedSeconds: timer.elapsedSeconds,
    matchedPairs: board.matchedPairs,
    totalPairs: board.totalPairs,
    accuracy,
  }

  const avatarName = getAvatarMeta(avatar).label
  const shareText = isDaily
    ? `🍥 ShinobiMatch Daily (${todayKey})\n🥷 ${avatarName} · ⏱️ ${formatTime(timer.elapsedSeconds)} · 🎯 ${accuracy}% Acc · 🔥 ${score} Chakra\nBeat my score: https://shinobibrain.vercel.app/shinobimatch`
    : `🍥 ShinobiMatch ${config.label}\n🥷 ${avatarName} · ⏱️ ${formatTime(timer.elapsedSeconds)} · 🎯 ${accuracy}% Acc · 🔥 ${score} Chakra\nPlay now: https://shinobibrain.vercel.app/shinobimatch`

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 space-y-5">
      <MatchBurstOverlay burst={burst} />

      <GameHeader
        title={isDaily ? 'SHINOBIMATCH · DAILY' : 'SHINOBIMATCH · SOLO'}
        subtitle={
          isDaily
            ? `日替わり任務 ${todayKey} · Shared 4×6 Seed`
            : `${config.jpLabel} ${config.label} · ${config.description}`
        }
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
        onShuffle={isDaily || peek.isPeeking ? undefined : handleShuffle}
        onJiraiyaYoow={() => onJiraiyaYoow('TOAD SAGE OF MOUNT MYOBOKU!')}
        pauseDisabled={showVictory}
      />

      <MemorizeBanner
        secondsLeft={peek.secondsLeft}
        totalSeconds={10}
        label={
          isDaily
            ? `Daily Seed (${todayKey}) — Memorize All Cards!`
            : 'Sharingan Peek — Memorize All Pictures!'
        }
        allowSkip
        onSkip={peek.skipPeek}
      />

      {/* Rank Switcher (Solo) or Daily Seed Tag + Personal Best */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isDaily ? (
          <div className="inline-flex items-center gap-2 rounded-2xl bg-amber-300 border-2 border-slate-900 px-3.5 py-1.5 text-xs font-black text-slate-950 shadow-[2px_2px_0px_#0f172a]">
            <Calendar className="h-4 w-4" />
            <span>Global Daily Seed · {todayKey} (Same Board Worldwide)</span>
          </div>
        ) : (
          <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-white/90 dark:bg-[#191122] border-2 border-slate-900/20 dark:border-red-500/35 shadow-sm">
            {Object.values(DIFFICULTY_CONFIGS).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleDifficultyChange(item.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                  effectiveDifficulty === item.id
                    ? 'bg-orange-500 text-white border border-slate-900 shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-800'
                }`}
              >
                {item.jpLabel} {item.label} ({item.rows}×{item.cols})
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          {!isDaily && (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-[#191122] border-2 border-slate-900/15 dark:border-red-500/30 px-3 py-1 text-xs font-black text-slate-700 dark:text-slate-200">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              Best: {bestRecord.bestScore}
              <span className="text-slate-300 dark:text-slate-600">|</span>
              <Clock className="h-3.5 w-3.5 text-sky-500" />
              {formatTime(bestRecord.bestTimeSeconds)}
            </span>
          )}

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

      {/* Tactical Ninja Tool Scrolls (Solo Mode) */}
      {!isDaily && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/88 dark:bg-[#191122]/90 border-2 border-slate-900/15 dark:border-amber-400/25 px-3.5 py-2">
          <span className="font-mono text-[10px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-amber-300/80">
            NINJA SCROLLS
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canUseScrolls || scrollUses.byakugan <= 0}
              onClick={useByakuganScroll}
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-cyan-300 dark:bg-cyan-500/20 px-3 py-1.5 text-xs font-black text-slate-950 dark:text-cyan-200 disabled:opacity-40"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>[1] BYAKUGAN</span>
            </button>
            <button
              type="button"
              disabled={!canUseScrolls || scrollUses.freeze <= 0}
              onClick={useTimeSealScroll}
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-sky-300 dark:bg-sky-500/20 px-3 py-1.5 text-xs font-black text-slate-950 dark:text-sky-200 disabled:opacity-40"
            >
              <Snowflake className="h-3.5 w-3.5" />
              <span>{freezeLeft > 0 ? `FROZEN ${freezeLeft}S` : '[2] TIME SEAL'}</span>
            </button>
            <button
              type="button"
              disabled={!canUseScrolls || scrollUses.clone <= 0 || board.isChecking}
              onClick={useCloneScroll}
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-300 dark:bg-amber-400/20 px-3 py-1.5 text-xs font-black text-slate-950 dark:text-amber-200 disabled:opacity-40"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>[3] CLONE PAIR</span>
            </button>
          </div>
        </div>
      )}

      {/* Playable Shinobi Board with Dynamic Combo / Ice Chakra Frame */}
      <section
        className={`anime-panel p-4 sm:p-6 transition-shadow duration-300 ${
          freezeLeft > 0
            ? 'ring-3 ring-cyan-400 shadow-[0_0_32px_rgba(56,189,248,0.55)]'
            : board.streak >= 3
              ? 'ring-3 ring-orange-500 shadow-[0_0_36px_rgba(249,115,22,0.55)]'
              : ''
        }`}
      >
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
            peekedIds={board.peekedIds}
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
        avatar={avatar}
        shareText={shareText}
        jpTag={isDaily ? `日替わり完了 · ${todayKey}` : '任務完了 · MISSION COMPLETE!'}
        title={isDaily ? 'Daily Challenge Clear!' : 'Dattebayo! Stage Clear!'}
        subtitle={
          isDaily
            ? 'Share your score card and challenge friends on today’s board!'
            : `Cleared ${config.label} (${config.rows}×${config.cols}) mission!`
        }
        newRecordBadge={newRecordBadge}
        stats={[
          { label: 'Chakra Score', value: String(score) },
          { label: 'Time', value: formatTime(timer.elapsedSeconds) },
          { label: 'Moves', value: String(board.moves) },
          { label: 'Accuracy', value: `${accuracy}%` },
        ]}
        primaryLabel={isDaily ? 'Replay Daily' : 'Play Again'}
        onPrimaryAction={handleRestart}
        onBackToMenu={onBackToMenu}
        leaderboardPayload={{
          category: isDaily ? 'daily' : effectiveDifficulty,
          dateKey: isDaily ? todayKey : null,
          defaultName: avatarName,
          avatar,
          score,
          elapsedSeconds: Math.max(3, timer.elapsedSeconds),
          accuracy,
          moves: Math.max(config.pairs, board.moves),
        }}
        onOpenLeaderboard={onOpenLeaderboard}
      />
    </div>
  )
}
