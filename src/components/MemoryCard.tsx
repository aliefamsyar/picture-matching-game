import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import type { CardItem } from '../types/game'
import { AnimeCardArt } from './AnimeCardArt'

interface MemoryCardProps {
  card: CardItem
  onSelect?: (cardId: string) => void
  disabled?: boolean
  compact?: boolean
}

export function MemoryCard({
  card,
  onSelect,
  disabled = false,
  compact = false,
}: MemoryCardProps) {
  const isRevealed = card.isFlipped || card.isMatched

  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={
        card.isMatched
          ? { opacity: 1, scale: [1, 1.07, 1] }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: 0.28 }}
      onClick={() => onSelect?.(card.id)}
      disabled={disabled || isRevealed}
      aria-label={isRevealed ? `${card.label} anime card` : 'Hidden anime card'}
      aria-pressed={isRevealed}
      className="group relative aspect-square w-full perspective-1000 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 rounded-2xl cursor-pointer disabled:cursor-default select-none"
    >
      <div
        className={`relative h-full w-full preserve-3d transition-transform duration-500 ease-out ${
          isRevealed ? 'rotate-y-180' : 'group-hover:-translate-y-1 group-active:scale-95'
        }`}
      >
        {/* Anime Card Back (Magical Crest) */}
        <div
          className={`absolute inset-0 backface-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-fuchsia-600 to-violet-700 dark:from-[#261a58] dark:via-[#4a1d7a] dark:to-[#1b1240] border-2 border-slate-900 dark:border-fuchsia-400/50 shadow-[3px_3px_0px_rgba(15,23,42,0.85)] dark:shadow-[0_4px_14px_rgba(217,70,239,0.28)] group-hover:shadow-[4px_4px_0px_rgba(15,23,42,0.95)] dark:group-hover:shadow-[0_6px_20px_rgba(236,72,153,0.45)] flex items-center justify-center overflow-hidden transition-shadow ${
            compact ? 'p-1.5' : 'p-2'
          }`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_18%,rgba(255,255,255,0.28),transparent_52%)]" />
          <div className="relative h-full w-full rounded-xl border border-white/30 bg-white/10 flex items-center justify-center">
            <svg
              viewBox="0 0 64 64"
              className={`${
                compact ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-10 h-10 sm:w-12 sm:h-12'
              } text-amber-200 drop-shadow group-hover:scale-110 transition-transform duration-200`}
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" opacity="0.75" />
              <circle cx="32" cy="32" r="14" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.6" />
              <path
                d="M32 10 L36.5 27.5 L54 32 L36.5 36.5 L32 54 L27.5 36.5 L10 32 L27.5 27.5 Z"
                fill="currentColor"
                opacity="0.92"
              />
              <circle cx="32" cy="32" r="4" fill="#ffffff" />
            </svg>
          </div>
        </div>

        {/* Anime Card Front */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-gradient-to-br ${
            card.gradientClass
          } border-2 border-slate-900 dark:border-white/40 shadow-[3px_3px_0px_rgba(15,23,42,0.85)] dark:shadow-lg flex flex-col items-center justify-center overflow-hidden ${
            card.isMatched
              ? `ring-3 ${card.ringClass} ring-offset-2 ring-offset-rose-50 dark:ring-offset-[#0d0a1f]`
              : ''
          } ${compact ? 'p-1 gap-0.5' : 'p-1.5 sm:p-2 gap-1'}`}
        >
          <div className="absolute -top-6 -left-6 h-16 w-28 rotate-[-28deg] bg-white/25 pointer-events-none" />

          {!compact && (
            <span className="absolute top-1.5 left-1.5 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[9px] font-black text-white leading-none">
              {card.jpLabel}
            </span>
          )}

          {card.isMatched && (
            <motion.span
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }}
              className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-emerald-400 border-2 border-slate-900 text-slate-900 flex items-center justify-center shadow-sm"
              aria-label="Matched"
            >
              <Check className="h-3 w-3 stroke-[3.2]" />
            </motion.span>
          )}

          <AnimeCardArt
            artId={card.artId}
            className={`relative z-10 drop-shadow-[0_2px_2px_rgba(15,23,42,0.35)] ${
              compact
                ? 'w-7 h-7 sm:w-9 sm:h-9'
                : 'w-10 h-10 sm:w-12 sm:h-12'
            }`}
          />

          <span
            className={`relative z-10 font-black uppercase tracking-wider text-white drop-shadow-[0_1.5px_0_rgba(15,23,42,0.85)] ${
              compact
                ? 'text-[9px] sm:text-[10px] leading-none'
                : 'text-[10px] sm:text-xs leading-none'
            }`}
          >
            {card.label}
          </span>
        </div>
      </div>
    </motion.button>
  )
}
