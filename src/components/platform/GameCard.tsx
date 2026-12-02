import { motion } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'
import { useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface GameCardProps {
  indexLabel: string
  jpStamp: string
  title: string
  subtitle: string
  description: string
  features: string[]
  ctaLabel: string
  to: string
  accent: 'crimson' | 'gold'
  artwork: ReactNode
  statLabel: string
  statValue: string
}

export function GameCard({
  indexLabel,
  jpStamp,
  title,
  subtitle,
  description,
  features,
  ctaLabel,
  to,
  accent,
  artwork,
  statLabel,
  statValue,
}: GameCardProps) {
  const isCrimson = accent === 'crimson'
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  })

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setSpot({ x, y, active: true })
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      whileHover={{ y: -6 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setSpot((prev) => ({ ...prev, active: false }))}
      className="group relative flex flex-col justify-between border-2 border-slate-950 dark:border-white/20 hover:border-orange-500 dark:hover:border-amber-400 bg-white/92 dark:bg-[#140d1c]/92 backdrop-blur-md shadow-[6px_6px_0px_#0f172a] hover:shadow-[9px_9px_0px_#0f172a] dark:shadow-[0_18px_40px_-14px_rgba(220,38,38,0.35)] dark:hover:shadow-[0_24px_54px_-12px_rgba(249,115,22,0.5)] overflow-hidden transition-all"
    >
      {/* Interactive Cursor-Tracking Chakra Spotlight Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: isCrimson
            ? `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(239,68,68,0.16), transparent 62%)`
            : `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(251,191,36,0.18), transparent 62%)`,
        }}
      />

      {/* Top Sharp Accent Strip */}
      <div
        className={`h-1.5 w-full ${
          isCrimson
            ? 'bg-gradient-to-r from-orange-500 via-red-600 to-rose-700'
            : 'bg-gradient-to-r from-amber-400 via-orange-500 to-red-600'
        }`}
      />

      {/* Distinct Illustrated Visual Header */}
      <Link
        to={to}
        tabIndex={-1}
        aria-hidden="true"
        className={`relative block h-44 sm:h-48 overflow-hidden border-b-2 border-slate-900/15 dark:border-white/12 ${
          isCrimson
            ? 'bg-gradient-to-br from-[#230b14] via-[#170a1c] to-[#0d0814]'
            : 'bg-gradient-to-br from-[#1f1608] via-[#1a0c12] to-[#0b0a14]'
        }`}
      >
        {artwork}

        {/* Diagonal Katana Light-Sweep on Hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 translate-x-0 group-hover:translate-x-[420%] transition-transform duration-700 ease-out"
        />

        {/* Top-left Game Index + Hanko Stamp */}
        <div className="absolute top-3.5 left-4 flex items-center gap-2 z-10">
          <span className="font-mono text-[11px] font-bold tracking-[0.22em] text-amber-300 bg-black/75 border border-white/15 px-2 py-0.5">
            GAME {indexLabel}
          </span>
          <span className="border border-red-500 bg-red-600/25 text-red-200 font-black text-[11px] px-2 py-0.5 tracking-widest">
            {jpStamp}
          </span>
        </div>

        {/* Bottom-right Live Personal Best Telemetry */}
        <div className="absolute bottom-3 right-4 z-10 bg-black/80 border border-white/15 px-2.5 py-1 text-right">
          <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
            {statLabel}
          </span>
          <span
            className={`font-naruto text-xl leading-none tabular-nums ${
              isCrimson ? 'text-orange-400' : 'text-amber-300'
            }`}
          >
            {statValue}
          </span>
        </div>
      </Link>

      {/* Body Content */}
      <div className="relative z-10 p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
        <div className="space-y-4">
          <div>
            <p
              className={`font-mono text-[10px] font-bold uppercase tracking-[0.22em] ${
                isCrimson
                  ? 'text-red-600 dark:text-orange-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {subtitle}
            </p>
            <h2 className="font-naruto text-4xl sm:text-5xl text-slate-950 dark:text-white leading-none mt-1 tracking-wide">
              {title}
            </h2>
          </div>

          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
            {description}
          </p>

          {/* Clean Feature Grid */}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-slate-900/12 dark:border-white/10">
            {features.map((feat) => (
              <li
                key={feat}
                className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                <Check
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isCrimson ? 'text-orange-500' : 'text-amber-500 dark:text-amber-400'
                  }`}
                />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Sharp Arcade Launch Button */}
        <Link
          to={to}
          className={`w-full border-2 border-slate-950 dark:border-amber-300/60 flex items-stretch justify-between transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-orange-500 ${
            isCrimson
              ? 'bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-amber-500 text-white shadow-[4px_4px_0px_#0f172a] dark:shadow-[4px_4px_0px_#450a0a]'
              : 'bg-amber-400 hover:bg-orange-400 text-slate-950 shadow-[4px_4px_0px_#0f172a] dark:shadow-[4px_4px_0px_#78350f]'
          }`}
        >
          <span className="px-5 py-3.5 font-naruto text-2xl tracking-widest leading-none flex items-center">
            {ctaLabel}
          </span>
          <span className="px-4 bg-slate-950 text-white flex items-center justify-center group-hover:px-5 transition-all">
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </div>
    </motion.article>
  )
}
