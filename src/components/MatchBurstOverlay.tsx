import { AnimatePresence, motion } from 'framer-motion'

export interface MatchBurstEvent {
  id: number
  word: string
  subtext?: string
  accent: 'orange' | 'red' | 'sky' | 'gold'
}

const SINGLE_WORDS = ['BOOM!!', 'POW!!', 'BAM!!', 'ZAP!!', 'WHAM!!', 'NICE!!']
const COMBO_WORDS = ['DATTEBAYO!!', 'RASENGAN!!', 'CHIDORI!!', 'KAGE BUNSHIN!!', 'MEGA BOOM!!']

export function pickMatchBurstWord(streak: number, countSeed: number): {
  word: string
  accent: MatchBurstEvent['accent']
} {
  if (streak >= 4) {
    return { word: 'MEGA BOOM!!', accent: 'gold' }
  }
  if (streak >= 2) {
    const idx = (streak + countSeed) % COMBO_WORDS.length
    return { word: COMBO_WORDS[idx], accent: streak === 3 ? 'red' : 'sky' }
  }
  const idx = countSeed % SINGLE_WORDS.length
  return { word: SINGLE_WORDS[idx], accent: 'orange' }
}

const FILL_BY_ACCENT: Record<MatchBurstEvent['accent'], { outer: string; inner: string }> = {
  orange: { outer: '#f97316', inner: '#fde047' },
  red: { outer: '#dc2626', inner: '#fb923c' },
  sky: { outer: '#0284c7', inner: '#bae6fd' },
  gold: { outer: '#eab308', inner: '#fef08a' },
}

interface MatchBurstOverlayProps {
  burst: MatchBurstEvent | null
}

export function MatchBurstOverlay({ burst }: MatchBurstOverlayProps) {
  const palette = burst ? FILL_BY_ACCENT[burst.accent] : FILL_BY_ACCENT.orange

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center p-4"
      aria-live="polite"
    >
      <AnimatePresence mode="wait">
        {burst && (
          <motion.div
            key={burst.id}
            initial={{ opacity: 0, scale: 0.25, rotate: -14 }}
            animate={{ opacity: 1, scale: [0.3, 1.16, 1], rotate: [-12, 4, -2] }}
            exit={{ opacity: 0, scale: 1.35, y: -24 }}
            transition={{ duration: 0.34, ease: 'easeOut' }}
            className="relative flex items-center justify-center"
          >
            {/* Manga Starburst Explosion SVG */}
            <svg
              viewBox="0 0 260 180"
              className="w-64 h-44 sm:w-80 sm:h-52 drop-shadow-[6px_6px_0px_rgba(15,23,42,0.9)]"
              aria-hidden="true"
            >
              <polygon
                points="130,6 155,44 202,16 192,62 252,58 210,96 248,136 190,132 198,174 150,144 128,176 104,142 56,172 68,128 10,132 50,94 8,54 68,62 60,16 108,44"
                fill={palette.outer}
                stroke="#0f172a"
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <polygon
                points="130,26 150,55 186,36 178,70 222,68 192,95 218,122 178,120 184,150 148,128 128,154 110,128 74,148 82,118 40,120 70,94 42,66 84,70 76,36 112,55"
                fill={palette.inner}
                stroke="#0f172a"
                strokeWidth="4"
                strokeLinejoin="round"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 -rotate-3">
              <span className="font-naruto text-4xl sm:text-5xl text-slate-950 drop-shadow-[2px_2px_0px_#ffffff] leading-none">
                {burst.word}
              </span>
              {burst.subtext && (
                <span className="mt-1 rounded-md bg-slate-950 px-2.5 py-0.5 text-xs font-extrabold text-yellow-300 tracking-wide">
                  {burst.subtext}
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
