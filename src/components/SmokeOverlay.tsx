import { AnimatePresence, motion } from 'framer-motion'
import { CloudFog } from 'lucide-react'

interface SmokeOverlayProps {
  visible: boolean
  attackerName?: string
}

export function SmokeOverlay({ visible, attackerName = 'Rival' }: SmokeOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.25 }}
          className="absolute inset-0 z-30 rounded-3xl bg-slate-900/90 backdrop-blur-lg flex flex-col items-center justify-center p-6 text-center overflow-hidden"
          role="status"
          aria-live="assertive"
        >
          {/* Swirling Smoke Puffs */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(148,163,184,0.45),transparent_55%),radial-gradient(circle_at_70%_70%,rgba(100,116,139,0.5),transparent_55%)] animate-pulse" />

          <motion.div
            animate={{ rotate: [-6, 6, -6], scale: [1, 1.08, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
            className="relative z-10 h-16 w-16 rounded-2xl bg-slate-700 border-2 border-amber-300 text-amber-200 flex items-center justify-center shadow-xl"
          >
            <CloudFog className="h-9 w-9" />
          </motion.div>

          <p className="font-naruto relative z-10 mt-3 text-3xl sm:text-4xl text-amber-300 drop-shadow-[2px_2px_0_#0f172a]">
            煙玉 · SMOKE BOMB!!
          </p>
          <p className="relative z-10 text-xs sm:text-sm font-bold text-slate-200 mt-1">
            {attackerName} blinded your board! Clearing soon...
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
