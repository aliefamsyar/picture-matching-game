import { motion } from 'framer-motion'
import { Keyboard, Users } from 'lucide-react'
import { useState } from 'react'
import { Navbar } from '../components/platform/Navbar'
import { SinglePlayerArena } from '../games/shinobi-typo/components/SinglePlayerArena'

type TypoMode = 'single' | 'multiplayer'

export function ShinobiTypoPage() {
  const [mode, setMode] = useState<TypoMode>('single')

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-8">
        {/* Editorial Shinobi Typo Masthead + Slash-Underlined Mode Switcher */}
        <header className="border-b-2 border-slate-900 dark:border-white/15 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-red-600 dark:text-amber-400">
              速打戦 // SHINOBI SPEED TYPING ARENA
            </p>
            <h1 className="font-naruto text-5xl sm:text-6xl text-slate-950 dark:text-white leading-[0.95] mt-1">
              SHINOBI <span className="text-orange-500 dark:text-amber-400">TYPO</span>
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="Shinobi Typo Game Mode"
            className="flex items-center gap-7 sm:gap-9 border-t md:border-t-0 border-slate-900/15 dark:border-white/10 pt-3 md:pt-0"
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
                  className="absolute left-0 right-0 -bottom-[2px] h-1 bg-orange-500"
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
                MULTIPLAYER (2–4P)
              </span>
              {mode === 'multiplayer' && (
                <motion.span
                  layoutId="typo-mode-underline"
                  className="absolute left-0 right-0 -bottom-[2px] h-1 bg-red-600"
                />
              )}
            </button>
          </div>
        </header>

        {mode === 'single' ? (
          <SinglePlayerArena />
        ) : (
          <section className="border-2 border-slate-950 dark:border-white/15 bg-white/85 dark:bg-[#140d1c]/90 p-8 sm:p-10 text-center space-y-4">
            <span className="inline-block border-2 border-red-600 text-red-600 dark:text-amber-400 dark:border-amber-400 px-3 py-1 font-mono text-xs font-bold uppercase tracking-[0.2em]">
              PHASE 5 · LIVE 2–4 PLAYER ROOMS
            </span>
            <h2 className="font-naruto text-4xl sm:text-5xl text-slate-950 dark:text-white leading-none">
              MULTIPLAYER TYPING ARENA COMING IN PHASE 5
            </h2>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
              Private room codes, up to 4 real shinobi racers, server-authoritative WPM &amp;
              countdown validation, live 4-lane sprint tracks, and full disconnect/reconnect
              handling will unlock in Phase 5.
            </p>
            <button
              type="button"
              onClick={() => setMode('single')}
              className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-5 py-2.5 font-naruto text-xl tracking-wider cursor-pointer"
            >
              TRAIN IN SINGLE PLAYER NOW
            </button>
          </section>
        )}
      </div>
    </div>
  )
}
