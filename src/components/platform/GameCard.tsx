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
  accent: 'crimson' | 'gold' | 'cyan'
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
  const isCyan = accent === 'cyan'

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
      className="group relative pt-7 transition-transform duration-200 hover:-translate-y-1.5 will-change-transform"
    >
      {/* Seamless Billowing Top Cloud Crown (Zero Flat Seam Line Under Puffs!) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 420 52"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 left-7 right-7 w-[calc(100%-3.5rem)] h-10 z-20 overflow-visible"
      >
        <defs>
          <linearGradient id={`cloudRim-${indexLabel}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isCyan ? '#22d3ee' : isCrimson ? '#f97316' : '#fbbf24'} />
            <stop offset="50%" stopColor={isCyan ? '#38bdf8' : isCrimson ? '#ef4444' : '#f97316'} />
            <stop offset="100%" stopColor={isCyan ? '#818cf8' : isCrimson ? '#e11d48' : '#ef4444'} />
          </linearGradient>
        </defs>
        {/* Solid fill merging down into artwork header */}
        <path
          d="M12 52 C12 28 44 16 78 26 C98 4 154 2 186 20 C214 2 272 2 298 22 C328 6 378 14 392 34 C406 30 412 40 412 52 Z"
          fill={isCyan ? '#0b1826' : isCrimson ? '#210b15' : '#1e1409'}
        />
        {/* Open upper curved rim stroke ONLY (no flat bottom seam!) */}
        <path
          d="M14 48 C16 28 44 16 78 26 C98 4 154 2 186 20 C214 2 272 2 298 22 C328 6 378 14 392 34 C405 31 411 40 411 48"
          fill="none"
          stroke={`url(#cloudRim-${indexLabel})`}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>

      {/* Billowing Side Cloud Lobes Giving True Cumulus Silhouette */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-4 bottom-8 h-24 w-24 rounded-full bg-white/85 dark:bg-[#160e24]/92 border-2 border-slate-900/15 dark:border-amber-200/22 -z-10 shadow-lg"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 bottom-10 h-26 w-26 rounded-full bg-white/85 dark:bg-[#160e24]/92 border-2 border-slate-900/15 dark:border-amber-200/22 -z-10 shadow-lg"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-10 -bottom-3.5 h-14 w-28 rounded-full bg-white/82 dark:bg-[#160e24]/90 border-2 border-slate-900/12 dark:border-amber-200/20 -z-10"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-12 -bottom-3 h-12 w-24 rounded-full bg-white/82 dark:bg-[#160e24]/90 border-2 border-slate-900/12 dark:border-amber-200/20 -z-10"
      />

      {/* Main Sculpted Billowing Cloud Body */}
      <div
        className={`relative z-10 flex flex-col justify-between rounded-[3.2rem] border-2 border-slate-950/25 dark:border-amber-200/25 ${
          isCyan
            ? 'group-hover:border-cyan-400 dark:group-hover:border-cyan-300/75 shadow-[0_22px_48px_-14px_rgba(15,23,42,0.52)] dark:shadow-[0_22px_50px_-14px_rgba(34,211,238,0.36)]'
            : isCrimson
              ? 'group-hover:border-orange-500 dark:group-hover:border-red-400/70 shadow-[0_22px_48px_-14px_rgba(15,23,42,0.52)] dark:shadow-[0_22px_50px_-14px_rgba(220,38,38,0.45)]'
              : 'group-hover:border-amber-500 dark:group-hover:border-amber-300/75 shadow-[0_22px_48px_-14px_rgba(15,23,42,0.52)] dark:shadow-[0_22px_50px_-14px_rgba(245,158,11,0.38)]'
        } bg-white/88 dark:bg-[#160e24]/86 backdrop-blur-lg overflow-hidden transition-colors duration-200`}
      >
        {/* Zero-Rerender GPU Spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: isCyan
              ? 'radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(34,211,238,0.18), transparent 62%)'
              : isCrimson
                ? 'radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(239,68,68,0.16), transparent 62%)'
                : 'radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(251,191,36,0.18), transparent 62%)',
          }}
        />

        {/* Illustrated Visual Stage With Scalloped Cloud-Bank Bottom Wave */}
        <Link
          to={to}
          tabIndex={-1}
          aria-hidden="true"
          className={`relative block h-42 sm:h-46 overflow-hidden ${
            isCyan
              ? 'bg-gradient-to-br from-[#081b2a] via-[#0c1426] to-[#0b0a18]'
              : isCrimson
                ? 'bg-gradient-to-br from-[#230b14] via-[#170a1c] to-[#0d0814]'
                : 'bg-gradient-to-br from-[#1f1608] via-[#1a0c12] to-[#0b0a14]'
          }`}
        >
          {artwork}

          {/* Subtle Diagonal Sheen on Hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent -skew-x-12 translate-x-0 group-hover:translate-x-[420%] transition-transform duration-700 ease-out"
          />

          {/* Fluffy Pill Badges */}
          <div className="absolute top-4 left-6 flex items-center gap-2 z-30">
            <span className="rounded-full font-mono text-[10px] font-bold tracking-[0.18em] text-amber-300 bg-black/75 border border-white/20 px-2.5 py-0.5">
              {indexLabel}
            </span>
            <span className="rounded-full border border-red-400/70 bg-red-600/35 text-red-100 font-black text-[11px] px-2.5 py-0.5">
              {jpStamp}
            </span>
          </div>

          <div className="absolute bottom-6 right-5 z-10 rounded-full bg-black/80 border border-white/20 px-3.5 py-1 flex items-baseline gap-2">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400">
              {statLabel}
            </span>
            <span
              className={`font-naruto text-xl leading-none tabular-nums ${
                isCyan ? 'text-cyan-300' : isCrimson ? 'text-orange-400' : 'text-amber-300'
              }`}
            >
              {statValue}
            </span>
          </div>

          {/* Scalloped Anime Cloud-Wave Seam Merging Into Card Body */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 26"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -bottom-px left-0 w-full h-6 text-white/90 dark:text-[#160e24]"
          >
            <path
              d="M0 26 L0 16 C28 4 64 4 86 16 C112 2 162 2 192 15 C224 0 278 2 308 16 C336 4 384 4 420 15 L420 26 Z"
              fill="currentColor"
            />
          </svg>
        </Link>

        {/* Clean Billowing Body */}
        <div className="relative z-10 px-6 sm:px-7 pt-2 pb-6 flex-1 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <h2 className="font-naruto text-4xl sm:text-[2.75rem] text-slate-950 dark:text-white leading-none tracking-wide">
              {title}
            </h2>

            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
              {description}
            </p>

            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full font-mono text-[10px] font-bold uppercase tracking-wider border border-slate-900/15 dark:border-amber-200/20 bg-slate-900/[0.05] dark:bg-white/[0.06] px-3 py-0.5 text-slate-700 dark:text-slate-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Sculpted Pill-Cloud CTA Button */}
          <Link
            to={to}
            className={`w-full rounded-full border-2 border-slate-950/85 dark:border-amber-300/60 p-1.5 pl-6 flex items-center justify-between transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-orange-500 ${
              isCyan
                ? 'bg-gradient-to-r from-cyan-400 via-sky-400 to-teal-300 hover:brightness-105 text-slate-950 shadow-[0_10px_24px_-8px_rgba(34,211,238,0.65)]'
                : isCrimson
                  ? 'bg-gradient-to-r from-red-600 via-orange-500 to-amber-500 hover:brightness-110 text-white shadow-[0_10px_24px_-8px_rgba(220,38,38,0.7)]'
                  : 'bg-gradient-to-r from-amber-400 via-orange-400 to-amber-300 hover:brightness-105 text-slate-950 shadow-[0_10px_24px_-8px_rgba(245,158,11,0.65)]'
            }`}
          >
            <span className="font-naruto text-xl sm:text-2xl tracking-widest leading-none">
              {ctaLabel}
            </span>
            <span className="h-10 w-10 rounded-full bg-slate-950 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>
      </div>
    </motion.article>
  )
}
