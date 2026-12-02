import { AnimatePresence, motion } from 'framer-motion'

export interface TypoBurstState {
  id: number
  text: string
  subtext?: string
  tone: 'fire' | 'electric' | 'crimson' | 'gold'
}

const TONE_STYLES: Record<TypoBurstState['tone'], string> = {
  fire: 'from-orange-500 via-red-600 to-amber-500 border-amber-300 text-white',
  electric: 'from-sky-500 via-blue-600 to-cyan-400 border-cyan-200 text-white',
  crimson: 'from-red-700 via-rose-600 to-purple-800 border-red-300 text-white',
  gold: 'from-amber-400 via-orange-400 to-yellow-300 border-slate-950 text-slate-950',
}

export function TypoBurstOverlay({ burst }: { burst: TypoBurstState | null }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4"
    >
      <AnimatePresence mode="wait">
        {burst && (
          <motion.div
            key={burst.id}
            initial={{ opacity: 0, scale: 0.65, y: -16, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotate: -2 }}
            exit={{ opacity: 0, scale: 1.15, y: -24 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22 }}
            className={`border-2 bg-gradient-to-r px-6 py-2.5 shadow-[6px_6px_0px_#0f172a] text-center ${TONE_STYLES[burst.tone]}`}
          >
            <p className="font-naruto text-3xl sm:text-4xl tracking-wider leading-none drop-shadow-[2px_2px_0px_rgba(0,0,0,0.45)]">
              {burst.text}
            </p>
            {burst.subtext && (
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] opacity-95 mt-0.5">
                {burst.subtext}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
