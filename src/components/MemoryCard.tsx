import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { memo, useCallback, type PointerEvent } from 'react'
import type { CardItem } from '../types/game'
import { AnimeCardArt } from './AnimeCardArt'

interface MemoryCardProps {
  card: CardItem
  onSelect?: (cardId: string) => void
  disabled?: boolean
  compact?: boolean
  forceReveal?: boolean
  isPeeked?: boolean
}

export const MemoryCard = memo(function MemoryCard({
  card,
  onSelect,
  disabled = false,
  compact = false,
  forceReveal = false,
  isPeeked = false,
}: MemoryCardProps) {
  const isRevealed = forceReveal || isPeeked || card.isFlipped || card.isMatched

  const handlePointerMove = useCallback((e: PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rx = ((0.5 - py) * 12).toFixed(1)
    const ry = ((px - 0.5) * 12).toFixed(1)
    el.style.setProperty('--rx', `${rx}deg`)
    el.style.setProperty('--ry', `${ry}deg`)
    el.style.setProperty('--gx', `${Math.round(px * 100)}%`)
    el.style.setProperty('--gy', `${Math.round(py * 100)}%`)
  }, [])

  const handlePointerLeave = useCallback((e: PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
    el.style.setProperty('--gx', '50%')
    el.style.setProperty('--gy', '25%')
  }, [])

  return (
    <motion.button
      type="button"
      layout="position"
      initial={{ opacity: 0, scale: 0.85 }}
      animate={
        card.isMatched
          ? { opacity: 1, scale: [1, 1.07, 1] }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: 0.22 }}
      onClick={() => onSelect?.(card.id)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      disabled={disabled || isRevealed}
      aria-label={isRevealed ? `${card.label} shinobi card` : 'Hidden shinobi card'}
      aria-pressed={isRevealed}
      style={
        {
          '--rx': '0deg',
          '--ry': '0deg',
          '--gx': '50%',
          '--gy': '25%',
        } as React.CSSProperties
      }
      className="group relative aspect-square w-full perspective-1000 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-2xl cursor-pointer disabled:cursor-default select-none"
    >
      <div
        style={{
          transform: isRevealed
            ? 'rotateY(180deg) rotateX(var(--rx))'
            : 'rotateX(var(--rx)) rotateY(var(--ry))',
        }}
        className={`relative h-full w-full preserve-3d will-change-transform transition-transform duration-300 ease-out ${
          !isRevealed ? 'group-hover:-translate-y-1 group-active:scale-95' : ''
        }`}
      >
        {/* Naruto Shinobi Seal Card Back */}
        <div
          className={`absolute inset-0 backface-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-orange-600 to-red-600 dark:from-[#1f1024] dark:via-[#4a0e19] dark:to-[#180a12] border-2 border-slate-900 dark:border-red-500/60 shadow-[3px_3px_0px_rgba(15,23,42,0.9)] dark:shadow-[0_4px_14px_rgba(220,38,38,0.3)] group-hover:shadow-[4px_4px_0px_rgba(15,23,42,0.95)] dark:group-hover:shadow-[0_6px_20px_rgba(249,115,22,0.45)] flex items-center justify-center overflow-hidden transition-shadow ${
            compact ? 'p-1.5' : 'p-2'
          }`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_18%,rgba(255,255,255,0.28),transparent_52%)]" />
          {/* Pointer-Tracked 3D Holographic Foil Sheen */}
          <div
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(circle at var(--gx) var(--gy), rgba(253,230,138,0.42), rgba(249,115,22,0.14) 38%, transparent 66%)',
            }}
            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150 mix-blend-screen"
          />
          <div className="relative h-full w-full rounded-xl border border-amber-200/45 bg-slate-950/15 flex items-center justify-center">
            {/* Hidden Leaf Spiral Crest */}
            <svg
              viewBox="0 0 64 64"
              className={`${
                compact ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-10 h-10 sm:w-12 sm:h-12'
              } text-amber-100 drop-shadow group-hover:scale-110 transition-transform duration-200`}
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeDasharray="5 3" opacity="0.7" />
              <path
                d="M32 32 C32 28 37 27 38 32 C39 38 32 41 27 39 C21 36 20 27 25 22 C31 16 42 18 46 26 L51 22 L46 33"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M18 41 L25 37" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Shinobi Card Front */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-gradient-to-br ${
            card.gradientClass
          } border-2 border-slate-900 dark:border-orange-300/45 shadow-[3px_3px_0px_rgba(15,23,42,0.88)] dark:shadow-lg flex flex-col items-center justify-center overflow-hidden ${
            isPeeked && !card.isMatched
              ? 'ring-3 ring-cyan-300 ring-offset-2 ring-offset-amber-50 dark:ring-offset-[#0e0914]'
              : card.isMatched
                ? `ring-3 ${card.ringClass} ring-offset-2 ring-offset-amber-50 dark:ring-offset-[#0e0914]`
                : ''
          } ${compact ? 'p-1 gap-0.5' : 'p-1.5 sm:p-2 gap-1'}`}
        >
          <div className="absolute -top-6 -left-6 h-16 w-28 rotate-[-28deg] bg-white/25 pointer-events-none" />

          {!compact && (
            <span className="absolute top-1.5 left-1.5 rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[9px] font-black text-amber-200 leading-none">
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
            className={`relative z-10 drop-shadow-[0_2px_2px_rgba(15,23,42,0.45)] ${
              compact
                ? 'w-7 h-7 sm:w-9 sm:h-9'
                : 'w-10 h-10 sm:w-12 sm:h-12'
            }`}
          />

          <span
            className={`font-naruto relative z-10 uppercase text-white drop-shadow-[0_1.5px_0_rgba(15,23,42,0.9)] ${
              compact
                ? 'text-[11px] sm:text-xs leading-none'
                : 'text-xs sm:text-sm leading-none'
            }`}
          >
            {card.label}
          </span>
        </div>
      </div>
    </motion.button>
  )
})
