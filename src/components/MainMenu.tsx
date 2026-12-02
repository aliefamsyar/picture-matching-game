import { motion } from 'framer-motion'
import {
  Bot,
  Clock,
  Crown,
  Flame,
  Globe,
  HelpCircle,
  Layers,
  Moon,
  Music,
  Play,
  SplitSquareHorizontal,
  Sun,
  Swords,
  Target,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react'
import { DIFFICULTY_CONFIGS, MULTIPLAYER_RACE_LEVELS } from '../data/gameConfig'
import type { Difficulty, GameMode, MultiplayerSubMode, PlayerRecords } from '../types/game'
import { formatTime } from '../utils/scoring'
import { AnimeCardArt } from './AnimeCardArt'

interface MainMenuProps {
  selectedMode: GameMode
  selectedDifficulty: Difficulty
  selectedSubMode: MultiplayerSubMode
  records: PlayerRecords
  isDark: boolean
  isBgmOn: boolean
  onSelectMode: (mode: GameMode) => void
  onSelectDifficulty: (difficulty: Difficulty) => void
  onSelectSubMode: (subMode: MultiplayerSubMode) => void
  onToggleTheme: () => void
  onToggleBgm: () => void
  onJiraiyaYoow: () => void
  onStartSolo: () => void
  onOpenMultiplayerLobby: () => void
}

export function MainMenu({
  selectedMode,
  selectedDifficulty,
  selectedSubMode,
  records,
  isDark,
  isBgmOn,
  onSelectMode,
  onSelectDifficulty,
  onSelectSubMode,
  onToggleTheme,
  onToggleBgm,
  onJiraiyaYoow,
  onStartSolo,
  onOpenMultiplayerLobby,
}: MainMenuProps) {
  const soloRecord = records.solo[selectedDifficulty]
  const raceRecord = records.race

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-7">
      {/* Naruto Hidden Leaf Headband Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="headband-plate h-14 w-16 rounded-2xl flex items-center justify-center relative rotate-[-3deg]">
            <span className="absolute left-1.5 top-2 h-1.5 w-1.5 rounded-full bg-slate-800" />
            <span className="absolute left-1.5 bottom-2 h-1.5 w-1.5 rounded-full bg-slate-800" />
            <span className="absolute right-1.5 top-2 h-1.5 w-1.5 rounded-full bg-slate-800" />
            <span className="absolute right-1.5 bottom-2 h-1.5 w-1.5 rounded-full bg-slate-800" />
            <AnimeCardArt artId="sakura" className="w-9 h-9" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block -skew-x-6 rounded-md bg-orange-500 border border-slate-900 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
                木ノ葉隠れ · NARUTO SHINOBI EDITION
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-none mt-1">
              SHINOBI<span className="text-orange-500">MATCH</span>
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onJiraiyaYoow}
            title="Play Jiraiya Toad Sage YYOOWWWW!! entrance"
            className="anime-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 via-red-600 to-amber-500 px-3.5 py-2.5 text-sm font-black text-yellow-100"
          >
            <Volume2 className="h-4 w-4" />
            <span>油 YYOOWWWW!!</span>
          </button>

          <button
            type="button"
            onClick={onToggleBgm}
            aria-label={isBgmOn ? 'Turn theme song off' : 'Turn theme song on'}
            title={isBgmOn ? 'Pause Konoha Theme Song' : 'Play Konoha Theme Song'}
            className={`anime-btn inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-sm font-black ${
              isBgmOn
                ? 'bg-emerald-400 text-slate-900'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Music className={`h-4 w-4 ${isBgmOn ? 'animate-pulse' : ''}`} />
            <span className="hidden sm:inline">{isBgmOn ? 'BGM On' : 'BGM Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to Konoha Day theme' : 'Switch to Akatsuki Night theme'}
            className="anime-btn inline-flex items-center gap-2 rounded-2xl bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-black text-slate-900 dark:text-white"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-orange-600" />}
            <span className="hidden sm:inline">{isDark ? 'Konoha Day' : 'Akatsuki Night'}</span>
          </button>
        </div>
      </div>

      {/* Naruto Emblem Showcase Strip */}
      <div className="flex items-center gap-3 overflow-x-auto pb-1">
        {(['kitsune', 'mecha', 'slime', 'ramen', 'torii', 'neko'] as const).map((artId) => (
          <div
            key={artId}
            className="shrink-0 h-12 w-12 rounded-2xl border-2 border-slate-900 dark:border-red-500/50 bg-white/95 dark:bg-[#23152e] flex items-center justify-center shadow-[3px_3px_0px_rgba(15,23,42,0.88)] dark:shadow-md"
          >
            <AnimeCardArt artId={artId} className="w-9 h-9" />
          </div>
        ))}
        <div className="hidden sm:flex items-center gap-2 ml-auto rounded-2xl border-2 border-slate-900 dark:border-orange-400/50 bg-orange-100 dark:bg-orange-500/15 px-3.5 py-2 text-xs font-black text-orange-800 dark:text-orange-300">
          <Flame className="h-4 w-4 text-red-600 dark:text-orange-400" />
          <span>18 Hidden Leaf Jutsu & Clan Cards</span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Mode & Play Card */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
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
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  Choose Your Shinobi Rank
                </h2>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Match Hidden Leaf jutsu & emblems fast to trigger Jiraiya&apos;s Sage Combo!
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
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="h-5 w-5 text-red-600 dark:text-orange-400" />
                  <span>Chunin Exam 4-Level Race</span>
                </h2>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Race head-to-head through Genin → Chunin → Jonin → Hokage Final. First to finish Stage 4 wins!
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <MultiplayerOptionCard
                  active={selectedSubMode === 'online'}
                  icon={<Globe className="h-5 w-5 text-sky-600 dark:text-sky-400" />}
                  title="Online Room"
                  badge="2 Devices"
                  description="Share a secret scroll code to race a friend live via WebRTC."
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
                  description="Duel Genin, Chunin, or Kage bot rivals across all 4 stages."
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
        </motion.section>

        {/* Right: Saved Records & How to Play */}
        <div className="lg:col-span-4 space-y-6">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="anime-panel p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                <span>{selectedMode === 'solo' ? 'Mission Scroll' : 'Hokage Records'}</span>
              </h2>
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
                <RecordTile label="Clears" value={String(soloRecord.gamesWon)} accent="text-emerald-600 dark:text-emerald-400" />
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
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="anime-panel p-5 space-y-3"
          >
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-orange-500" />
              <span>Shinobi Rules</span>
            </h2>
            <ol className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
              <li>Flip two Hidden Leaf seal cards to reveal matching jutsu & clans.</li>
              <li>Chain matches for Sage Combos — hit x3 or Toad Sage for Jiraiya&apos;s <strong>YYOOWWWW!!</strong></li>
              <li>Faster clears with sharp accuracy unlock huge Chakra bonuses.</li>
              <li>
                <strong>4-Level Race:</strong> Clear Stages 1 → 4 first to earn the Hokage Crown!
              </li>
            </ol>
          </motion.section>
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
