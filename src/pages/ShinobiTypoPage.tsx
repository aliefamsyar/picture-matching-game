import { ArrowLeft, Keyboard } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Navbar } from '../components/platform/Navbar'

export function ShinobiTypoPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center justify-center text-center space-y-6">
        <span className="inline-flex items-center gap-2 border-2 border-red-600 text-red-600 dark:text-amber-400 dark:border-amber-400 px-3 py-1 font-mono text-xs font-bold uppercase tracking-[0.2em]">
          <Keyboard className="h-4 w-4" />
          速打戦 · PHASE 4 INCOMING
        </span>

        <h1 className="font-naruto text-5xl sm:text-7xl text-slate-950 dark:text-white leading-none">
          SHINOBI <span className="text-amber-500">TYPO</span>
        </h1>

        <p className="text-sm sm:text-base font-medium text-slate-600 dark:text-slate-300 max-w-lg">
          The typing arena shell is connected to SHINOBI BRAIN routing. Single-player typing engine
          arrives in Phase 4, followed by 2–4 player live multiplayer races in Phase 5.
        </p>

        <Link
          to="/"
          className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-6 py-3 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>BACK TO SHINOBI BRAIN</span>
        </Link>
      </div>
    </div>
  )
}
