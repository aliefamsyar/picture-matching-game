import { Bot, Crown, Flag, User } from 'lucide-react'
import { MULTIPLAYER_RACE_LEVELS } from '../data/gameConfig'
import type { PlayerRaceState } from '../types/game'

interface RaceProgressTrackProps {
  playerOne: PlayerRaceState
  playerTwo: PlayerRaceState
  isPlayerTwoAi?: boolean
}

export function RaceProgressTrack({
  playerOne,
  playerTwo,
  isPlayerTwoAi = false,
}: RaceProgressTrackProps) {
  return (
    <section className="anime-panel w-full p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
          <Flag className="h-4 w-4 text-pink-500" />
          <span className="uppercase tracking-wide">4-Level Anime Duel</span>
          <span className="inline-block -skew-x-6 rounded-md bg-amber-300 border border-slate-900 px-2 py-0.5 text-[10px] font-black text-slate-900">
            第1層 → 最終層
          </span>
        </div>
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
          First player to clear Level 4 wins!
        </span>
      </div>

      <div className="grid md:grid-cols-11 gap-3 items-center">
        <div className="md:col-span-5">
          <PlayerLane
            player={playerOne}
            accent="cyan"
            icon={<User className="h-3.5 w-3.5" />}
            badge="P1"
          />
        </div>

        <div className="md:col-span-1 flex items-center justify-center">
          <span className="inline-flex h-10 w-10 -skew-x-6 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-pink-500 border-2 border-slate-900 font-black text-sm text-slate-950 shadow-[2px_2px_0px_#0f172a]">
            VS
          </span>
        </div>

        <div className="md:col-span-5">
          <PlayerLane
            player={playerTwo}
            accent="pink"
            icon={isPlayerTwoAi ? <Bot className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
            badge={isPlayerTwoAi ? 'AI' : 'P2'}
          />
        </div>
      </div>
    </section>
  )
}

interface PlayerLaneProps {
  player: PlayerRaceState
  accent: 'cyan' | 'pink'
  icon: React.ReactNode
  badge: string
}

function PlayerLane({ player, accent, icon, badge }: PlayerLaneProps) {
  const pairPercent =
    player.totalPairs > 0 ? Math.round((player.matchedPairs / player.totalPairs) * 100) : 0

  const badgeStyles =
    accent === 'cyan'
      ? 'bg-sky-300 text-slate-900 border border-slate-900'
      : 'bg-pink-400 text-slate-900 border border-slate-900'

  const fillStyles =
    accent === 'cyan'
      ? 'bg-gradient-to-r from-sky-400 to-indigo-500'
      : 'bg-gradient-to-r from-pink-500 to-rose-500'

  return (
    <div className="rounded-2xl border-2 border-slate-900/20 dark:border-fuchsia-400/25 bg-rose-50/60 dark:bg-slate-900/70 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-black ${badgeStyles}`}
          >
            {icon}
            {badge}
          </span>
          <span className="font-black text-sm text-slate-900 dark:text-white truncate">
            {player.name}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="rounded-md bg-amber-200/90 dark:bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-black text-slate-900 dark:text-amber-300 tabular-nums">
            {player.score} pts
          </span>
          <span className="text-xs font-black text-slate-700 dark:text-slate-200">
            {player.finishedAllLevels
              ? 'CHAMPION!'
              : `LV ${player.currentLevel}/4 · ${player.matchedPairs}/${player.totalPairs}`}
          </span>
        </div>
      </div>

      {/* 4-Level Stepped Energy Bars */}
      <div className="grid grid-cols-4 gap-1.5">
        {MULTIPLAYER_RACE_LEVELS.map((lvl) => {
          const isCleared = player.finishedAllLevels || player.currentLevel > lvl.level
          const isCurrent = !player.finishedAllLevels && player.currentLevel === lvl.level

          return (
            <div key={lvl.level} className="space-y-1">
              <div className="h-2.5 rounded-full border border-slate-900/30 dark:border-white/20 bg-white dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${fillStyles}`}
                  style={{
                    width: isCleared ? '100%' : isCurrent ? `${Math.max(pairPercent, 8)}%` : '0%',
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-black text-slate-600 dark:text-slate-300">
                <span>LV{lvl.level}</span>
                {lvl.level === 4 && <Crown className="h-3 w-3 text-amber-500" />}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
