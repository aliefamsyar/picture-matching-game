import { motion } from 'framer-motion'
import { ArrowLeft, Crosshair, Moon, Music, Sun, Trophy, Users, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ShinobiAvatar } from '../components/ShinobiAvatar'
import { usePlatform } from '../context/PlatformContext'
import { ReflexLeaderboard } from '../games/shinobi-reflex/components/ReflexLeaderboard'
import { ReflexMultiplayerArena } from '../games/shinobi-reflex/components/ReflexMultiplayerArena'
import { ReflexSoloArena } from '../games/shinobi-reflex/components/ReflexSoloArena'
import type {
  ReflexDifficulty,
  ReflexLeaderboardCategory,
} from '../games/shinobi-reflex/types/reflex'

type ReflexTab = 'solo' | 'multiplayer' | 'leaderboard'

function sanitizeInviteCode(raw: string | null): string | null {
  if (!raw) return null
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  return clean.length >= 4 ? clean : null
}

export function ShinobiReflexPage() {
  const [searchParams] = useSearchParams()
  const inviteCode = sanitizeInviteCode(searchParams.get('room'))
  const { isDark, isBgmOn, avatar, toggleTheme, toggleBgm } = usePlatform()

  const [tab, setTab] = useState<ReflexTab>(inviteCode ? 'multiplayer' : 'solo')
  const [difficulty, setDifficulty] = useState<ReflexDifficulty>('medium')
  const [boardCategory, setBoardCategory] = useState<ReflexLeaderboardCategory>('medium')

  useEffect(() => {
    if (inviteCode) setTab('multiplayer')
  }, [inviteCode])

  const handleOpenLeaderboard = (cat: ReflexLeaderboardCategory) => {
    setBoardCategory(cat)
    setTab('leaderboard')
  }

  const handlePlayFromBoard = (cat: ReflexLeaderboardCategory) => {
    if (cat === 'multiplayer') {
      setTab('multiplayer')
      return
    }
    setDifficulty(cat)
    setTab('solo')
  }

  return (
    <div className="min-h-screen w-full relative pb-20">
      {/* Consistent Floating Bottom-Left Return Pill */}
      <Link
        to="/"
        aria-label="Back to SHINOBI BRAIN Home"
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-1.5 border-2 border-slate-950 dark:border-cyan-400/60 bg-amber-50/95 dark:bg-[#120e1f]/95 backdrop-blur-md px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-950 dark:text-cyan-300 shadow-[3px_3px_0px_#0f172a] hover:bg-cyan-400 hover:text-slate-950 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>SHINOBI BRAIN</span>
      </Link>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* Compact Header */}
        <header className="border-b-2 border-slate-900 dark:border-white/15 pb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-block bg-cyan-400 text-slate-950 font-mono text-[10px] font-black uppercase tracking-[0.2em] px-2 py-0.5">
              反応戦 · REFLEX DOJO
            </span>
            <h1 className="font-naruto text-5xl sm:text-6xl text-slate-950 dark:text-white leading-none tracking-wider mt-1">
              SHINOBI <span className="text-cyan-500 dark:text-cyan-400">REFLEX</span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleBgm}
              aria-label="Toggle music"
              className={`inline-flex h-9 w-9 items-center justify-center border-2 cursor-pointer ${
                isBgmOn
                  ? 'border-slate-950 bg-cyan-400 text-slate-950'
                  : 'border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/5 text-slate-700 dark:text-slate-300'
              }`}
            >
              {isBgmOn ? <Music className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center border-2 border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/5 text-slate-800 dark:text-amber-300 cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <ShinobiAvatar avatar={avatar} size="sm" sharp />
          </div>
        </header>

        {/* Slash-Underlined Mode Tabs */}
        <div
          role="tablist"
          aria-label="Shinobi Reflex modes"
          className="flex flex-wrap items-center gap-6 sm:gap-9 border-b border-slate-900/15 dark:border-white/12"
        >
          {(
            [
              { id: 'solo', num: '01', label: 'SOLO STRIKE', icon: Crosshair, color: 'bg-cyan-400' },
              { id: 'multiplayer', num: '02', label: '2–6P DUEL', icon: Users, color: 'bg-orange-500' },
              { id: 'leaderboard', num: '03', label: 'LEADERBOARD', icon: Trophy, color: 'bg-amber-400' },
            ] as const
          ).map((item) => {
            const active = tab === item.id
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`relative pb-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span className="block font-mono text-[10px] font-bold tracking-[0.2em] text-cyan-600 dark:text-cyan-400">
                  {item.num}
                </span>
                <span className="inline-flex items-center gap-1.5 font-naruto text-2xl sm:text-3xl tracking-wider leading-none">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {active && (
                  <motion.span
                    layoutId="reflex-tab-underline"
                    className={`absolute left-0 right-0 -bottom-[1px] h-1 ${item.color}`}
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* Active View */}
        {tab === 'solo' && (
          <ReflexSoloArena
            difficulty={difficulty}
            onChangeDifficulty={setDifficulty}
            onOpenLeaderboard={handleOpenLeaderboard}
          />
        )}

        {tab === 'multiplayer' && (
          <ReflexMultiplayerArena
            initialRoomCode={inviteCode}
            onOpenLeaderboard={handleOpenLeaderboard}
          />
        )}

        {tab === 'leaderboard' && (
          <ReflexLeaderboard
            initialCategory={boardCategory}
            onPlayCategory={handlePlayFromBoard}
          />
        )}
      </div>
    </div>
  )
}
