import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'

const TOP_ITEMS = [
  'SHINOBIMATCH',
  '木ノ葉隠れ',
  '10S SHARINGAN PEEK',
  'YYOOWWWW!!',
  'RASENGAN COMBO',
  '4-LEVEL HOKAGE EXAM',
  'BOOM!!',
]

const BOTTOM_ITEMS = [
  'SMOKE BOMB 煙玉',
  'GENJUTSU SHUFFLE 幻術',
  'DAILY GLOBAL SEED',
  'DATTEBAYO!!',
  'ONLINE 1V1 DUEL',
  'TOAD SAGE 油',
  'CHIDORI!!',
]

export function KineticMarquee() {
  const ref = useRef<HTMLDivElement | null>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })

  // Opposing horizontal scrub driven directly by page scroll
  const topX = useTransform(scrollYProgress, [0, 1], ['-5%', '-38%'])
  const bottomX = useTransform(scrollYProgress, [0, 1], ['-35%', '-2%'])

  return (
    <section
      ref={ref}
      aria-hidden="true"
      className="relative z-10 w-full overflow-hidden py-5 space-y-2.5 select-none"
    >
      <div className="-rotate-1 bg-slate-950 dark:bg-orange-500 border-y-3 border-slate-900 py-2.5 shadow-md">
        <motion.div
          style={{ x: topX }}
          className="flex whitespace-nowrap gap-6 font-naruto text-2xl sm:text-3xl text-amber-300 dark:text-slate-950 tracking-wider"
        >
          {[...TOP_ITEMS, ...TOP_ITEMS, ...TOP_ITEMS].map((item, idx) => (
            <span key={`t-${idx}`} className="inline-flex items-center gap-6">
              <span>{item}</span>
              <span className="text-orange-500 dark:text-white">★</span>
            </span>
          ))}
        </motion.div>
      </div>

      <div className="rotate-1 bg-gradient-to-r from-orange-500 via-red-600 to-amber-500 border-y-3 border-slate-900 py-2.5 shadow-md">
        <motion.div
          style={{ x: bottomX }}
          className="flex whitespace-nowrap gap-6 font-naruto text-2xl sm:text-3xl text-white tracking-wider"
        >
          {[...BOTTOM_ITEMS, ...BOTTOM_ITEMS, ...BOTTOM_ITEMS].map((item, idx) => (
            <span key={`b-${idx}`} className="inline-flex items-center gap-6">
              <span>{item}</span>
              <span className="text-yellow-200">⚡</span>
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
