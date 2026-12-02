import { AnimatePresence, motion } from 'framer-motion'
import { AnimeCardArt } from './AnimeCardArt'

interface JiraiyaBannerProps {
  visible: boolean
  subtitle?: string
}

export function JiraiyaBanner({
  visible,
  subtitle = 'TOAD SAGE OF MOUNT MYOBOKU!',
}: JiraiyaBannerProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.72, y: -18, rotate: -3 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotate: -1 }}
          exit={{ opacity: 0, scale: 0.85, y: -12 }}
          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md"
          role="status"
          aria-live="polite"
        >
          <div className="rounded-2xl bg-gradient-to-r from-orange-500 via-red-600 to-amber-500 border-3 border-slate-950 px-5 py-3 shadow-[6px_6px_0px_#0f172a] flex items-center gap-3.5">
            <div className="h-12 w-12 shrink-0 rounded-xl bg-amber-100 border-2 border-slate-950 flex items-center justify-center shadow-[2px_2px_0px_#0f172a]">
              <AnimeCardArt artId="neko" className="w-10 h-10" />
            </div>
            <div className="min-w-0">
              <p className="font-naruto text-3xl sm:text-4xl italic tracking-wider text-yellow-200 drop-shadow-[2px_2px_0_#0f172a] leading-none">
                YYOOWWWW!!
              </p>
              <p className="text-[11px] font-black uppercase tracking-widest text-white mt-1 truncate">
                油 · {subtitle}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
