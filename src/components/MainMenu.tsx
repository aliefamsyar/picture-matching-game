import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Globe,
  SplitSquareHorizontal,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DIFFICULTY_CONFIGS, MULTIPLAYER_RACE_LEVELS } from '../data/gameConfig'
import type {
  Difficulty,
  GameMode,
  MultiplayerSubMode,
  PlayerRecords,
  ShinobiAvatarId,
} from '../types/game'
import { getTodayDateKey } from '../utils/deck'
import type { MatchLeaderboardCategory } from '../utils/matchLeaderboard'
import { formatTime } from '../utils/scoring'
import { KineticMarquee } from './KineticMarquee'
import { MatchLeaderboard } from './MatchLeaderboard'
import { ScrollMotionHero } from './ScrollMotionHero'
import { ScrollShowcaseSection } from './ScrollShowcaseSection'
import { getAvatarMeta, SHINOBI_AVATARS, ShinobiAvatar } from './ShinobiAvatar'

interface MainMenuProps {
  selectedMode: GameMode
  selectedDifficulty: Difficulty
  selectedSubMode: MultiplayerSubMode
  selectedAvatar: ShinobiAvatarId
  records: PlayerRecords
  isDark: boolean
  isBgmOn: boolean
  showLeaderboard: boolean
  leaderboardCategory: MatchLeaderboardCategory
  leaderboardJumpNonce: number
  onSelectMode: (mode: GameMode) => void
  onSelectDifficulty: (difficulty: Difficulty) => void
  onSelectSubMode: (subMode: MultiplayerSubMode) => void
  onSelectAvatar: (avatar: ShinobiAvatarId) => void
  onToggleTheme: () => void
  onToggleBgm: () => void
  onJiraiyaYoow: () => void
  onStartSolo: () => void
  onStartDaily: () => void
  onOpenMultiplayerLobby: () => void
  onToggleLeaderboardTab: (open: boolean) => void
  onLaunchLeaderboardCategory: (category: MatchLeaderboardCategory) => void
  onResetRecords: () => void
}

const RANK_ROWS: {
  id: Difficulty
  code: string
  rank: string
  tier: string
}[] = [
  { id: 'easy', code: '01', rank: 'GENIN', tier: 'EASY' },
  { id: 'medium', code: '02', rank: 'CHUNIN', tier: 'MED' },
  { id: 'hard', code: '03', rank: 'JONIN', tier: 'HARD' },
]

const ARENA_ROWS: {
  id: MultiplayerSubMode
  code: string
  title: string
  tag: string
  summary: string
  icon: typeof Globe
}[] = [
  {
    id: 'online',
    code: '01',
    title: 'ONLINE ROOM',
    tag: '2–6 PLAYERS',
    summary: '1-tap invite link · up to 6 shinobi · live Jutsus & taunts',
    icon: Globe,
  },
  {
    id: 'local-split',
    code: '02',
    title: 'SPLIT-SCREEN',
    tag: 'SAME SCREEN',
    summary: 'Dual live boards · P1 & P2 Jutsu bars',
    icon: SplitSquareHorizontal,
  },
  {
    id: 'ai-rival',
    code: '03',
    title: 'VS AI RIVAL',
    tag: 'OFFLINE',
    summary: 'Duel Genin, Chunin, or Kage speed bots',
    icon: Bot,
  },
]

