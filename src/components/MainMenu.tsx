import { motion } from 'framer-motion'
import {
  Bot,
  Clock,
  Crown,
  Globe,
  HelpCircle,
  Layers,
  Moon,
  Play,
  Sparkles,
  SplitSquareHorizontal,
  Sun,
  Swords,
  Target,
  Trophy,
  Users,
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
  onSelectMode: (mode: GameMode) => void
  onSelectDifficulty: (difficulty: Difficulty) => void
  onSelectSubMode: (subMode: MultiplayerSubMode) => void
  onToggleTheme: () => void
  onStartSolo: () => void
  onOpenMultiplayerLobby: () => void
}

export function MainMenu({
  selectedMode,
  selectedDifficulty,
  selectedSubMode,
  records,
  isDark,
  onSelectMode,
  onSelectDifficulty,
  onSelectSubMode,
  onToggleTheme,
  onStartSolo,
  onOpenMultiplayerLobby,
}: MainMenuProps) {
  const soloRecord = records.solo[selectedDifficulty]
  const raceRecord = records.race

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-7">
      {/* Anime Hero Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-pink-500 via-fuchsia-500 to-indigo-600 border-2 border-slate-900 text-white flex items-center justify-center shadow-[4px_4px_0px_#0f172a] rotate-[-4deg]">
            <AnimeCardArt artId="sakura" className="w-10 h-10" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block -skew-x-6 rounded-md bg-amber-300 border border-slate-900 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-slate-900">
                記憶バトル · ANIME EDITION
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-none mt-1">
              MEMORY<span className="text-pink-500">MATCH</span>
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="anime-btn inline-flex items-center gap-2 rounded-2xl bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-black text-slate-900 dark:text-white"
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
          <span>{isDark ? 'Day Sky' : 'Tokyo Night'}</span>
        </button>
      </div>

      {/* Decorative Anime Emblem Strip */}
      <div className="flex items-center gap-3 overflow-x-auto pb-1">
        {(['kitsune', 'katana', 'dragon', 'ramen', 'wand', 'neko'] as const).map((artId) => (
          <div
            key={artId}
            className="shrink-0 h-12 w-12 rounded-2xl border-2 border-slate-900 dark:border-fuchsia-400/40 bg-white/90 dark:bg-[#1b153b] flex items-center justify-center shadow-[3px_3px_0px_rgba(15,23,42,0.85)] dark:shadow-md"
          >
            <AnimeCardArt artId={artId} className="w-9 h-9" />
          </div>
        ))}
        <div className="hidden sm:flex items-center gap-2 ml-auto rounded-2xl border-2 border-slate-900 dark:border-pink-400/40 bg-pink-100 dark:bg-pink-500/15 px-3.5 py-2 text-xs font-black text-pink-700 dark:text-pink-300">
          <Sparkles className="h-4 w-4" />
          <span>18 Handcrafted Anime Cards</span>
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
          <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-rose-100/80 dark:bg-slate-900/90 border-2 border-slate-900/15 dark:border-fuchsia-400/20">
            <button
              type="button"
              onClick={() => onSelectMode('solo')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-black transition-all cursor-pointer ${
                selectedMode === 'solo'
                  ? 'bg-indigo-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Solo Quest</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectMode('multiplayer')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-black transition-all cursor-pointer ${
                selectedMode === 'multiplayer'
                  ? 'bg-pink-500 text-white border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a]'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
              }`}
            >
              <Swords className="h-4 w-4" />
              <span>4-Level Race</span>
            </button>
          </div>

          {selectedMode === 'solo' ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  Choose Your Stage
                </h2>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Flip matching anime emblems in the fewest moves and fastest time.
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
                          ? 'border-slate-900 dark:border-pink-400 bg-gradient-to-br from-indigo-50 to-pink-50 dark:from-indigo-950/80 dark:to-fuchsia-950/60 shadow-[4px_4px_0px_#0f172a] dark:shadow-[0_0_20px_rgba(236,72,153,0.3)] -translate-y-0.5'
                          : 'border-slate-900/20 dark:border-slate-700 hover:border-slate-900 dark:hover:border-fuchsia-400/50 bg-slate-50/70 dark:bg-slate-900/50'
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
                className="anime-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-500 text-white font-black text-base py-4 px-6 uppercase tracking-wider"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Start {DIFFICULTY_CONFIGS[selectedDifficulty].label} Stage</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="h-5 w-5 text-pink-500" />
                  <span>4-Level Championship Race</span>
                </h2>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Compete head-to-head! First player to clear Level 1 → Level 4 claims victory.
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <MultiplayerOptionCard
                  active={selectedSubMode === 'online'}
                  icon={<Globe className="h-5 w-5 text-sky-600 dark:text-sky-400" />}
                  title="Online Room"
                  badge="2 Devices"
                  description="Share a 6-letter code to race a friend live via WebRTC."
                  onClick={() => onSelectSubMode('online')}
                />
                <MultiplayerOptionCard
                  active={selectedSubMode === 'local-split'}
                  icon={<SplitSquareHorizontal className="h-5 w-5 text-violet-600 dark:text-violet-400" />}
                  title="Split-Screen"
                  badge="Same Screen"
                  description="Two live boards side-by-side for instant local battles."
                  onClick={() => onSelectSubMode('local-split')}
                />
                <MultiplayerOptionCard
                  active={selectedSubMode === 'ai-rival'}
                  icon={<Bot className="h-5 w-5 text-pink-500" />}
                  title="vs AI Rival"
                  badge="Offline"
                  description="Duel an anime rival bot across all 4 escalating stages."
                  onClick={() => onSelectSubMode('ai-rival')}
                />
              </div>

              <div className="rounded-2xl bg-rose-50/80 dark:bg-slate-900/70 border-2 border-slate-900/15 dark:border-fuchsia-400/20 p-3.5">
                <p className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                  4-Level Gauntlet
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {MULTIPLAYER_RACE_LEVELS.map((lvl) => (
                    <div
                      key={lvl.level}
                      className="rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-900/15 dark:border-slate-700 px-2.5 py-2 flex items-center justify-between"
                    >
                      <span className="font-black text-slate-900 dark:text-white">
                        {lvl.jpLabel}
                      </span>
                      <span className="font-bold text-pink-600 dark:text-pink-400">
                        {lvl.rows}×{lvl.cols}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenMultiplayerLobby}
                className="anime-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white font-black text-base py-4 px-6 uppercase tracking-wider"
              >
                <Crown className="h-5 w-5" />
                <span>Enter Battle Lobby</span>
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
                <span>{selectedMode === 'solo' ? 'Stage Records' : 'Race Records'}</span>
              </h2>
              <span className="text-[11px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400">
                {selectedMode === 'solo'
                  ? DIFFICULTY_CONFIGS[selectedDifficulty].label
                  : '4-Level Duel'}
              </span>
            </div>

            {selectedMode === 'solo' ? (
              <div className="grid grid-cols-2 gap-2">
                <RecordTile label="Best Score" value={String(soloRecord.bestScore)} accent="text-indigo-600 dark:text-indigo-400" />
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
                  accent="text-pink-600 dark:text-pink-400"
                />
                <RecordTile label="Wins" value={String(soloRecord.gamesWon)} accent="text-emerald-600 dark:text-emerald-400" />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <RecordTile label="Crowns Won" value={String(raceRecord.raceWins)} accent="text-amber-500" />
                <RecordTile
                  label="Fastest Clear"
                  icon={<Clock className="h-3 w-3" />}
                  value={formatTime(raceRecord.fastestRaceSeconds)}
                  accent="text-slate-900 dark:text-white"
                />
                <RecordTile label="Best Score" value={String(raceRecord.bestRaceScore)} accent="text-indigo-600 dark:text-indigo-400" />
                <RecordTile label="Races Played" value={String(raceRecord.raceGamesPlayed)} accent="text-pink-600 dark:text-pink-400" />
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
              <HelpCircle className="h-4 w-4 text-pink-500" />
              <span>How to Play</span>
            </h2>
            <ol className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
              <li>Click two face-down anime cards to reveal their emblems.</li>
              <li>Consecutive matches build combo streaks for bonus points!</li>
              <li>Finish faster with higher accuracy to unlock huge completion bonuses.</li>
              <li>
                <strong>4-Level Race:</strong> Beat Levels 1 → 4 first to claim the Grand Crown!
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
    <div className="rounded-2xl bg-rose-50 dark:bg-slate-900/70 border-2 border-slate-900/10 dark:border-slate-700 p-3 text-center">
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
          ? 'border-slate-900 dark:border-pink-400 bg-gradient-to-br from-pink-50 to-amber-50 dark:from-fuchsia-950/70 dark:to-indigo-950/70 shadow-[4px_4px_0px_#0f172a] dark:shadow-[0_0_20px_rgba(236,72,153,0.3)] -translate-y-0.5'
          : 'border-slate-900/20 dark:border-slate-700 hover:border-slate-900 dark:hover:border-pink-400/50 bg-slate-50/70 dark:bg-slate-900/50'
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
