import { motion, useScroll, useSpring } from 'framer-motion'
import { ArrowLeft, Keyboard, Trophy, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SakuraAmbientOverlay } from '../components/platform/SakuraAmbientOverlay'
import { usePlatform } from '../context/PlatformContext'
import { MultiplayerArena } from '../games/shinobi-typo/components/MultiplayerArena'
import { SinglePlayerArena } from '../games/shinobi-typo/components/SinglePlayerArena'
import { TypoKineticMarquee } from '../games/shinobi-typo/components/TypoKineticMarquee'
import { TypoLeaderboard } from '../games/shinobi-typo/components/TypoLeaderboard'
import { TypoScrollHero } from '../games/shinobi-typo/components/TypoScrollHero'
import { TypoScrollShowcase } from '../games/shinobi-typo/components/TypoScrollShowcase'
import type { TypoLeaderboardCategory } from '../games/shinobi-typo/utils/typoLeaderboard'

type TypoMode = 'single' | 'multiplayer' | 'leaderboard'

function sanitizeInviteCode(raw: string | null): string | null {
  if (!raw) return null
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  return clean.length >= 4 ? clean : null
}

export function ShinobiTypoPage() {
  const { isDark, isBgmOn, toggleTheme, toggleBgm } = usePlatform()
  const [searchParams, setSearchParams] = useSearchParams()
  const inviteCode = sanitizeInviteCode(searchParams.get('room'))
  const [mode, setMode] = useState<TypoMode>(inviteCode ? 'multiplayer' : 'single')
  const [soloVariant, setSoloVariant] = useState<'scroll' | 'seals'>('scroll')
  const [boardCategory, setBoardCategory] = useState<TypoLeaderboardCategory>('easy')
  const [soloFocusId, setSoloFocusId] = useState(0)
  const arenaRef = useRef<HTMLDivElement | null>(null)

  const { scrollYProgress } = useScroll()
  const topProgressScale = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  })

  const scrollToArena = useCallback(() => {
    arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  useEffect(() => {
    if (inviteCode) {
      setMode('multiplayer')
      window.setTimeout(() => {
        arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 80)
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }, [inviteCode])

  const handleClearRoomParam = () => {
    if (searchParams.has('room')) {
      setSearchParams({}, { replace: true })
    }
  }

  const handleOpenLeaderboard = (cat: TypoLeaderboardCategory) => {
    setBoardCategory(cat)
    setMode('leaderboard')
  }

  const handleJumpPlayFromBoard = (cat: TypoLeaderboardCategory) => {
    if (cat === 'multiplayer') {
      setMode('multiplayer')
    } else if (cat === 'seals') {
      setSoloVariant('seals')
      setMode('single')
      setSoloFocusId((n) => n + 1)
    } else {
      setSoloVariant('scroll')
      setMode('single')
      setSoloFocusId((n) => n + 1)
    }
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <SakuraAmbientOverlay />
      <motion.div
        style={{ scaleX: topProgressScale }}
        className="fixed top-0 left-0 right-0 z-50 h-1.5 origin-left bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 shadow-[0_0_12px_rgba(220,38,38,0.8)]"
      />

      {/* Cloud-Pill Floating Return Button */}
      <Link
        to="/"
        aria-label="Back to SHINOBI BRAIN Home"
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-1.5 rounded-full border-2 border-slate-950 dark:border-amber-400/60 bg-amber-50/95 dark:bg-[#140d1c]/95 backdrop-blur-md px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-950 dark:text-amber-300 shadow-[3px_3px_0px_#0f172a] hover:bg-orange-500 hover:text-white dark:hover:bg-red-600 dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>SHINOBI BRAIN</span>
      </Link>

      {/* 1. Full-Viewport 100vh Scroll-Triggered Live Motion Hero */}
      <TypoScrollHero
        isDark={isDark}
        isBgmOn={isBgmOn}
        onToggleTheme={toggleTheme}
        onToggleBgm={toggleBgm}
        onJumpSolo={() => {
          setMode('single')
          scrollToArena()
          setSoloFocusId((n) => n + 1)
        }}
        onJumpMultiplayer={() => {
          setMode('multiplayer')
          scrollToArena()
        }}
      />

      {/* 2. Opposing Scroll-Velocity Kinetic Marquee */}
      <TypoKineticMarquee />

      {/* 3. Scroll-Fanned Feature Deck & Editorial Chapters */}
      <TypoScrollShowcase />

      {/* 4. Interactive Shinobi Typo Arena (Single Player, 2–6P Multiplayer & Leaderboard) */}
      <div
        id="typo-arena"
        ref={arenaRef}
        className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-8 scroll-mt-6"
      >
        <header className="border-b-2 border-slate-900 dark:border-white/15 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-red-600 dark:text-amber-400">
              速打戦 // SHINOBI SPEED TYPING ARENA
            </p>
            <h2 className="font-naruto text-5xl sm:text-6xl text-slate-950 dark:text-white leading-[0.95] mt-1">
              SHINOBI <span className="text-orange-500 dark:text-amber-400">TYPO</span>
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Shinobi Typo Game Mode"
            className="flex flex-wrap items-center gap-6 sm:gap-8 border-t md:border-t-0 border-slate-900/15 dark:border-white/10 pt-3 md:pt-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'single'}
              onClick={() => setMode('single')}
              className={`relative pb-2.5 text-left transition-colors cursor-pointer ${
                mode === 'single'
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-1 font-mono text-[10px] font-bold tracking-[0.2em] text-orange-500">
                <Keyboard className="h-3 w-3" />
                01
              </span>
              <span className="font-naruto text-2xl sm:text-3xl tracking-wider leading-none">
                SINGLE PLAYER
              </span>
              {mode === 'single' && (
                <motion.span
                  layoutId="typo-mode-underline"
                  className="absolute left-0 right-0 -bottom-[2px] h-1 rounded-full bg-orange-500"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'multiplayer'}
              onClick={() => setMode('multiplayer')}
              className={`relative pb-2.5 text-left transition-colors cursor-pointer ${
                mode === 'multiplayer'
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-1 font-mono text-[10px] font-bold tracking-[0.2em] text-red-500">
                <Users className="h-3 w-3" />
                02
              </span>
              <span className="font-naruto text-2xl sm:text-3xl tracking-wider leading-none">
                MULTIPLAYER (2–6P)
              </span>
              {mode === 'multiplayer' && (
                <motion.span
                  layoutId="typo-mode-underline"
                  className="absolute left-0 right-0 -bottom-[2px] h-1 rounded-full bg-red-600"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'leaderboard'}
              onClick={() => setMode('leaderboard')}
              className={`relative pb-2.5 text-left transition-colors cursor-pointer ${
                mode === 'leaderboard'
                  ? 'text-slate-950 dark:text-white'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-1 font-mono text-[10px] font-bold tracking-[0.2em] text-amber-500">
                <Trophy className="h-3 w-3" />
                03
              </span>
              <span className="font-naruto text-2xl sm:text-3xl tracking-wider leading-none">
                LEADERBOARD
              </span>
              {mode === 'leaderboard' && (
                <motion.span
                  layoutId="typo-mode-underline"
                  className="absolute left-0 right-0 -bottom-[2px] h-1 rounded-full bg-amber-400"
                />
              )}
            </button>
          </div>
        </header>

        {mode === 'single' ? (
          <SinglePlayerArena
            focusRequestId={soloFocusId}
            initialModeVariant={soloVariant}
            onOpenLeaderboard={handleOpenLeaderboard}
          />
        ) : mode === 'multiplayer' ? (
          <MultiplayerArena
            initialRoomCode={inviteCode}
            onClearRoomParam={handleClearRoomParam}
          />
        ) : (
          <TypoLeaderboard
            initialCategory={boardCategory}
            onJumpPlay={handleJumpPlayFromBoard}
          />
        )}
      </div>
    </div>
  )
}