export function MainMenu({
  selectedMode,
  selectedDifficulty,
  selectedSubMode,
  selectedAvatar,
  records,
  isDark,
  isBgmOn,
  showLeaderboard,
  leaderboardCategory,
  leaderboardJumpNonce,
  onSelectMode,
  onSelectDifficulty,
  onSelectSubMode,
  onSelectAvatar,
  onToggleTheme,
  onToggleBgm,
  onJiraiyaYoow,
  onStartSolo,
  onStartDaily,
  onOpenMultiplayerLobby,
  onToggleLeaderboardTab,
  onLaunchLeaderboardCategory,
  onResetRecords,
}: MainMenuProps) {
  const arenaRef = useRef<HTMLDivElement | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    if (leaderboardJumpNonce > 0) {
      window.setTimeout(() => {
        arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 60)
    }
  }, [leaderboardJumpNonce])
  const { scrollYProgress } = useScroll()
  const topProgressScale = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  })

  const soloRecord = records.solo[selectedDifficulty]
  const raceRecord = records.race
  const todayKey = getTodayDateKey()
  const clearedDailyToday = records.daily.lastCompletedDate === todayKey
  const activeFighter = getAvatarMeta(selectedAvatar)
  const activeRankMeta = RANK_ROWS.find((r) => r.id === selectedDifficulty) ?? RANK_ROWS[0]

  const scrollToArena = () => {
    arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="w-full">
      {/* Top Pinned Scroll-Progress Chakra Bar */}
      <motion.div
        style={{ scaleX: topProgressScale }}
        className="fixed top-0 left-0 right-0 z-50 h-1.5 origin-left bg-gradient-to-r from-orange-500 via-amber-400 to-red-600 shadow-[0_0_12px_rgba(249,115,22,0.8)]"
      />

      {/* 1. Full-Viewport Scroll-Scrubbed Live Canvas Motion Hero */}
      <ScrollMotionHero
        isDark={isDark}
        isBgmOn={isBgmOn}
        onToggleTheme={onToggleTheme}
        onToggleBgm={onToggleBgm}
        onJiraiyaYoow={onJiraiyaYoow}
        onQuickPlaySolo={onStartSolo}
        onQuickPlayOnline={() => {
          onSelectMode('multiplayer')
          onSelectSubMode('online')
          onOpenMultiplayerLobby()
        }}
        onOpenLeaderboard={() => {
          onToggleLeaderboardTab(true)
          scrollToArena()
        }}
        onScrollToArena={scrollToArena}
      />

      {/* 2. Scroll-Velocity Kinetic Marquee Ribbons */}
      <KineticMarquee />

      {/* 3. Scroll-Fanned 3D Shinobi Card Deck & Editorial Chapters */}
      <ScrollShowcaseSection />

      {/* 4. Editorial Arcade Mission Desk (Zero Box-in-Box SaaS Layout) */}
      <section
        id="play-arena"
        ref={arenaRef}
        className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 scroll-mt-6"
      >
        {/* Top Masthead + Slash-Underlined Mode Selector */}
        <div className="border-b-2 border-slate-900 dark:border-white/15 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-orange-600 dark:text-orange-400">
              KONOHA MISSION DESK // 任務選択
            </p>
            <h2 className="text-5xl sm:text-6xl text-slate-950 dark:text-white leading-[0.95] mt-1">
              ENTER THE <span className="text-orange-500">ARENA</span>
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Game Mode"
            className="flex flex-wrap items-center gap-6 sm:gap-8 border-t md:border-t-0 border-slate-900/15 dark:border-white/10 pt-3 md:pt-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!showLeaderboard && selectedMode === 'solo'}
              onClick={() => {
                onToggleLeaderboardTab(false)
                onSelectMode('solo')
              }}
              className={`relative pb-2.5 text-left transition-colors cursor-pointer ${
                !showLeaderboard && selectedMode === 'solo'
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span className="block font-mono text-[10px] font-bold tracking-[0.2em] text-orange-500">
                01
              </span>
              <span className="font-naruto text-2xl sm:text-3xl tracking-wider leading-none">
                SOLO MISSION
              </span>
              {!showLeaderboard && selectedMode === 'solo' && (
                <motion.span
                  layoutId="mission-mode-underline"
                  className="absolute left-0 right-0 -bottom-[2px] h-1 bg-orange-500"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={!showLeaderboard && selectedMode === 'multiplayer'}
              onClick={() => {
                onToggleLeaderboardTab(false)
                onSelectMode('multiplayer')
              }}
              className={`relative pb-2.5 text-left transition-colors cursor-pointer ${
                !showLeaderboard && selectedMode === 'multiplayer'
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span className="block font-mono text-[10px] font-bold tracking-[0.2em] text-red-500">
                02
              </span>
              <span className="font-naruto text-2xl sm:text-3xl tracking-wider leading-none">
                4-LEVEL RACE
              </span>
              {!showLeaderboard && selectedMode === 'multiplayer' && (
                <motion.span
                  layoutId="mission-mode-underline"
                  className="absolute left-0 right-0 -bottom-[2px] h-1 bg-red-600"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={showLeaderboard}
              onClick={() => onToggleLeaderboardTab(true)}
              className={`relative pb-2.5 text-left transition-colors cursor-pointer ${
                showLeaderboard
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span className="block font-mono text-[10px] font-bold tracking-[0.2em] text-amber-500">
                03
              </span>
              <span className="font-naruto text-2xl sm:text-3xl tracking-wider leading-none">
                LEADERBOARD
              </span>
              {showLeaderboard && (
                <motion.span
                  layoutId="mission-mode-underline"
                  className="absolute left-0 right-0 -bottom-[2px] h-1 bg-amber-400"
                />
              )}
            </button>
          </div>
        </div>

        {showLeaderboard ? (
          <MatchLeaderboard
            initialCategory={leaderboardCategory}
            onLaunchCategory={onLaunchLeaderboardCategory}
          />
        ) : (
        /* Asymmetric Split Stage: Fighter Dossier (5) | Mission Rows & Launch (7) */
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-0 pt-8">
          {/* LEFT: Fighter Dossier + Roster Strip + Inline Telemetry Ledger */}
          <div className="lg:col-span-5 lg:pr-10 lg:border-r border-slate-900/15 dark:border-white/12 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                  ACTIVE SHINOBI
                </span>
                <span className="font-mono text-[11px] font-bold tracking-[0.18em] text-red-600 dark:text-red-400">
                  忍 // {activeFighter.jp}
                </span>
              </div>

              {/* Fighter Spotlight Stage (Sharp Manga Frame, No Bubbly Pill Glow) */}
              <div className="relative overflow-hidden border-2 border-slate-900 dark:border-white/20 bg-amber-100/55 dark:bg-white/[0.03] px-5 py-5">
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-orange-500 to-red-600"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -right-2 -bottom-4 font-black text-[104px] leading-none text-slate-900/[0.06] dark:text-white/[0.07]"
                >
                  {activeFighter.jp}
                </span>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFighter.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.16 }}
                    className="relative flex items-center gap-4 pl-2"
                  >
                    <ShinobiAvatar avatar={activeFighter.id} size="xl" sharp />
                    <div className="min-w-0">
                      <span className="inline-block bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-[0.18em] px-1.5 py-0.5 mb-1">
                        LEAF ROSTER
                      </span>
                      <p className="font-naruto text-4xl text-slate-950 dark:text-white leading-none tracking-wider truncate">
                        {activeFighter.label}
                      </p>
                      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600 dark:text-slate-300 mt-1 truncate">
                        {activeFighter.epithet}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Tight 6-Fighter Roster Strip */}
              <div
                role="radiogroup"
                aria-label="Choose your shinobi fighter"
                className="grid grid-cols-6 gap-1.5"
              >
                {SHINOBI_AVATARS.map((fighter) => {
                  const active = selectedAvatar === fighter.id
                  return (
                    <button
                      key={fighter.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onSelectAvatar(fighter.id)}
                      className={`group relative flex flex-col items-center gap-1.5 py-2 px-1 border transition-all cursor-pointer ${
                        active
                          ? 'border-slate-950 dark:border-orange-400 bg-orange-500/15 dark:bg-orange-500/15 -translate-y-0.5'
                          : 'border-slate-900/15 dark:border-white/10 bg-white/50 dark:bg-white/[0.02] hover:border-slate-900 dark:hover:border-white/40'
                      }`}
                    >
                      {active && (
                        <span className="absolute top-0 left-0 right-0 h-0.5 bg-orange-500" />
                      )}
                      <ShinobiAvatar avatar={fighter.id} size="sm" sharp />
                      <span
                        className={`font-mono text-[9px] font-bold uppercase tracking-wider leading-none truncate max-w-full ${
                          active
                            ? 'text-slate-950 dark:text-orange-300'
                            : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
                        }`}
                      >
                        {fighter.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Inline Telemetry Ledger (Replaces AI 2x2 Stat Card Grid) */}
            <div className="border-t border-slate-900/15 dark:border-white/12 pt-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                  FIELD RECORD //{' '}
                  <span className="text-orange-600 dark:text-orange-400">
                    {selectedMode === 'solo'
                      ? `${DIFFICULTY_CONFIGS[selectedDifficulty].jpLabel} ${activeRankMeta.rank}`
                      : `4-STAGE · ${raceRecord.raceGamesPlayed} DUELS`}
                  </span>
                </span>

                {confirmReset ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onResetRecords()
                        setConfirmReset(false)
                      }}
                      className="bg-red-600 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white cursor-pointer hover:bg-red-500"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="border border-slate-900/20 dark:border-white/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {selectedMode === 'solo' ? (
                <div className="grid grid-cols-4 divide-x divide-slate-900/15 dark:divide-white/12">
                  <TelemetryStat
                    label="CHAKRA"
                    value={String(soloRecord.bestScore)}
                    accent="text-orange-600 dark:text-orange-400"
                  />
                  <TelemetryStat
                    label="TIME"
                    value={formatTime(soloRecord.bestTimeSeconds)}
                    accent="text-slate-950 dark:text-white"
                  />
                  <TelemetryStat
                    label="ACC"
                    value={`${soloRecord.bestAccuracy}%`}
                    accent="text-red-600 dark:text-red-400"
                  />
                  <TelemetryStat
                    label="COMBO"
                    value={`x${records.bestComboStreak}`}
                    accent="text-amber-600 dark:text-amber-300"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-4 divide-x divide-slate-900/15 dark:divide-white/12">
                  <TelemetryStat
                    label="WINS"
                    value={String(raceRecord.raceWins)}
                    accent="text-amber-500"
                  />
                  <TelemetryStat
                    label="FASTEST"
                    value={formatTime(raceRecord.fastestRaceSeconds)}
                    accent="text-slate-950 dark:text-white"
                  />
                  <TelemetryStat
                    label="SCORE"
                    value={String(raceRecord.bestRaceScore)}
                    accent="text-orange-600 dark:text-orange-400"
                  />
                  <TelemetryStat
                    label="COMBO"
                    value={`x${records.bestComboStreak}`}
                    accent="text-red-600 dark:text-red-400"
                  />
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Interactive Editorial Mission Rows + Sharp Launch Trigger */}
          <div className="lg:col-span-7 lg:pl-10 flex flex-col justify-between gap-7">
            {selectedMode === 'solo' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    SELECT DIFFICULTY RANK
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-orange-600 dark:text-amber-300/90">
                    10s SHARINGAN PEEK · BOOM!! COMBOS
                  </span>
                </div>

                <div className="border-y border-slate-900/20 dark:border-white/15 divide-y divide-slate-900/15 dark:divide-white/12">
                  {RANK_ROWS.map((row) => {
                    const diff = DIFFICULTY_CONFIGS[row.id]
                    const active = selectedDifficulty === row.id
                    const rec = records.solo[row.id]

                    return (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => onSelectDifficulty(row.id)}
                        className={`group relative w-full text-left py-4 sm:py-5 px-4 flex items-center justify-between gap-4 transition-all cursor-pointer ${
                          active
                            ? 'bg-orange-500/12 dark:bg-orange-500/[0.12]'
                            : 'hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute left-0 top-0 bottom-0 w-1.5 transition-all ${
                            active
                              ? 'bg-orange-500'
                              : 'bg-transparent group-hover:bg-slate-900/25 dark:group-hover:bg-white/25'
                          }`}
                        />

                        <div
                          className={`flex items-center gap-4 sm:gap-5 transition-transform ${
                            active ? 'translate-x-1' : 'group-hover:translate-x-0.5'
                          }`}
                        >
                          <span
                            className={`font-mono text-xs font-bold tracking-widest ${
                              active
                                ? 'text-orange-600 dark:text-orange-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {row.code}
                          </span>

                          <span
                            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center border font-black text-base ${
                              active
                                ? 'border-slate-950 dark:border-orange-400 bg-orange-500 text-slate-950'
                                : 'border-slate-900/20 dark:border-white/15 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {diff.jpLabel}
                          </span>

                          <div>
                            <div className="flex items-baseline gap-2.5">
                              <span className="font-naruto text-3xl sm:text-4xl text-slate-950 dark:text-white leading-none tracking-wide">
                                {row.rank}
                              </span>
                              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                                {row.tier}
                              </span>
                            </div>
                            <p className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-400 mt-1">
                              {diff.rows}×{diff.cols} GRID · {String(diff.pairs).padStart(2, '0')} PAIRS
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                          <div className="text-right">
                            <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                              BEST
                            </span>
                            <span className="font-naruto text-2xl tabular-nums text-slate-900 dark:text-white leading-none">
                              {rec.bestScore > 0 ? rec.bestScore : '—'}
                            </span>
                          </div>
                          <ArrowUpRight
                            className={`h-5 w-5 transition-all ${
                              active
                                ? 'text-orange-500 translate-x-0.5 -translate-y-0.5'
                                : 'text-slate-300 dark:text-slate-600 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                            }`}
                          />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    SELECT BATTLE ARENA
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-red-600 dark:text-red-400">
                    3x COMBO = CAST JUTSU
                  </span>
                </div>

                <div className="border-y border-slate-900/20 dark:border-white/15 divide-y divide-slate-900/15 dark:divide-white/12">
                  {ARENA_ROWS.map((arena) => {
                    const active = selectedSubMode === arena.id
                    const Icon = arena.icon

                    return (
                      <button
                        key={arena.id}
                        type="button"
                        onClick={() => onSelectSubMode(arena.id)}
                        className={`group relative w-full text-left py-4 px-4 flex items-center justify-between gap-4 transition-all cursor-pointer ${
                          active
                            ? 'bg-red-600/10 dark:bg-red-500/[0.14]'
                            : 'hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute left-0 top-0 bottom-0 w-1.5 transition-all ${
                            active
                              ? 'bg-red-600'
                              : 'bg-transparent group-hover:bg-slate-900/25 dark:group-hover:bg-white/25'
                          }`}
                        />

                        <div
                          className={`flex items-center gap-4 transition-transform ${
                            active ? 'translate-x-1' : 'group-hover:translate-x-0.5'
                          }`}
                        >
                          <span
                            className={`font-mono text-xs font-bold tracking-widest ${
                              active
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {arena.code}
                          </span>
                          <Icon
                            className={`h-5 w-5 shrink-0 ${
                              active
                                ? 'text-red-600 dark:text-orange-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          />
                          <div>
                            <div className="flex flex-wrap items-baseline gap-2.5">
                              <span className="font-naruto text-2xl sm:text-3xl text-slate-950 dark:text-white leading-none tracking-wide">
                                {arena.title}
                              </span>
                              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-orange-600 dark:text-amber-300/90">
                                {arena.tag}
                              </span>
                            </div>
                            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                              {arena.summary}
                            </p>
                          </div>
                        </div>

                        <ArrowUpRight
                          className={`h-5 w-5 shrink-0 transition-all ${
                            active
                              ? 'text-red-500 translate-x-0.5 -translate-y-0.5'
                              : 'text-slate-300 dark:text-slate-600 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                          }`}
                        />
                      </button>
                    )
                  })}
                </div>

                {/* Inline 4-Stage Escalation Line (No Nested Mini-Boxes) */}
                <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-3 pt-1">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    ESCALATION PATH
                  </span>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-[11px] font-bold">
                    {MULTIPLAYER_RACE_LEVELS.map((lvl, idx) => (
                      <span key={lvl.level} className="inline-flex items-center gap-2">
                        <span className="text-slate-900 dark:text-white">
                          <span className="text-orange-600 dark:text-orange-400">L{lvl.level}</span>{' '}
                          {lvl.rows}×{lvl.cols}
                        </span>
                        {idx < MULTIPLAYER_RACE_LEVELS.length - 1 && (
                          <span className="text-slate-400 dark:text-slate-600">→</span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Sharp Arcade Launch Trigger (Zero Soft SaaS Gradient Pill) */}
            <button
              type="button"
              onClick={selectedMode === 'solo' ? onStartSolo : onOpenMultiplayerLobby}
              className={`group w-full border-2 border-slate-950 dark:border-orange-300/70 flex items-stretch justify-between transition-all cursor-pointer active:translate-x-[2px] active:translate-y-[2px] ${
                selectedMode === 'solo'
                  ? 'bg-orange-500 hover:bg-amber-400 text-slate-950 shadow-[5px_5px_0px_#0f172a] dark:shadow-[5px_5px_0px_#7c2d12]'
                  : 'bg-red-600 hover:bg-red-500 text-white shadow-[5px_5px_0px_#0f172a] dark:shadow-[5px_5px_0px_#450a0a]'
              }`}
            >
              <span className="px-6 py-4 flex items-center gap-3">
                <span className="font-naruto text-2xl sm:text-3xl tracking-widest leading-none">
                  {selectedMode === 'solo'
                    ? `LAUNCH ${activeRankMeta.rank} MISSION`
                    : 'ENTER CHUNIN ARENA'}
                </span>
              </span>
              <span className="px-5 bg-slate-950 text-white flex items-center justify-center group-hover:px-6 transition-all">
                <ArrowRight className="h-6 w-6 transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          </div>
        </div>
        )}

        {/* Bottom Full-Width Daily Contract Strip (Newspaper Bounty Ribbon) */}
        <div className="mt-12 border-t-2 border-b-2 border-slate-900 dark:border-white/15 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="shrink-0 border-2 border-red-600 text-red-600 dark:text-red-400 dark:border-red-500 px-2 py-1 font-black text-xs tracking-widest uppercase">
              日替
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                <span>DAILY CONTRACT · {todayKey}</span>
                <span>·</span>
                <span>4×6 BOARD</span>
                <span>·</span>
                <span>{records.daily.totalDailyClears} CLEARS</span>
                {clearedDailyToday && (
                  <span className="inline-flex items-center gap-1 bg-emerald-400 text-slate-950 px-1.5 py-0.5 font-black">
                    <Check className="h-3 w-3" />
                    {records.daily.todayScore} PTS ({formatTime(records.daily.todayTimeSeconds)})
                  </span>
                )}
              </div>
              <h3 className="font-naruto text-3xl sm:text-4xl text-slate-950 dark:text-white leading-tight mt-0.5">
                DAILY SHINOBI CHALLENGE
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartDaily}
            className="group shrink-0 inline-flex items-center justify-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-slate-950 dark:bg-amber-400 text-white dark:text-slate-950 hover:bg-orange-500 hover:text-slate-950 dark:hover:bg-orange-500 px-6 py-3 font-naruto text-xl tracking-widest transition-colors cursor-pointer"
          >
            <span>{clearedDailyToday ? 'REPLAY DAILY' : 'PLAY DAILY'}</span>
            <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>
      </section>
    </div>
  )
}

interface TelemetryStatProps {
  label: string
  value: string
  accent: string
}

function TelemetryStat({ label, value, accent }: TelemetryStatProps) {
  return (
    <div className="px-2.5 first:pl-0 last:pr-0">
      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={`font-naruto text-2xl sm:text-3xl tabular-nums leading-none mt-1 ${accent}`}>
        {value}
      </p>
    </div>
  )
}
