import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface GameCardProps {
  indexLabel: string
  jpStamp: string
  title: string
  description: string
  tags: string[]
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
  description,
  tags,
  ctaLabel,
  to,
  accent,
  artwork,
  statLabel,
  statValue,
}: GameCardProps) {
  const isCrimson = accent === 'crimson'

  // Pure CSS-variable cursor spotlight — ZERO React re-renders on mousemove
  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      onMouseMove={handleMouseMove}
      className="group relative flex flex-col justify-between border-2 border-slate-950 dark:border-white/20 hover:border-orange-500 dark:hover:border-amber-400 bg-white/92 dark:bg-[#140d1c]/92 backdrop-blur-md shadow-[6px_6px_0px_#0f172a] hover:-translate-y-1.5 hover:shadow-[9px_9px_0px_#0f172a] dark:shadow-[0_18px_40px_-14px_rgba(220,38,38,0.35)] overflow-hidden transition-all duration-200 will-change-transform"
    >
      {/* Zero-Rerender GPU Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: isCrimson
            ? 'radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(239,68,68,0.16), transparent 62%)'
            : 'radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(251,191,36,0.18), transparent 62%)',
        }}
      />

      <div
        className={`h-1.5 w-full ${
          isCrimson
            ? 'bg-gradient-to-r from-orange-500 via-red-600 to-rose-700'
            : 'bg-gradient-to-r from-amber-400 via-orange-500 to-red-600'
        }`}
      />

      {/* Illustrated Visual Stage */}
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

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 translate-x-0 group-hover:translate-x-[420%] transition-transform duration-700 ease-out"
        />

        <div className="absolute top-3.5 left-4 flex items-center gap-2 z-10">
          <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-amber-300 bg-black/75 border border-white/15 px-2 py-0.5">
            {indexLabel}
          </span>
          <span className="border border-red-500 bg-red-600/25 text-red-200 font-black text-[11px] px-2 py-0.5">
            {jpStamp}
          </span>
        </div>

        <div className="absolute bottom-3 right-4 z-10 bg-black/80 border border-white/15 px-2.5 py-1 text-right">
          <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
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

      {/* Clean Minimal Body */}
      <div className="relative z-10 p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <h2 className="font-naruto text-4xl sm:text-5xl text-slate-950 dark:text-white leading-none tracking-wide">
            {title}
          </h2>

          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
            {description}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {tags.map((tag) => (
              <span
                key={tag}
                className="font-mono text-[10px] font-bold uppercase tracking-wider border border-slate-900/15 dark:border-white/15 bg-slate-900/[0.04] dark:bg-white/[0.04] px-2 py-0.5 text-slate-700 dark:text-slate-200"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <Link
          to={to}
          className={`w-full border-2 border-slate-950 dark:border-amber-300/60 flex items-stretch justify-between transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-orange-500 ${
            isCrimson
              ? 'bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-amber-500 text-white shadow-[4px_4px_0px_#0f172a] dark:shadow-[4px_4px_0px_#450a0a]'
              : 'bg-amber-400 hover:bg-orange-400 text-slate-950 shadow-[4px_4px_0px_#0f172a] dark:shadow-[4px_4px_0px_#78350f]'
          }`}
        >
          <span className="px-5 py-3 font-naruto text-2xl tracking-widest leading-none flex items-center">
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
