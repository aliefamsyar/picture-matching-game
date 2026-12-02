import { motion, useScroll, useTransform } from 'framer-motion'

export function TypoKineticMarquee() {
  const { scrollYProgress } = useScroll()
  const row1X = useTransform(scrollYProgress, [0, 1], ['0%', '-28%'])
  const row2X = useTransform(scrollYProgress, [0, 1], ['-24%', '4%'])

  const line1 =
    'SHINOBI TYPO · 2–6P LIVE RACE · 50 SCROLLS · SMOKE · TSUKUYOMI · CHIDORI · CLONE · 速打戦 · '
  const line2 =
    'SERVER-VERIFIED WPM · 4 JUTSU SKILLS · CHAKRA OVERDRIVE · SIX SHINOBI LANES · 煙玉 · '

  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden border-y-2 border-slate-950 dark:border-red-500/35 bg-slate-950 text-amber-300 py-3 select-none space-y-1.5"
    >
      <motion.div
        style={{ x: row1X }}
        className="whitespace-nowrap font-naruto text-2xl sm:text-3xl tracking-widest text-amber-300"
      >
        {line1.repeat(4)}
      </motion.div>
      <motion.div
        style={{ x: row2X }}
        className="whitespace-nowrap font-mono text-xs sm:text-sm font-black uppercase tracking-[0.22em] text-red-400"
      >
        {line2.repeat(4)}
      </motion.div>
    </div>
  )
}
