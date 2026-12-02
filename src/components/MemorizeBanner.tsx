import { AnimatePresence, motion } from 'framer-motion'
import { Eye, FastForward } from 'lucide-react'

interface MemorizeBannerProps {
  secondsLeft: number
  totalSeconds?: number
  label?: string
  allowSkip?: boolean
  onSkip?: () => void
}

export function MemorizeBanner({
  secondsLeft,
  totalSeconds = 10,
  label = 'Sharingan Peek — Memorize All Cards!',
  allowSkip = true,
  onSkip,
}: MemorizeBannerProps) {
  const percent = Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100))

  return (
    <AnimatePresence>
      {secondsLeft > 0 && (
        <motion.section
          initial={{ opacity: 0, y: -10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.22 }}
          className="anime-panel p-4 bg-gradient-to-r from-amber-100 via-orange-100 to-red-100 dark:from-[#2b1420] dark:via-[#261224] dark:to-[#1e1026] space-y-2.5"
          role="status"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-red-600 border-2 border-slate-900 text-white flex items-center justify-center shadow-[2px_2px_0px_#0f172a]">
                <Eye className="h-5 w-5" />
              </div>
              <div>
                <p className="font-naruto text-lg sm:text-xl text-slate-900 dark:text-white leading-none">
                  {label}
                </p>
                <p className="text-xs font-bold text-orange-700 dark:text-orange-300 mt-0.5">
                  Cards flip face-down in{' '}
                  <span className="font-black text-red-600 dark:text-yellow-300 text-sm tabular-nums">
                    {secondsLeft}s
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`font-naruto inline-flex h-10 w-12 items-center justify-center rounded-xl border-2 border-slate-900 text-2xl tabular-nums shadow-[2px_2px_0px_#0f172a] ${
                  secondsLeft <= 3
                    ? 'bg-red-600 text-yellow-200 animate-pulse'
                    : 'bg-amber-300 text-slate-950'
                }`}
              >
                {secondsLeft}
              </span>

              {allowSkip && onSkip && (
                <button
                  type="button"
                  onClick={onSkip}
                  className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 px-3 py-2 text-xs font-black text-slate-900 dark:text-white"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  <span>Ready Now!</span>
                </button>
              )}
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full border border-slate-900/40 bg-white dark:bg-slate-900 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 via-red-500 to-amber-400 transition-all duration-700 ease-linear"
              style={{ width: `${percent}%` }}
            />
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
