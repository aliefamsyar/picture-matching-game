import { AnimatePresence, motion } from 'framer-motion'
import { Crown, Home, RotateCcw, Sparkles, Star } from 'lucide-react'

interface VictoryModalProps {
  open: boolean
  jpTag: string
  title: string
  subtitle: string
  stats: { label: string; value: string }[]
  primaryLabel: string
  onPrimaryAction: () => void
  onBackToMenu: () => void
  isDefeat?: boolean
  newRecordBadge?: string | null
}

const CELEBRATION_PETALS = [
  { id: 1, left: '8%', delay: 0, color: 'bg-pink-400', size: 'h-3 w-4' },
  { id: 2, left: '18%', delay: 0.15, color: 'bg-amber-300', size: 'h-3 w-3' },
  { id: 3, left: '28%', delay: 0.08, color: 'bg-fuchsia-400', size: 'h-2.5 w-4' },
  { id: 4, left: '42%', delay: 0.22, color: 'bg-sky-400', size: 'h-3 w-3' },
  { id: 5, left: '56%', delay: 0.05, color: 'bg-pink-500', size: 'h-3 w-4' },
  { id: 6, left: '68%', delay: 0.18, color: 'bg-yellow-300', size: 'h-3 w-3' },
  { id: 7, left: '80%', delay: 0.1, color: 'bg-violet-400', size: 'h-2.5 w-4' },
  { id: 8, left: '90%', delay: 0.25, color: 'bg-rose-400', size: 'h-3 w-4' },
]

export function VictoryModal({
  open,
  jpTag,
  title,
  subtitle,
  stats,
  primaryLabel,
  onPrimaryAction,
  onBackToMenu,
  isDefeat = false,
  newRecordBadge = null,
}: VictoryModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-modal-title"
        >
          {/* Animated Anime Sakura & Star Confetti */}
          {!isDefeat && (
            <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
              {CELEBRATION_PETALS.map((petal) => (
                <motion.span
                  key={petal.id}
                  initial={{ y: -30, opacity: 0, rotate: 0 }}
                  animate={{
                    y: ['0vh', '105vh'],
                    opacity: [0, 1, 1, 0],
                    rotate: [0, 180, 360],
                    x: [0, 24, -18, 12],
                  }}
                  transition={{
                    duration: 3.4,
                    delay: petal.delay,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  style={{ left: petal.left }}
                  className={`absolute top-0 rounded-full border border-slate-900/30 ${petal.color} ${petal.size}`}
                />
              ))}
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, scale: 0.82, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 12 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="anime-panel w-full max-w-md p-6 sm:p-8 text-center space-y-5 relative z-10 overflow-hidden"
          >
            <motion.div
              animate={isDefeat ? undefined : { rotate: [-4, 4, -4], scale: [1, 1.06, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className={`mx-auto h-16 w-16 rounded-2xl border-2 border-slate-900 flex items-center justify-center shadow-[3px_3px_0px_#0f172a] ${
                isDefeat
                  ? 'bg-gradient-to-br from-slate-500 to-rose-600 text-white'
                  : 'bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 text-slate-900'
              }`}
            >
              {isDefeat ? <Sparkles className="h-8 w-8" /> : <Crown className="h-8 w-8" />}
            </motion.div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-block -skew-x-6 rounded-lg bg-pink-500 border border-slate-900 px-3 py-0.5 text-xs font-black tracking-widest text-white uppercase">
                  {jpTag}
                </span>
                {newRecordBadge && (
                  <span className="inline-flex items-center gap-1 -skew-x-6 rounded-lg bg-amber-300 border border-slate-900 px-2.5 py-0.5 text-xs font-black text-slate-900 uppercase">
                    <Star className="h-3 w-3 fill-current" />
                    {newRecordBadge}
                  </span>
                )}
              </div>
              <h2
                id="victory-modal-title"
                className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white"
              >
                {title}
              </h2>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{subtitle}</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {stats.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border-2 border-slate-900/15 dark:border-fuchsia-400/25 bg-rose-50/70 dark:bg-slate-900/70 p-3"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.label}
                  </p>
                  <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onPrimaryAction}
                className="anime-btn flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 to-violet-600 text-white font-black py-3 px-4"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{primaryLabel}</span>
              </button>

              <button
                type="button"
                onClick={onBackToMenu}
                className="anime-btn inline-flex items-center justify-center gap-2 rounded-2xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold py-3 px-4"
              >
                <Home className="h-4 w-4" />
                <span>Menu</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
