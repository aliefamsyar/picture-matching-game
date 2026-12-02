import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { CARD_PICTURES } from '../data/cardPictures'
import { AnimeCardArt } from './AnimeCardArt'

const FEATURED_INDICES = [1, 6, 8, 9, 17] // Kurama, Rasengan, Sharingan, Hokage, Toad Sage

const CHAPTERS = [
  {
    num: '01',
    jp: '写輪眼 · 10 SECONDS',
    title: 'Memorize Before The Flip',
    body: 'Every mission and online duel opens with a 10-second Sharingan peek — lock the board into memory before the seals slam shut.',
  },
  {
    num: '02',
    jp: '忍術 · COMBO SABOTAGE',
    title: 'Chain 3x & Cast Jutsu',
    body: 'Build a 3-match streak to unleash Sharingan Peek, Smoke Bomb blindness, or Genjutsu Shuffle straight onto your rival.',
  },
  {
    num: '03',
    jp: '火影 · 4-LEVEL RACE',
    title: 'Live Cross-Device Duels',
    body: 'Share a 1-tap invite link and race friends through Stages 1 → 4 with live progress bars, taunts, and Jiraiya’s YYOOWWWW!!',
  },
]

export function ScrollShowcaseSection() {
  const deckRef = useRef<HTMLDivElement | null>(null)
  const { scrollYProgress } = useScroll({
    target: deckRef,
    offset: ['start end', 'end start'],
  })

  // Scroll-driven 3D fan offsets for 5 featured shinobi cards
  const card0X = useTransform(scrollYProgress, [0.15, 0.55], [0, -180])
  const card0R = useTransform(scrollYProgress, [0.15, 0.55], [0, -18])
  const card1X = useTransform(scrollYProgress, [0.15, 0.55], [0, -90])
  const card1R = useTransform(scrollYProgress, [0.15, 0.55], [0, -9])
  const card2Y = useTransform(scrollYProgress, [0.15, 0.55], [14, -18])
  const card2S = useTransform(scrollYProgress, [0.15, 0.55], [0.94, 1.08])
  const card3X = useTransform(scrollYProgress, [0.15, 0.55], [0, 90])
  const card3R = useTransform(scrollYProgress, [0.15, 0.55], [0, 9])
  const card4X = useTransform(scrollYProgress, [0.15, 0.55], [0, 180])
  const card4R = useTransform(scrollYProgress, [0.15, 0.55], [0, 18])

  const transforms = [
    { x: card0X, rotate: card0R, y: 18, scale: 0.92, z: 10 },
    { x: card1X, rotate: card1R, y: 6, scale: 0.97, z: 20 },
    { x: 0, rotate: 0, y: card2Y, scale: card2S, z: 30 },
    { x: card3X, rotate: card3R, y: 6, scale: 0.97, z: 20 },
    { x: card4X, rotate: card4R, y: 18, scale: 0.92, z: 10 },
  ]

  return (
    <section ref={deckRef} className="w-full max-w-6xl mx-auto px-4 py-14 sm:py-20 space-y-14">
      {/* Scroll-Fanned 3D Shinobi Card Deck */}
      <div className="text-center space-y-4">
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          className="inline-block -skew-x-6 rounded-lg bg-slate-900 text-amber-300 px-3 py-1 text-xs font-black uppercase tracking-widest"
        >
          18 HANDCRAFTED SHINOBI SEAL CARDS
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.35 }}
          className="text-4xl sm:text-6xl text-slate-950 dark:text-white leading-none"
        >
          MASTER THE <span className="text-orange-500">CHAKRA DECK</span>
        </motion.h2>

        <div className="relative h-56 sm:h-68 flex items-center justify-center overflow-hidden sm:overflow-visible pt-4">
          {FEATURED_INDICES.map((picIndex, i) => {
            const pic = CARD_PICTURES[picIndex]
            const t = transforms[i]
            return (
              <motion.div
                key={pic.pairId}
                style={{
                  x: t.x,
                  rotate: t.rotate,
                  y: t.y,
                  scale: t.scale,
                  zIndex: t.z,
                }}
                className={`absolute w-28 h-36 sm:w-36 sm:h-48 rounded-3xl bg-gradient-to-br ${pic.gradientClass} border-3 border-slate-950 shadow-[5px_5px_0px_#0f172a] flex flex-col items-center justify-center gap-2 p-3 select-none`}
              >
                <span className="absolute top-2 left-2 rounded-md bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-black text-amber-200">
                  {pic.jpLabel}
                </span>
                <AnimeCardArt artId={pic.artId} className="w-14 h-14 sm:w-20 sm:h-20 drop-shadow-md" />
                <span className="font-naruto text-base sm:text-xl text-white drop-shadow-[1.5px_1.5px_0_#0f172a]">
                  {pic.label}
                </span>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Editorial Scroll-Triggered Chapters (Lando Norris Style) */}
      <div className="grid md:grid-cols-3 gap-5">
        {CHAPTERS.map((chapter, idx) => (
          <motion.article
            key={chapter.num}
            initial={{ opacity: 0, y: 36 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.42, delay: idx * 0.08 }}
            className="anime-panel p-6 space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-naruto text-4xl text-orange-500 leading-none">
                  {chapter.num}
                </span>
                <span className="rounded-lg bg-amber-200 dark:bg-slate-800 border border-slate-900/20 dark:border-orange-400/30 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-900 dark:text-amber-300">
                  {chapter.jp}
                </span>
              </div>
              <h3 className="font-naruto text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
                {chapter.title}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                {chapter.body}
              </p>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  )
}
