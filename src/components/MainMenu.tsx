import { motion, useScroll, useSpring } from 'framer-motion'
import {
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Globe,
  HelpCircle,
  Layers,
  Play,
  SplitSquareHorizontal,
  Swords,
  Target,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { DIFFICULTY_CONFIGS, MULTIPLAYER_RACE_LEVELS } from '../data/gameConfig'
import type {
  Difficulty,
  GameMode,
  MultiplayerSubMode,
  PlayerRecords,
  ShinobiAvatarId,
} from '../types/game'
import { getTodayDateKey } from '../utils/deck'
import { formatTime } from '../utils/scoring'
import { KineticMarquee } from './KineticMarquee'
import { ScrollMotionHero } from './ScrollMotionHero'
import { ScrollShowcaseSection } from './ScrollShowcaseSection'
import { AvatarPicker } from './ShinobiAvatar'

interface MainMenuProps {
  selectedMode: GameMode
  selectedDifficulty: Difficulty
  selectedSubMode: MultiplayerSubMode
  selectedAvatar: ShinobiAvatarId
  records: PlayerRecords
  isDark: boolean
  isBgmOn: boolean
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
  onResetRecords: () => void
}

export function MainMenu({
  selectedMode,
  selectedDifficulty,
  selectedSubMode,
  selectedAvatar,
  records,
  isDark,
  isBgmOn,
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
  onResetRecords,
}: MainMenuProps) {
  const arenaRef = useRef<HTMLDivElement | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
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
        onScrollToArena={scrollToArena}
      />

      {/* 2. Scroll-Velocity Kinetic Marquee Ribbons */}
      <KineticMarquee />

      {/* 3. Scroll-Fanned 3D Shinobi Card Deck & Editorial Story Chapters */}
      <ScrollShowcaseSection />

      {/* 4. Interactive Play Hub (Anchored for 1-click "Play Now" jump) */}
      <div
        id="play-arena"
        ref={arenaRef}
        className="w-full max-w-5xl mx-auto px-4 pt-6 pb-16 space-y-6 scroll-mt-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          className="text-center space-y-1"
        >
          <span className="inline-block -skew-x-6 rounded-md bg-orange-500 border border-slate-900 px-3 py-0.5 text-xs font-black uppercase tracking-widest text-white">
            戦闘開始 · ENTER THE ARENA
          </span>
          <h2 className="text-4xl sm:text-5xl text-slate-950 dark:text-white leading-tight">
            CHOOSE YOUR <span className="text-orange-500">MISSION</span>
          </h2>
        </motion.div>

        {/* Daily Shinobi Challenge Banner */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.3 }}
          className="anime-panel p-4 sm:p-5 bg-gradient-to-r from-amber-100/95 via-orange-100/95 to-red-100/95 dark:from-[#261420] dark:via-[#231223] dark:to-[#1d1127] flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 shrink-0 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 border-2 border-slate-900 text-slate-950 flex items-center justify-center shadow-[3px_3px_0px_#0f172a]">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block -skew-x-6 rounded-md bg-slate-900 text-amber-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
                  日替わり任務 · {todayKey}
                </span>
                {clearedDailyToday && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-400 border border-slate-900 px-2 py-0.5 text-[10px] font-black text-slate-950">
                    <CheckCircle2 className="h-3 w-3" />
                    CLEARED · {records.daily.todayScore} pts ({formatTime(records.daily.todayTimeSeconds)})
                  </span>
                )}
              </div>
              <h3 className="font-naruto text-2xl sm:text-3xl text-slate-900 dark:text-white leading-tight mt-0.5">
                Daily Shinobi Challenge (4×6)
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartDaily}
            className="anime-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 text-slate-950 font-black px-5 py-3 text-sm uppercase"
          >
            <Flame className="h-4 w-4" />
            <span>{clearedDailyToday ? 'Replay Daily' : 'Play Daily'}</span>
          </button>
        </motion.section>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Mode & Play Card */}
          <motion.section
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35 }}
            className="anime-panel lg:col-span-8 p-6 sm:p-7 space-y-6"
          >
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-amber-100/90 dark:bg-slate-900/90 border-2 border-slate-900/15 dark:border-red-500/25">
              <button
                type="button"
                onClick={() => onSelectMode('solo')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-black transition-all cursor-pointer ${
                  selectedMode === 'solo'
                    ? 'bg-orange-500 text-white border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
                }`}
              >
                <Layers className="h-4 w-4" />
                <span>Solo Mission</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectMode('multiplayer')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-black transition-all cursor-pointer ${
                  selectedMode === 'multiplayer'
                    ? 'bg-red-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
                }`}
              >
                <Swords className="h-4 w-4" />
                <span>Chunin 4-Level Race</span>
              </button>
            </div>

            {selectedMode === 'solo' ? (
              <div className="space-y-4">
                <div>
                  <h3 className="font-naruto text-2xl sm:text-3xl text-slate-900 dark:text-white">
                    Choose Your Shinobi Rank
                  </h3>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    10-second Sharingan peek before every mission, comic BOOM!! bursts, and Jiraiya combos!
                  </p>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {Object.values(DIFFICULTY_CONFIGS).map((diff) => {
                    const active = selectedDifficulty === diff.id
                    const rec = records.solo[diff.id]
                    return (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() => onSelectDifficulty(diff.id)}
                        className={`text-left rounded-2xl border-2 p-4 transition-all cursor-pointer ${
                          active
                            ? 'border-slate-900 dark:border-orange-400 bg-gradient-to-br from-orange-50 to-amber-100 dark:from-orange-950/70 dark:to-red-950/60 shadow-[4px_4px_0px_#0f172a] dark:shadow-[0_0_20px_rgba(249,115,22,0.3)] -translate-y-0.5'
                            : 'border-slate-900/20 dark:border-slate-700 hover:border-slate-900 dark:hover:border-orange-400/50 bg-amber-50/50 dark:bg-slate-900/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-xs font-black px-2.5 py-0.5 rounded-lg ${diff.badgeClass}`}>
                            {diff.jpLabel} · {diff.label}
                          </span>
                        </div>
                        <p className="text-lg font-black text-slate-900 dark:text-white">
                          {diff.rows} × {diff.cols}
                        </p>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                          {diff.pairs} pairs · Best: {rec.bestScore}
                        </p>
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={onStartSolo}
                  className="anime-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 via-orange-600 to-red-600 text-white font-black text-base py-4 px-6 uppercase tracking-wider"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Start {DIFFICULTY_CONFIGS[selectedDifficulty].label} Mission</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h3 className="font-naruto text-2xl sm:text-3xl text-slate-900 dark:text-white flex items-center gap-2">
                    <Users className="h-5 w-5 text-red-600 dark:text-orange-400" />
                    <span>Chunin Exam 4-Level Race</span>
                  </h3>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    Race Stages 1 → 4! Chain 3x combos to cast Sharingan Peek, Smoke Bombs, &amp; Genjutsu Shuffle!
                  </p>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <MultiplayerOptionCard
                    active={selectedSubMode === 'online'}
                    icon={<Globe className="h-5 w-5 text-sky-600 dark:text-sky-400" />}
                    title="Online Room"
                    badge="2 Devices"
                    description="Share an Invite Link, cast Jutsus, and send live quick-taunts!"
                    onClick={() => onSelectSubMode('online')}
                  />
                  <MultiplayerOptionCard
                    active={selectedSubMode === 'local-split'}
                    icon={<SplitSquareHorizontal className="h-5 w-5 text-orange-600 dark:text-orange-400" />}
                    title="Split-Screen"
                    badge="Same Screen"
                    description="Two live shinobi boards side-by-side for instant local duels."
                    onClick={() => onSelectSubMode('local-split')}
                  />
                  <MultiplayerOptionCard
                    active={selectedSubMode === 'ai-rival'}
                    icon={<Bot className="h-5 w-5 text-red-600 dark:text-red-400" />}
                    title="vs AI Rival"
                    badge="Offline"
                    description="Duel Genin, Chunin, or Kage bots and stun them with Jutsus."
                    onClick={() => onSelectSubMode('ai-rival')}
                  />
                </div>

                <div className="rounded-2xl bg-amber-50/90 dark:bg-slate-900/70 border-2 border-slate-900/15 dark:border-red-500/25 p-3.5">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                    4-Stage Path to Hokage
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {MULTIPLAYER_RACE_LEVELS.map((lvl) => (
                      <div
                        key={lvl.level}
                        className="rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-900/15 dark:border-slate-700 px-2.5 py-2 flex items-center justify-between"
                      >
                        <span className="font-black text-slate-900 dark:text-white">
                          {lvl.jpLabel} L{lvl.level}
                        </span>
                        <span className="font-bold text-orange-600 dark:text-orange-400">
                          {lvl.rows}×{lvl.cols}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenMultiplayerLobby}
                  className="anime-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 text-white font-black text-base py-4 px-6 uppercase tracking-wider"
                >
                  <Crown className="h-5 w-5" />
                  <span>Enter Chunin Arena</span>
                </button>
              </div>
            )}

            {/* Shinobi Fighter Avatar Picker */}
            <div className="pt-2 border-t-2 border-slate-900/10 dark:border-slate-800">
              <AvatarPicker
                selected={selectedAvatar}
                onSelect={onSelectAvatar}
                label="Choose Your Shinobi Avatar"
              />
            </div>
          </motion.section>

          {/* Right: Saved Records & How to Play */}
          <div className="lg:col-span-4 space-y-6">
            <motion.section
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: 0.06 }}
              className="anime-panel p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-naruto text-2xl text-slate-900 dark:text-white flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <span>{selectedMode === 'solo' ? 'Mission Scroll' : 'Hokage Records'}</span>
                </h3>
                <span className="text-[11px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">
                  {selectedMode === 'solo'
                    ? DIFFICULTY_CONFIGS[selectedDifficulty].jpLabel
                    : '4-Level Race'}
                </span>
              </div>

              {selectedMode === 'solo' ? (
                <div className="grid grid-cols-2 gap-2">
                  <RecordTile label="Best Chakra" value={String(soloRecord.bestScore)} accent="text-orange-600 dark:text-orange-400" />
                  <RecordTile
                    label="Best Time"
                    icon={<Clock className="h-3 w-3" />}
                    value={formatTime(soloRecord.bestTimeSeconds)}
                    accent="text-slate-900 dark:text-white"
                  />
                  <RecordTile
                    label="Best Acc"
                    icon={<Target className="h-3 w-3" />}
                    value={`${soloRecord.bestAccuracy}%`}
                    accent="text-red-600 dark:text-red-400"
                  />
                  <RecordTile label="Daily Clears" value={String(records.daily.totalDailyClears)} accent="text-emerald-600 dark:text-emerald-400" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <RecordTile label="Hokage Wins" value={String(raceRecord.raceWins)} accent="text-amber-500" />
                  <RecordTile
                    label="Fastest Clear"
                    icon={<Clock className="h-3 w-3" />}
                    value={formatTime(raceRecord.fastestRaceSeconds)}
                    accent="text-slate-900 dark:text-white"
                  />
                  <RecordTile label="Best Score" value={String(raceRecord.bestRaceScore)} accent="text-orange-600 dark:text-orange-400" />
                  <RecordTile label="Total Duels" value={String(raceRecord.raceGamesPlayed)} accent="text-red-600 dark:text-red-400" />
                </div>
              )}

              {/* All-Time Best Combo + Safe Reset Records */}
              <div className="pt-2 border-t border-slate-900/10 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-700 dark:text-slate-200">
                  <Flame className="h-3.5 w-3.5 text-orange-500" />
                  Best Combo:{' '}
                  <span className="text-orange-600 dark:text-amber-300 tabular-nums">
                    x{records.bestComboStreak}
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
                      className="rounded-lg bg-red-600 px-2 py-1 text-[10px] font-black text-white cursor-pointer hover:bg-red-500"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-lg bg-slate-200 dark:bg-slate-700 px-2 py-1 text-[10px] font-black text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="anime-panel p-5 space-y-3"
            >
              <h3 className="font-naruto text-2xl text-slate-900 dark:text-white flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-orange-500" />
                <span>Shinobi Rules</span>
              </h3>
              <ol className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                <li>Memorize all cards during the <strong>10-second Sharingan Peek</strong> before every stage!</li>
                <li>Chain <strong>3x combos</strong> in 4-Level Race to cast Peek, Smoke Bomb, or Genjutsu Shuffle.</li>
                <li>Play today&apos;s <strong>Daily Challenge</strong> and share your score card with friends!</li>
                <li>Clear Stages 1 → 4 first to claim the Hokage Crown &amp; Jiraiya&apos;s <strong>YYOOWWWW!!</strong></li>
              </ol>
            </motion.section>
          </div>
        </div>
      </div>
    </div>
  )
}

interface RecordTileProps {
  label: string
  value: string
  accent: string
  icon?: React.ReactNode
}

function RecordTile({ label, value, accent, icon }: RecordTileProps) {
  return (
    <div className="rounded-2xl bg-amber-50 dark:bg-slate-900/70 border-2 border-slate-900/10 dark:border-slate-700 p-3 text-center">
      <p className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
        {icon}
        {label}
      </p>
      <p className={`text-lg font-black tabular-nums mt-0.5 ${accent}`}>{value}</p>
    </div>
  )
}

interface MultiplayerOptionCardProps {
  active: boolean
  icon: React.ReactNode
  title: string
  badge: string
  description: string
  onClick: () => void
}

function MultiplayerOptionCard({
  active,
  icon,
  title,
  badge,
  description,
  onClick,
}: MultiplayerOptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-2xl border-2 p-4 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
        active
          ? 'border-slate-900 dark:border-orange-400 bg-gradient-to-br from-orange-50 to-amber-100 dark:from-red-950/70 dark:to-orange-950/60 shadow-[4px_4px_0px_#0f172a] dark:shadow-[0_0_20px_rgba(249,115,22,0.3)] -translate-y-0.5'
          : 'border-slate-900/20 dark:border-slate-700 hover:border-slate-900 dark:hover:border-orange-400/50 bg-amber-50/50 dark:bg-slate-900/50'
      }`}
    >
      <div className="flex items-center justify-between">
        {icon}
        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-200 dark:bg-slate-800 border border-slate-900/25 dark:border-slate-600 text-slate-900 dark:text-slate-200">
          {badge}
        </span>
      </div>
      <div>
        <p className="text-sm font-black text-slate-900 dark:text-white">{title}</p>
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
          {description}
        </p>
      </div>
    </button>
  )
}
