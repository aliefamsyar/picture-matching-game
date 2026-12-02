import { AnimatePresence, motion } from 'framer-motion'
import { Home, Pause, Play, RotateCcw } from 'lucide-react'

interface PauseModalProps {
  open: boolean
  onResume: () => void
  onRestart: () => void
  onBackToMenu: () => void
}

export function PauseModal({ open, onResume, onRestart, onBackToMenu }: PauseModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className="anime-panel w-full max-w-sm p-6 sm:p-7 text-center space-y-5"
          >
            <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 border-2 border-slate-900 text-white flex items-center justify-center shadow-[3px_3px_0px_#0f172a]">
              <Pause className="h-7 w-7" />
            </div>

            <div className="space-y-1">
              <span className="inline-block -skew-x-6 rounded-lg bg-amber-300 border border-slate-900 px-3 py-0.5 text-xs font-black tracking-widest text-slate-900 uppercase">
                休憩中 · PAUSED
              </span>
              <h2
                id="pause-modal-title"
                className="text-2xl font-black text-slate-900 dark:text-white"
              >
                Game Paused
              </h2>
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                Timer and board are frozen. Press <kbd className="rounded bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-black">Esc</kbd> or Resume to continue.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onResume}
                className="anime-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-black py-3 px-4"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Resume Mission</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="anime-btn inline-flex items-center justify-center gap-1.5 rounded-2xl bg-amber-300 text-slate-900 font-black py-2.5 px-3 text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="anime-btn inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold py-2.5 px-3 text-sm"
                >
                  <Home className="h-4 w-4" />
                  <span>Menu</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
