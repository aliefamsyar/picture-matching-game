import { motion, useScroll, useTransform } from 'framer-motion'
import { CloudFog, Keyboard, Users } from 'lucide-react'
import { useRef } from 'react'

const CHAPTERS = [
  {
    num: '01',
    jp: '初撃計測 · 50 SCROLLS',
    title: 'Clock Fires On Keystroke One',
    body: 'Choose from 50 pure-ASCII scrolls across 6 categories and 3 ranks. Green, red, and grey live highlights track every single key.',
  },
  {
    num: '02',
    jp: '六人競走 · 2–6 PLAYERS',
    title: 'Six-Lane Synchronized Sprints',
    body: 'Share one private room code for up to 6 shinobi. Server-controlled 3-2-1 countdowns and anti-cheat WPM validation keep every race fair.',
  },
  {
    num: '03',
    jp: '四大忍術 · 4 JUTSU SKILLS',
    title: 'Smoke, Tsukuyomi, Freeze & Clone',
    body: 'Cast Smoke Blind (2s fog), Tsukuyomi Wave (2.5s illusion), Chidori Freeze (1.5s lock), or Shadow Clone (+10 chars & 3s Chakra Shield).',
  },
]

export function TypoScrollShowcase() {
  const sectionRef = useRef<HTMLDivElement | null>(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })

  const leftCardX = useTransform(scrollYProgress, [0.15, 0.55], [0, -140])
  const leftCardR = useTransform(scrollYProgress, [0.15, 0.55], [0, -11])
  const centerCardY = useTransform(scrollYProgress, [0.15, 0.55], [14, -14])
  const centerCardS = useTransform(scrollYProgress, [0.15, 0.55], [0.95, 1.06])
  const rightCardX = useTransform(scrollYProgress, [0.15, 0.55], [0, 140])
  const rightCardR = useTransform(scrollYProgress, [0.15, 0.55], [0, 11])

  return (
    <section ref={sectionRef} className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      {/* Scroll-Fanned 3-Card Kinetic Feature Fan */}
      <div className="relative h-48 sm:h-56 flex items-center justify-center overflow-hidden sm:overflow-visible">
        <motion.div
          style={{ x: leftCardX, rotate: leftCardR }}
          className="absolute w-48 sm:w-56 border-2 border-slate-950 dark:border-orange-400/50 bg-white dark:bg-[#140d1c] p-4 shadow-[5px_5px_0px_#0f172a] z-10 select-none"
        >
          <Keyboard className="h-5 w-5 text-orange-500 mb-2" />
          <p className="font-mono text-[10px] font-bold text-slate-400 uppercase">KEYSTROKE DIFF</p>
          <p className="font-mono text-xs font-bold mt-1">
            <span className="text-emerald-500">swift </span>
            <span className="bg-red-600 text-white px-0.5">k</span>
            <span className="text-slate-400">unai_</span>
          </p>
        </motion.div>

        <motion.div
          style={{ y: centerCardY, scale: centerCardS }}
          className="relative z-20 w-52 sm:w-64 border-2 border-slate-950 dark:border-amber-400 bg-gradient-to-br from-red-700 via-orange-600 to-amber-500 text-white p-5 shadow-[6px_6px_0px_#0f172a] select-none"
        >
          <div className="flex items-center justify-between mb-2">
            <CloudFog className="h-6 w-6 text-amber-200" />
            <span className="font-mono text-[10px] font-black bg-black/40 px-2 py-0.5">煙玉 · 2.0s</span>
          </div>
          <p className="font-naruto text-3xl leading-none tracking-wide">SMOKE BLIND</p>
          <p className="font-mono text-[10px] font-bold text-amber-100 mt-1">
            SHROUD RIVALS&apos; TEXT FOR 2s
          </p>
        </motion.div>

        <motion.div
          style={{ x: rightCardX, rotate: rightCardR }}
          className="absolute w-48 sm:w-56 border-2 border-slate-950 dark:border-red-400/50 bg-white dark:bg-[#140d1c] p-4 shadow-[5px_5px_0px_#0f172a] z-10 select-none"
        >
          <Users className="h-5 w-5 text-red-500 mb-2" />
          <p className="font-mono text-[10px] font-bold text-slate-400 uppercase">LIVE LOBBY</p>
          <p className="font-naruto text-2xl text-slate-950 dark:text-white leading-none mt-1">
            UP TO 6 SHINOBI
          </p>
        </motion.div>
      </div>

      {/* 3 Borderless Editorial Columns */}
      <div className="grid md:grid-cols-3 gap-8 md:gap-10">
        {CHAPTERS.map((chapter, idx) => (
          <motion.article
            key={chapter.num}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.38, delay: idx * 0.08 }}
            className="border-t-2 border-slate-900/20 dark:border-white/15 pt-5 space-y-2.5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-naruto text-5xl text-orange-500 leading-none">
                {chapter.num}
              </span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-amber-300/80">
                {chapter.jp}
              </span>
            </div>
            <h3 className="font-naruto text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
              {chapter.title}
            </h3>
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300/90 leading-relaxed">
              {chapter.body}
            </p>
          </motion.article>
        ))}
      </div>
    </section>
  )
}
