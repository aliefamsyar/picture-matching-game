import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Check, Copy, Globe, Link2, Play, Sparkles, User, Wifi, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getRaceLevelConfig } from '../data/gameConfig'
import { useAiRival } from '../hooks/useAiRival'
import { useGameTimer } from '../hooks/useGameTimer'
import { useMemorizeCountdown } from '../hooks/useMemorizeCountdown'
import { useMemoryBoard } from '../hooks/useMemoryBoard'
import { useOnlineRace } from '../hooks/useOnlineRace'
import type {
  GameStats,
  MultiplayerLevel,
  MultiplayerSetup,
  PlayerRaceState,
  PlayerRecords,
} from '../types/game'
import {
  calculateAccuracy,
  calculateCompletionBonus,
  calculateRaceMatchPoints,
  formatTime,
} from '../utils/scoring'
import {
  playCountdownTickSound,
  playDefeatSound,
  playDuelGoSound,
  playFlipSound,
  playLevelUpSound,
  playMatchSound,
  playMismatchSound,
  playShuffleSound,
  playVictorySound,
} from '../utils/sound'
import { recordRaceResult } from '../utils/storage'
import { CardGrid } from './CardGrid'
import { GameHeader } from './GameHeader'
import {
  MatchBurstOverlay,
  pickMatchBurstWord,
  type MatchBurstEvent,
} from './MatchBurstOverlay'
import { MemorizeBanner } from './MemorizeBanner'
import { buildInviteUrl } from './MultiplayerLobby'
import { PauseModal } from './PauseModal'
import { RaceProgressTrack } from './RaceProgressTrack'
import { VictoryModal } from './VictoryModal'

interface MultiplayerRaceViewProps {
  setup: MultiplayerSetup
  isDark: boolean
  isMuted: boolean
  isBgmOn: boolean
  onRecordsUpdate: (records: PlayerRecords) => void
  onBackToMenu: () => void
  onToggleTheme: () => void
  onToggleMute: () => void
  onToggleBgm: () => void
  onJiraiyaYoow: (subtitle?: string, silent?: boolean) => void
}

