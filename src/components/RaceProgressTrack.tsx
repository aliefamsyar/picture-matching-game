import { Crown, Flag, WifiOff } from 'lucide-react'
import { MULTIPLAYER_RACE_LEVELS } from '../data/gameConfig'
import type { OnlineRoomPlayerState, PlayerRaceState } from '../types/game'
import { ShinobiAvatar } from './ShinobiAvatar'

interface RaceProgressTrackProps {
  playerOne: PlayerRaceState
  playerTwo: PlayerRaceState
  isPlayerTwoAi?: boolean
  onlinePlayers?: OnlineRoomPlayerState[]
  myOnlineId?: string
}

const MULTI_ACCENTS = [
  { badge: 'bg-orange-400 text-slate-900 border border-slate-900', fill: 'bg-gradient-to-r from-orange-400 to-amber-500' },
  { badge: 'bg-red-600 text-white border border-slate-900', fill: 'bg-gradient-to-r from-red-500 to-rose-600' },
  { badge: 'bg-amber-400 text-slate-950 border border-slate-900', fill: 'bg-gradient-to-r from-amber-400 to-yellow-500' },
  { badge: 'bg-sky-500 text-white border border-slate-900', fill: 'bg-gradient-to-r from-sky-400 to-indigo-500' },
  { badge: 'bg-emerald-500 text-slate-950 border border-slate-900', fill: 'bg-gradient-to-r from-emerald-400 to-teal-500' },
  { badge: 'bg-fuchsia-500 text-white border border-slate-900', fill: 'bg-gradient-to-r from-fuchsia-500 to-pink-500' },
]

export function RaceProgressTrack({
  playerOne,
  playerTwo,
  isPlayerTwoAi = false,
  onlinePlayers,
  myOnlineId,
}: RaceProgressTrackProps) {
  const isMultiGroup = Boolean(onlinePlayers && onlinePlayers.length > 2)

  return (
    <section className="anime-panel w-full p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
          <Flag className="h-4 w-4 text-orange-500" />
          <span className="uppercase tracking-wide">
            {isMultiGroup
              ? `Chunin 4-Level Shinobi Battle (${onlinePlayers!.length}/6)`
              : 'Chunin 4-Level Shinobi Duel'}
          </span>
          <span className="inline-block -skew-x-6 rounded-md bg-orange-500 border border-slate-900 px-2 py-0.5 text-[10px] font-black text-white">
            下忍 → 火影
          </span>
        </div>
        <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Chain 3x combo to unleash Jutsu! First to Stage 4 wins!
        </span>
      </div>

      {isMultiGroup ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {onlinePlayers!.map((p, idx) => {
            const isSelf = p.id === myOnlineId
            const displayPlayer: PlayerRaceState = isSelf ? playerOne : p
            const style = MULTI_ACCENTS[idx % MULTI_ACCENTS.length]
            return (
              <PlayerLane
                key={p.id}
                player={displayPlayer}
                badgeClass={style.badge}
                fillClass={style.fill}
                badge={isSelf ? 'YOU' : `P${idx + 1}`}
                isOffline={!isSelf && !p.online}
              />
            )
          })}
        </div>
      ) : (
        <div className="grid md:grid-cols-11 gap-3 items-center">
          <div className="md:col-span-5">
            <PlayerLane
              player={playerOne}
              badgeClass={MULTI_ACCENTS[0].badge}
              fillClass={MULTI_ACCENTS[0].fill}
              badge="P1"
            />
          </div>

          <div className="md:col-span-1 flex items-center justify-center">
            <span className="font-naruto inline-flex h-11 w-11 -skew-x-6 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-red-600 border-2 border-slate-900 text-xl text-white shadow-[2px_2px_0px_#0f172a]">
              VS
            </span>
          </div>

          <div className="md:col-span-5">
            <PlayerLane
              player={playerTwo}
              badgeClass={MULTI_ACCENTS[1].badge}
              fillClass={MULTI_ACCENTS[1].fill}
              badge={isPlayerTwoAi ? 'AI' : 'P2'}
            />
          </div>
        </div>
      )}
    </section>
  )
}

interface PlayerLaneProps {
  player: PlayerRaceState
  badgeClass: string
  fillClass: string
  badge: string
  isOffline?: boolean
}

function PlayerLane({
  player,
  badgeClass,
  fillClass,
  badge,
  isOffline = false,
}: PlayerLaneProps) {
  const pairPercent =
    player.totalPairs > 0 ? Math.round((player.matchedPairs / player.totalPairs) * 100) : 0

  return (
    <div className="rounded-2xl border-2 border-slate-900/20 dark:border-red-500/25 bg-amber-50/70 dark:bg-slate-900/70 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShinobiAvatar avatar={player.avatar} size="sm" />
          <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${badgeClass}`}>
            {badge}
          </span>
          <span className="font-black text-sm text-slate-900 dark:text-white truncate">
            {player.name}
          </span>
          {isOffline && (
            <WifiOff className="h-3.5 w-3.5 text-red-500 shrink-0" aria-label="Offline" />
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="rounded-md bg-amber-200/90 dark:bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-black text-slate-900 dark:text-amber-300 tabular-nums">
            {player.score} pts
          </span>
          <span className="text-xs font-black text-slate-700 dark:text-slate-200">
            {player.finishedAllLevels
              ? 'HOKAGE!'
              : `LV ${player.currentLevel}/4 · ${player.matchedPairs}/${player.totalPairs}`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {MULTIPLAYER_RACE_LEVELS.map((lvl) => {
          const isCleared = player.finishedAllLevels || player.currentLevel > lvl.level
          const isCurrent = !player.finishedAllLevels && player.currentLevel === lvl.level

          return (
            <div key={lvl.level} className="space-y-1">
              <div className="h-2.5 rounded-full border border-slate-900/30 dark:border-white/20 bg-white dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${fillClass}`}
                  style={{
                    width: isCleared ? '100%' : isCurrent ? `${Math.max(pairPercent, 8)}%` : '0%',
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-black text-slate-600 dark:text-slate-300">
                <span>{lvl.jpLabel}</span>
                {lvl.level === 4 && <Crown className="h-3 w-3 text-amber-500" />}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
