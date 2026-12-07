import { motion } from 'framer-motion'
import { ArrowLeft, Flame, Moon, Music, ScrollText, Sun, Swords, Trophy, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ShinobiAvatar } from '../components/ShinobiAvatar'
import { usePlatform } from '../context/PlatformContext'
import { SagaLeaderboard } from '../games/shinobi-saga/components/SagaLeaderboard'
import { SagaMissionHub } from '../games/shinobi-saga/components/SagaMissionHub'
import { SagaPvpArena } from '../games/shinobi-saga/components/SagaPvpArena'
import { SagaTowerArena } from '../games/shinobi-saga/components/SagaTowerArena'
import type { SagaLeaderboardCategory } from '../games/shinobi-saga/types/saga'

type SagaTab = 'missions' | 'tower' | 'pvp' | 'leaderboard'

function sanitizeInviteCode(raw: string | null): string | null {
  if (!raw) return null
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  return clean.length >= 4 ? clean : null
}

export function ShinobiSagaPage() {
  const [searchParams] = useSearchParams()
  const inviteCode = sanitizeInviteCode(searchParams.get('room'))
  const { isDark, isBgmOn, avatar, toggleTheme, toggleBgm } = usePlatform()

  const [tab, setTab] = useState<SagaTab>(inviteCode ? 'pvp' : 'missions')
  const [boardCategory, setBoardCategory] = useState<SagaLeaderboardCategory>('power')

  useEffect(() => {
    if (inviteCode) setTab('pvp')
  }, [inviteCode])

  const handleOpenLeaderboard = (cat: SagaLeaderboardCategory) => {
    setBoardCategory(cat)
    setTab('leaderboard')
  }

  return (
    <div className="min-h-screen w-full relative pb-20">
      {/* Cloud-Pill Floating Bottom-Left Return Button */}
      <Link
        to="/"
        aria-label="Back to SHINOBI BRAIN Home"
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-1.5 rounded-full border-2 border-slate-950 dark:border-amber-400/60 bg-amber-50/95 dark:bg-[#130d1e]/95 backdrop-blur-md px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-950 dark:text-amber-300 shadow-[3px_3px_0px_#0f172a] hover:bg-orange-500 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>SHINOBI BRAIN</span>
      </Link>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {/* Compact Ninja Saga Masthead */}
        <header className="border-b-2 border-slate-900 dark:border-white/15 pb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-gradient-to-r from-red-600 to-orange-500 text-white font-mono text-[10px] font-black uppercase tracking-[0.2em] px-3 py-0.5">
              忍伝戦 · TURN-BASED RPG
            </span>
            <h1 className="font-naruto text-5xl sm:text-6xl text-slate-950 dark:text-white leading-none tracking-wider mt-1">
              SHINOBI <span className="text-orange-500 dark:text-amber-400">SAGA</span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleBgm}
              aria-label="Toggle music"
              className={`inline-flex h-9 w-9 rounded-full items-center justify-center border-2 cursor-pointer ${
                isBgmOn
                  ? 'border-slate-950 bg-orange-500 text-white'
                  : 'border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/5 text-slate-700 dark:text-slate-300'
              }`}
            >
              {isBgmOn ? <Music className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 rounded-full items-center justify-center border-2 border-slate-900/20 dark:border-white/20 bg-white/80 dark:bg-white/5 text-slate-800 dark:text-amber-300 cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <ShinobiAvatar avatar={avatar} size="sm" />
          </div>
        </header>

        {/* Slash-Underlined Mode Tabs */}
        <div
          role="tablist"
          aria-label="Shinobi Saga modes"
          className="flex flex-wrap items-center gap-6 sm:gap-8 border-b border-slate-900/15 dark:border-white/12"
        >
          {(
            [
              { id: 'missions', num: '01', label: 'MISSIONS', icon: ScrollText, color: 'bg-orange-500' },
              { id: 'tower', num: '02', label: 'TOWER', icon: Flame, color: 'bg-fuchsia-500' },
              { id: 'pvp', num: '03', label: '1V1 PVP', icon: Swords, color: 'bg-red-600' },
              { id: 'leaderboard', num: '04', label: 'LEADERBOARD', icon: Trophy, color: 'bg-amber-400' },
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
                <span className="block font-mono text-[10px] font-bold tracking-[0.2em] text-orange-500">
                  {item.num}
                </span>
                <span className="inline-flex items-center gap-1.5 font-naruto text-2xl sm:text-3xl tracking-wider leading-none">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {active && (
                  <motion.span
                    layoutId="saga-tab-underline"
                    className={`absolute left-0 right-0 -bottom-[1px] h-1 rounded-full ${item.color}`}
                  />
                )}
              </button>
            )
          })}
        </div>

        {tab === 'missions' && <SagaMissionHub onOpenLeaderboard={handleOpenLeaderboard} />}

        {tab === 'tower' && <SagaTowerArena onOpenLeaderboard={handleOpenLeaderboard} />}

        {tab === 'pvp' && (
          <SagaPvpArena
            initialRoomCode={inviteCode}
            onOpenLeaderboard={handleOpenLeaderboard}
          />
        )}

        {tab === 'leaderboard' && (
          <SagaLeaderboard
            initialCategory={boardCategory}
            onJumpPlay={(cat) => setTab(cat === 'pvp' ? 'pvp' : 'missions')}
          />
        )}
      </div>
    </div>
  )
}