export function MultiplayerRaceView({
  setup,
  isDark,
  isMuted,
  isBgmOn,
  onRecordsUpdate,
  onBackToMenu,
  onToggleTheme,
  onToggleMute,
  onToggleBgm,
  onJiraiyaYoow,
}: MultiplayerRaceViewProps) {
  const playerOneName = setup.playerOneName.trim() || 'Naruto'
  const localPlayerTwoName = setup.playerTwoName.trim() || 'Sasuke'
  const aiName =
    setup.aiSpeed === 'casual'
      ? 'Genin Bot'
      : setup.aiSpeed === 'pro'
        ? 'Chunin Bot'
        : 'Kage Bot'

  const canPause = setup.subMode !== 'online'

  const [p1Level, setP1Level] = useState<MultiplayerLevel>(1)
  const [p1TotalMoves, setP1TotalMoves] = useState(0)
  const [p1TotalMatches, setP1TotalMatches] = useState(0)
  const [p1Score, setP1Score] = useState(0)
  const [p1Finished, setP1Finished] = useState(false)

  const [p2Level, setP2Level] = useState<MultiplayerLevel>(1)
  const [p2TotalMoves, setP2TotalMoves] = useState(0)
  const [p2Score, setP2Score] = useState(0)
  const [p2Finished, setP2Finished] = useState(false)

  const [raceStarted, setRaceStarted] = useState(setup.subMode !== 'online')
  const [isPaused, setIsPaused] = useState(false)
  const [raceRound, setRaceRound] = useState(0)
  const [winnerName, setWinnerName] = useState<string | null>(null)
  const [didPlayerOneWin, setDidPlayerOneWin] = useState(false)
  const [newRecordBadge, setNewRecordBadge] = useState<string | null>(null)
  const [levelBanner, setLevelBanner] = useState<string | null>(null)
  const [burst, setBurst] = useState<MatchBurstEvent | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const p1ScoreRef = useRef(0)
  const p2ScoreRef = useRef(0)
  const p1MovesRef = useRef(0)
  const p1MatchesRef = useRef(0)
  const elapsedRef = useRef(0)
  const recordedWinRef = useRef(false)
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

  const p1LevelConfig = getRaceLevelConfig(p1Level)
  const p2LevelConfig = getRaceLevelConfig(p2Level)

  const showFlashBanner = useCallback((message: string) => {
    setLevelBanner(message)
    window.setTimeout(() => {
      setLevelBanner((curr) => (curr === message ? null : curr))
    }, 1400)
  }, [])

  const triggerMatchBurst = useCallback(
    (streak: number, gained: number, playerLabel?: string, customWord?: string) => {
      burstSeqRef.current += 1
      const picked = pickMatchBurstWord(streak, burstSeqRef.current)
      const prefix = playerLabel ? `${playerLabel} · ` : ''
      setBurst({
        id: burstSeqRef.current,
        word: customWord ?? picked.word,
        subtext:
          streak >= 2
            ? `${prefix}COMBO x${streak} · +${gained} PTS`
            : `${prefix}+${gained} PTS`,
        accent: customWord ? 'red' : picked.accent,
      })

      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current)
      }
      burstTimerRef.current = window.setTimeout(() => {
        setBurst(null)
        burstTimerRef.current = null
      }, 780)
    },
    [],
  )

  // 10-second Sharingan Memorize Preview before Duel Start & on new stages
  const p1Peek = useMemorizeCountdown({
    durationSeconds: 10,
    paused: isPaused || winnerName !== null,
    onTick: (sec) => {
      if (sec <= 3) {
        playCountdownTickSound(mutedRef.current)
      }
    },
    onFinish: () => {
      playDuelGoSound(mutedRef.current)
      showFlashBanner('DUEL GO!! MATCH FAST!!')
    },
  })

  const p2Peek = useMemorizeCountdown({
    durationSeconds: 10,
    paused: isPaused || winnerName !== null,
  })

  // Auto-trigger 10-second preview immediately in offline modes (Split-Screen & AI Rival)
  useEffect(() => {
    if (setup.subMode !== 'online') {
      p1Peek.startPeek(10)
      if (setup.subMode === 'local-split') {
        p2Peek.startPeek(10)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saveRaceOutcome = useCallback(
    (playerOneWon: boolean, finalScore: number) => {
      if (recordedWinRef.current) return
      recordedWinRef.current = true
      const saved = recordRaceResult(playerOneWon, {
        score: finalScore,
        elapsedSeconds: elapsedRef.current,
      })
      onRecordsUpdate(saved.records)
      setNewRecordBadge(saved.isNewFastestRace ? 'NEW FASTEST 4-LEVEL CLEAR!' : null)
    },
    [onRecordsUpdate],
  )

  const resetLocalProgress = useCallback(() => {
    setIsPaused(false)
    setP1Level(1)
    setP1TotalMoves(0)
    setP1TotalMatches(0)
    setP1Score(0)
    setP1Finished(false)

    setP2Level(1)
    setP2TotalMoves(0)
    setP2Score(0)
    setP2Finished(false)

    p1ScoreRef.current = 0
    p2ScoreRef.current = 0
    p1MovesRef.current = 0
    p1MatchesRef.current = 0
    elapsedRef.current = 0
    recordedWinRef.current = false

    setWinnerName(null)
    setDidPlayerOneWin(false)
    setNewRecordBadge(null)
    setBurst(null)
  }, [])

  // Serverless Vercel Runtime Cache Online Sync
  const online = useOnlineRace({
    enabled: setup.subMode === 'online',
    roomCode: setup.roomCode,
    playerName: playerOneName,
    onRaceStart: () => {
      playLevelUpSound(mutedRef.current)
      onJiraiyaYoow('MEMORIZE STAGE 1 — 10 SECONDS!', true)
      resetLocalProgress()
      setRaceStarted(true)
      setRaceRound((prev) => prev + 1)
      p1Peek.startPeek(10)
      showFlashBanner('MEMORIZE ALL CARDS (10s)!')
    },
    onOpponentWin: (rivalName) => {
      playDefeatSound(mutedRef.current)
      setWinnerName((prev) => prev ?? rivalName)
      setDidPlayerOneWin(false)
      saveRaceOutcome(false, p1ScoreRef.current)
    },
    onRematch: () => {
      playLevelUpSound(mutedRef.current)
      onJiraiyaYoow('REMATCH! MEMORIZE 10 SECONDS!', true)
      resetLocalProgress()
      setRaceStarted(true)
      setRaceRound((prev) => prev + 1)
      p1Peek.startPeek(10)
      showFlashBanner('REMATCH — MEMORIZE (10s)!')
    },
  })

  const p1Board = useMemoryBoard({
    pairs: p1LevelConfig.pairs,
    disabled: !raceStarted || p1Peek.isPeeking || isPaused || winnerName !== null || p1Finished,
    onFlip: () => {
      playFlipSound(mutedRef.current)
    },
    onMatch: ({ pairId, matchedPairs, totalPairs, streak }) => {
      const gained = calculateRaceMatchPoints(streak, p1Level)
      p1ScoreRef.current += gained
      p1MovesRef.current += 1
      p1MatchesRef.current += 1
      setP1Score(p1ScoreRef.current)
      setP1TotalMoves(p1MovesRef.current)
      setP1TotalMatches(p1MatchesRef.current)

      const label = setup.subMode === 'local-split' ? playerOneName : undefined
      if (matchedPairs < totalPairs) {
        if (pairId === 'neko' || pairId === 'dragon') {
          onJiraiyaYoow(`${playerOneName}: TOAD SAGE MATCH!`)
          triggerMatchBurst(streak, gained, label, 'SAGE BOOM!!')
        } else {
          playMatchSound(mutedRef.current, streak)
          triggerMatchBurst(streak, gained, label)
        }
      } else {
        triggerMatchBurst(Math.max(streak, 3), gained, label, p1Level >= 4 ? 'HOKAGE KO!!' : 'STAGE CLEAR!!')
      }

      if (setup.subMode === 'online' && matchedPairs < totalPairs) {
        void online.sendProgress({
          currentLevel: p1Level,
          matchedPairs,
          totalPairs,
          score: p1ScoreRef.current,
          moves: p1MovesRef.current,
          finishedAllLevels: false,
        })
      }
    },
    onMismatch: () => {
      playMismatchSound(mutedRef.current)
      p1MovesRef.current += 1
      setP1TotalMoves(p1MovesRef.current)
    },
    onBoardComplete: () => {
      if (winnerName !== null) return

      if (p1Level >= 4) {
        playVictorySound(mutedRef.current)
        onJiraiyaYoow(`${playerOneName} IS THE NEW HOKAGE!`, true)
        const totalAcc = calculateAccuracy(p1MatchesRef.current, p1MovesRef.current)
        const victoryBonus = calculateCompletionBonus(elapsedRef.current, 36, totalAcc)
        p1ScoreRef.current += victoryBonus
        setP1Score(p1ScoreRef.current)

        setP1Finished(true)
        setWinnerName(playerOneName)
        setDidPlayerOneWin(true)
        saveRaceOutcome(true, p1ScoreRef.current)

        if (setup.subMode === 'online') {
          void online.sendProgress({
            currentLevel: 4,
            matchedPairs: p1LevelConfig.pairs,
            totalPairs: p1LevelConfig.pairs,
            score: p1ScoreRef.current,
            moves: p1MovesRef.current,
            finishedAllLevels: true,
          })
        }
      } else {
        playLevelUpSound(mutedRef.current)
        const nextLevel = (p1Level + 1) as MultiplayerLevel
        const nextConfig = getRaceLevelConfig(nextLevel)
        onJiraiyaYoow(`${playerOneName} REACHED STAGE ${nextLevel}!`, true)
        p1ScoreRef.current += 200
        setP1Score(p1ScoreRef.current)
        setP1Level(nextLevel)
        p1Peek.startPeek(10)
        showFlashBanner(`${playerOneName}: STAGE ${nextLevel} PEEK (10s)!`)

        if (setup.subMode === 'online') {
          void online.sendProgress({
            currentLevel: nextLevel,
            matchedPairs: 0,
            totalPairs: nextConfig.pairs,
            score: p1ScoreRef.current,
            moves: p1MovesRef.current,
            finishedAllLevels: false,
          })
        }
      }
    },
  })

  const p2Board = useMemoryBoard({
    pairs: p2LevelConfig.pairs,
    disabled:
      setup.subMode !== 'local-split' ||
      !raceStarted ||
      p2Peek.isPeeking ||
      isPaused ||
      winnerName !== null ||
      p2Finished,
    onFlip: () => {
      playFlipSound(mutedRef.current)
    },
    onMatch: ({ streak, matchedPairs, totalPairs }) => {
      const gained = calculateRaceMatchPoints(streak, p2Level)
      p2ScoreRef.current += gained
      setP2Score(p2ScoreRef.current)
      setP2TotalMoves((prev) => prev + 1)

      if (matchedPairs < totalPairs) {
        playMatchSound(mutedRef.current, streak)
        triggerMatchBurst(streak, gained, localPlayerTwoName)
      } else {
        triggerMatchBurst(
          Math.max(streak, 3),
          gained,
          localPlayerTwoName,
          p2Level >= 4 ? 'HOKAGE KO!!' : 'STAGE CLEAR!!',
        )
      }
    },
    onMismatch: () => {
      playMismatchSound(mutedRef.current)
      setP2TotalMoves((prev) => prev + 1)
    },
    onBoardComplete: () => {
      if (winnerName !== null) return

      if (p2Level >= 4) {
        playVictorySound(mutedRef.current)
        onJiraiyaYoow(`${localPlayerTwoName} IS THE NEW HOKAGE!`, true)
        p2ScoreRef.current += 400
        setP2Score(p2ScoreRef.current)
        setP2Finished(true)
        setWinnerName(localPlayerTwoName)
        setDidPlayerOneWin(false)
        saveRaceOutcome(false, p1ScoreRef.current)
      } else {
        playLevelUpSound(mutedRef.current)
        const nextLevel = (p2Level + 1) as MultiplayerLevel
        onJiraiyaYoow(`${localPlayerTwoName} REACHED STAGE ${nextLevel}!`, true)
        p2ScoreRef.current += 200
        setP2Score(p2ScoreRef.current)
        setP2Level(nextLevel)
        p2Peek.startPeek(10)
        showFlashBanner(`${localPlayerTwoName}: STAGE ${nextLevel} PEEK (10s)!`)
      }
    },
  })

  const isInitialStageOnePeek = p1Level === 1 && p1Peek.isPeeking

  const isTimerRunning =
    !isPaused &&
    !isInitialStageOnePeek &&
    winnerName === null &&
    raceStarted &&
    (setup.subMode === 'online' || p1Board.hasStarted || p2Board.hasStarted)

  const timer = useGameTimer(isTimerRunning)

  useEffect(() => {
    elapsedRef.current = timer.elapsedSeconds
  }, [timer.elapsedSeconds])

  useEffect(() => {
    if (!canPause) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && winnerName === null) {
        setIsPaused((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [canPause, winnerName])

  // AI Rival waits until the 10-second Stage 1 memorize preview finishes!
  const aiRival = useAiRival({
    enabled: setup.subMode === 'ai-rival',
    active:
      !isPaused &&
      !isInitialStageOnePeek &&
      raceStarted &&
      p1Board.hasStarted &&
      winnerName === null,
    aiSpeed: setup.aiSpeed,
    name: aiName,
    onWin: () => {
      playDefeatSound(mutedRef.current)
      setWinnerName((prev) => prev ?? aiName)
      setDidPlayerOneWin(false)
      saveRaceOutcome(false, p1ScoreRef.current)
    },
  })

  const handleRestartRace = () => {
    playShuffleSound(mutedRef.current)
    timer.resetTimer()
    if (setup.subMode === 'online') {
      void online.sendRematch()
      return
    }
    resetLocalProgress()
    setRaceStarted(true)
    p1Board.resetBoard(getRaceLevelConfig(1).pairs)
    p2Board.resetBoard(getRaceLevelConfig(1).pairs)
    aiRival.resetAi()
    p1Peek.startPeek(10)
    if (setup.subMode === 'local-split') {
      p2Peek.startPeek(10)
    }
    showFlashBanner('FRESH EXAM — MEMORIZE (10s)!')
  }

  const handleShuffle = () => {
    playShuffleSound(mutedRef.current)
    p1Board.shuffleRemaining()
  }

  useEffect(() => {
    if (raceRound > 0) {
      timer.resetTimer()
      p1Board.resetBoard(getRaceLevelConfig(1).pairs)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raceRound])

  const playerOneState: PlayerRaceState = {
    id: 'p1',
    name: playerOneName,
    currentLevel: p1Level,
    matchedPairs: p1Finished ? p1LevelConfig.pairs : p1Board.matchedPairs,
    totalPairs: p1LevelConfig.pairs,
    score: p1Score,
    moves: p1TotalMoves,
    finishedAllLevels: p1Finished,
  }

  const playerTwoState: PlayerRaceState =
    setup.subMode === 'ai-rival'
      ? aiRival.aiState
      : setup.subMode === 'online'
        ? online.opponent
        : {
            id: 'p2',
            name: localPlayerTwoName,
            currentLevel: p2Level,
            matchedPairs: p2Finished ? p2LevelConfig.pairs : p2Board.matchedPairs,
            totalPairs: p2LevelConfig.pairs,
            score: p2Score,
            moves: p2TotalMoves,
            finishedAllLevels: p2Finished,
          }

  const p1Accuracy = calculateAccuracy(p1TotalMatches, p1TotalMoves)

  const headerStats: GameStats = {
    score: p1Score,
    moves: p1TotalMoves,
    elapsedSeconds: timer.elapsedSeconds,
    matchedPairs: playerOneState.matchedPairs,
    totalPairs: p1LevelConfig.pairs,
    accuracy: p1Accuracy,
  }

  const handleCopyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(setup.roomCode)
      setCopiedCode(true)
      window.setTimeout(() => setCopiedCode(false), 1800)
    } catch {
      setCopiedCode(false)
    }
  }

  const handleCopyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(buildInviteUrl(setup.roomCode))
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 1800)
    } catch {
      setCopiedLink(false)
    }
  }

  const modeSubtitle =
    setup.subMode === 'online'
      ? `Online Room ${setup.roomCode} · ${p1LevelConfig.jpLabel} Stage ${p1Level}/4`
      : setup.subMode === 'local-split'
        ? `Local Split-Screen · First to clear Stage 4 becomes Hokage`
        : `vs ${aiName} · ${p1LevelConfig.jpLabel} Stage ${p1Level}/4`

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-6 space-y-5">
      <MatchBurstOverlay burst={burst} />

      <GameHeader
        title="SHINOBIMATCH · 4-LEVEL EXAM"
        subtitle={modeSubtitle}
        stats={headerStats}
        isDark={isDark}
        isMuted={isMuted}
        isBgmOn={isBgmOn}
        isPaused={isPaused}
        onBackToMenu={onBackToMenu}
        onToggleTheme={onToggleTheme}
        onToggleMute={onToggleMute}
        onToggleBgm={onToggleBgm}
        onTogglePause={() => {
          if (canPause && winnerName === null) {
            setIsPaused((prev) => !prev)
          }
        }}
        onRestart={handleRestartRace}
        onShuffle={
          raceStarted && !p1Peek.isPeeking && !isPaused && !winnerName
            ? handleShuffle
            : undefined
        }
        onJiraiyaYoow={() => onJiraiyaYoow('TOAD SAGE OF MOUNT MYOBOKU!')}
        pauseDisabled={!canPause || winnerName !== null}
        restartDisabled={setup.subMode === 'online' && online.status !== 'racing'}
      />

      <RaceProgressTrack
        playerOne={playerOneState}
        playerTwo={playerTwoState}
        isPlayerTwoAi={setup.subMode === 'ai-rival'}
      />

      {/* Online Room Connection Bar */}
      {setup.subMode === 'online' && online.status !== 'racing' && (
        <section className="anime-panel p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`h-10 w-10 rounded-xl border-2 border-slate-900 text-white flex items-center justify-center ${
                online.status === 'connected' ? 'bg-emerald-500' : 'bg-orange-500'
              }`}
            >
              {online.status === 'error' || online.status === 'disconnected' ? (
                <WifiOff className="h-5 w-5" />
              ) : (
                <Wifi className="h-5 w-5 animate-pulse" />
              )}
            </div>
            <div>
              <p className="text-sm font-black text-slate-900 dark:text-white">
                {online.status === 'waiting' &&
                  `Waiting for Rival to join Scroll Room ${setup.roomCode}...`}
                {online.status === 'connecting' &&
                  `Joining Scroll Room ${setup.roomCode}...`}
                {online.status === 'connected' &&
                  `Connected with ${online.opponent.name}! Start Duel reveals all cards for 10s first!`}
                {(online.status === 'error' || online.status === 'disconnected') &&
                  (online.errorMessage ?? 'Connection closed.')}
              </p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Room Code:{' '}
                <strong className="font-mono text-orange-600 dark:text-orange-400">
                  {setup.roomCode}
                </strong>
                {online.role && (
                  <span className="ml-2 uppercase text-[10px] font-black text-slate-400">
                    ({online.role === 'host' ? 'Host' : 'Challenger'})
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {online.status === 'waiting' && (
              <>
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 text-slate-900 px-3.5 py-2 text-xs font-black"
                >
                  {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                  <span>{copiedLink ? 'Link Copied!' : 'Copy Invite Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyRoomCode}
                  className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-300 text-slate-900 px-3.5 py-2 text-xs font-black"
                >
                  {copiedCode ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedCode ? 'Copied!' : 'Copy Code'}</span>
                </button>
              </>
            )}

            {online.status === 'connected' && (
              <button
                type="button"
                onClick={() => void online.startOnlineRace()}
                className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white px-5 py-2.5 text-sm font-black uppercase"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start Duel!</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* 10-Second Sharingan Memorize Preview Banner */}
      <MemorizeBanner
        secondsLeft={p1Peek.secondsLeft}
        totalSeconds={10}
        label={
          p1Level === 1
            ? 'Before Duel Starts — Memorize All Cards!'
            : `Stage ${p1Level} Peek — Memorize New Cards!`
        }
        allowSkip={!(setup.subMode === 'online' && p1Level === 1)}
        onSkip={() => {
          p1Peek.skipPeek()
          if (setup.subMode === 'local-split' && p1Level === 1 && p2Level === 1) {
            p2Peek.skipPeek()
          }
        }}
      />

      {/* Level-Up Flash Banner */}
      <div className="min-h-8 flex items-center justify-center">
        <AnimatePresence mode="wait">
          {levelBanner && (
            <motion.div
              key={levelBanner}
              initial={{ opacity: 0, scale: 0.7, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -6 }}
              className="font-naruto inline-flex items-center gap-2 -skew-x-6 rounded-xl bg-gradient-to-r from-amber-300 via-orange-300 to-red-300 border-2 border-slate-900 px-4 py-1.5 text-base sm:text-lg text-slate-950 shadow-[3px_3px_0px_#0f172a]"
            >
              <Sparkles className="h-4 w-4 text-red-600" />
              <span>{levelBanner}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Arena Layouts */}
      <div
        className={`transition-all duration-200 ${
          isPaused ? 'blur-md opacity-40 pointer-events-none select-none' : ''
        }`}
      >
        {setup.subMode === 'local-split' ? (
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="anime-panel p-4 space-y-3 border-orange-500/80 dark:border-orange-400/60">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-black text-orange-700 dark:text-orange-300">
                  <User className="h-4 w-4" />
                  {playerOneState.name} · {p1LevelConfig.jpLabel} Lv {p1Level}
                  {p1Peek.isPeeking && (
                    <span className="rounded bg-amber-300 px-1.5 py-0.5 text-[10px] font-black text-slate-900">
                      PEEK {p1Peek.secondsLeft}s
                    </span>
                  )}
                </span>
                <span className="rounded-lg bg-orange-100 dark:bg-orange-500/20 px-2.5 py-0.5 text-xs font-black text-orange-700 dark:text-orange-300 tabular-nums">
                  {p1Score} pts · {p1Board.matchedPairs}/{p1LevelConfig.pairs}
                </span>
              </div>
              <CardGrid
                cards={p1Board.cards}
                cols={p1LevelConfig.cols}
                onSelectCard={p1Board.selectCard}
                compact
                forceReveal={p1Peek.isPeeking}
                disabled={p1Peek.isPeeking || isPaused || p1Board.isChecking || winnerName !== null}
              />
            </div>

            <div className="anime-panel p-4 space-y-3 border-red-600/80 dark:border-red-500/60">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-black text-red-600 dark:text-red-300">
                  <User className="h-4 w-4" />
                  {playerTwoState.name} · {p2LevelConfig.jpLabel} Lv {p2Level}
                  {p2Peek.isPeeking && (
                    <span className="rounded bg-amber-300 px-1.5 py-0.5 text-[10px] font-black text-slate-900">
                      PEEK {p2Peek.secondsLeft}s
                    </span>
                  )}
                </span>
                <span className="rounded-lg bg-red-100 dark:bg-red-500/20 px-2.5 py-0.5 text-xs font-black text-red-600 dark:text-red-300 tabular-nums">
                  {p2Score} pts · {p2Board.matchedPairs}/{p2LevelConfig.pairs}
                </span>
              </div>
              <CardGrid
                cards={p2Board.cards}
                cols={p2LevelConfig.cols}
                onSelectCard={p2Board.selectCard}
                compact
                forceReveal={p2Peek.isPeeking}
                disabled={p2Peek.isPeeking || isPaused || p2Board.isChecking || winnerName !== null}
              />
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            <section className="anime-panel lg:col-span-8 p-4 sm:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm font-black text-orange-700 dark:text-orange-300">
                  <User className="h-4 w-4" />
                  {playerOneName} · {p1LevelConfig.jpLabel} ({p1LevelConfig.label})
                </span>
                <span className="text-xs font-black text-red-600 dark:text-red-400">
                  {p1LevelConfig.rows}×{p1LevelConfig.cols} · {p1Board.matchedPairs}/{p1LevelConfig.pairs} pairs
                </span>
              </div>

              <div className="max-w-xl mx-auto">
                <CardGrid
                  cards={p1Board.cards}
                  cols={p1LevelConfig.cols}
                  onSelectCard={p1Board.selectCard}
                  forceReveal={p1Peek.isPeeking}
                  disabled={
                    !raceStarted ||
                    p1Peek.isPeeking ||
                    isPaused ||
                    p1Board.isChecking ||
                    winnerName !== null
                  }
                />
              </div>

              {setup.subMode === 'ai-rival' &&
                !p1Peek.isPeeking &&
                !p1Board.hasStarted &&
                !winnerName && (
                  <p className="text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                    Flip your first seal card to start the timer and race against {aiName}!
                  </p>
                )}
            </section>

            <aside className="anime-panel lg:col-span-4 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-black text-slate-900 dark:text-white">
                  {setup.subMode === 'ai-rival' ? (
                    <Bot className="h-5 w-5 text-red-600" />
                  ) : (
                    <Globe className="h-5 w-5 text-orange-500" />
                  )}
                  {playerTwoState.name}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-600 dark:text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  {winnerName
                    ? 'Finished'
                    : isPaused
                      ? 'Paused'
                      : isInitialStageOnePeek
                        ? `Peek ${p1Peek.secondsLeft}s`
                        : setup.subMode === 'ai-rival'
                          ? p1Board.hasStarted
                            ? 'Racing!'
                            : 'Ready'
                          : online.status === 'racing'
                            ? 'Live!'
                            : online.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-2xl bg-amber-50 dark:bg-slate-900/70 border-2 border-slate-900/10 dark:border-slate-700 p-3">
                  <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">
                    Stage
                  </p>
                  <p className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                    LV {playerTwoState.currentLevel}/4
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-50 dark:bg-slate-900/70 border-2 border-slate-900/10 dark:border-slate-700 p-3">
                  <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">
                    Chakra
                  </p>
                  <p className="text-xl font-black text-orange-500 tabular-nums">
                    {playerTwoState.score}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-orange-50/70 dark:bg-slate-900/60 border border-slate-900/15 dark:border-slate-700 p-3 text-xs font-bold text-slate-600 dark:text-slate-300 space-y-1">
                <p>
                  Stage Pairs:{' '}
                  <span className="text-red-600 dark:text-orange-400">
                    {playerTwoState.matchedPairs}/{playerTwoState.totalPairs}
                  </span>
                </p>
                <p>
                  Rival Moves: <span className="text-slate-900 dark:text-white">{playerTwoState.moves}</span>
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>

      <PauseModal
        open={canPause && isPaused && winnerName === null}
        onResume={() => setIsPaused(false)}
        onRestart={handleRestartRace}
        onBackToMenu={onBackToMenu}
      />

      <VictoryModal
        open={winnerName !== null}
        jpTag={
          setup.subMode === 'local-split'
            ? '決着 · DUEL FINISHED!'
            : didPlayerOneWin
              ? '火影誕生 · NEW HOKAGE!'
              : '敗北 · RIVAL VICTORY!'
        }
        title={winnerName ? `${winnerName} Wins!` : 'Exam Complete!'}
        subtitle={
          winnerName
            ? `${winnerName} conquered all 4 stages in ${formatTime(timer.elapsedSeconds)}!`
            : 'Match complete!'
        }
        newRecordBadge={newRecordBadge}
        isDefeat={setup.subMode !== 'local-split' && !didPlayerOneWin}
        stats={[
          { label: `${playerOneState.name}`, value: `${playerOneState.score} pts (LV ${playerOneState.currentLevel})` },
          { label: `${playerTwoState.name}`, value: `${playerTwoState.score} pts (LV ${playerTwoState.currentLevel})` },
          { label: 'Race Time', value: formatTime(timer.elapsedSeconds) },
          { label: `${playerOneState.name} Acc`, value: `${p1Accuracy}%` },
        ]}
        primaryLabel="Rematch (Stage 1)"
        onPrimaryAction={handleRestartRace}
        onBackToMenu={onBackToMenu}
      />
    </div>
  )
}
