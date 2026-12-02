import { motion } from 'framer-motion'
import { AnimeCardArt } from '../components/AnimeCardArt'
import { GameCard } from '../components/platform/GameCard'
import { Navbar } from '../components/platform/Navbar'
import { PlatformStats } from '../components/platform/PlatformStats'
import { getAvatarMeta, SHINOBI_AVATARS, ShinobiAvatar } from '../components/ShinobiAvatar'
import { usePlatform } from '../context/PlatformContext'

export function HomePage() {
  const { avatar, records, typoRecords, selectAvatar } = usePlatform()
  const activeFighter = getAvatarMeta(avatar)

  const bestSoloScore = Math.max(
    records.solo.easy.bestScore,
    records.solo.medium.bestScore,
    records.solo.hard.bestScore,
  )
  const typoBestWpm = typoRecords.bestWpm

  return (
    <div className="min-h-screen flex flex-col relative">
      <Navbar />

      <div className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16 space-y-8 sm:space-y-10">
        {/* Centered Title-Screen Hero Floating Over Open Konoha Sky & Street */}
        <section className="relative flex flex-col items-center text-center pt-2 sm:pt-4 pb-2 sm:pb-4 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-2.5 flex flex-col items-center"
          >
            <span className="inline-block border-2 border-slate-950 bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-[0.22em] px-2.5 py-0.5 shadow-[2px_2px_0px_#0f172a]">
              忍脳道場 · KONOHA LIVE
            </span>

            <h1
              className="font-naruto text-6xl sm:text-7xl lg:text-[5.5rem] text-white leading-[0.88] tracking-wider"
              style={{
                textShadow:
                  '0 5px 0 #0f172a, 3px 3px 0 #0f172a, -2px -2px 0 #0f172a, 0 14px 32px rgba(0,0,0,0.6)',
              }}
            >
              SHINOBI <span className="text-amber-300">BRAIN</span>
            </h1>

            <p className="inline-block bg-slate-950/65 backdrop-blur-sm border border-white/15 px-3.5 py-1 text-xs sm:text-sm font-bold text-amber-50">
              Train Your Mind. Sharpen Your Skills. Become a Shinobi.
            </p>
          </motion.div>

          {/* Compact Inline Glass Avatar Switcher */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2.5 border-2 border-slate-950 dark:border-white/20 bg-white/80 dark:bg-[#120a1a]/78 backdrop-blur-md px-3 py-2 shadow-[4px_4px_0px_#0f172a]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-red-600 dark:text-amber-400 pr-1">
              {activeFighter.label} · {activeFighter.jp}
            </span>

            <div
              role="radiogroup"
              aria-label="Select shinobi avatar"
              className="flex items-center gap-1.5"
            >
              {SHINOBI_AVATARS.map((fighter) => {
                const active = fighter.id === avatar
                return (
                  <button
                    key={fighter.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => selectAvatar(fighter.id)}
                    title={fighter.label}
                    className={`relative flex items-center justify-center p-1 border-2 transition-transform cursor-pointer ${
                      active
                        ? 'border-slate-950 dark:border-amber-400 bg-orange-500/20 -translate-y-0.5'
                        : 'border-slate-900/15 dark:border-white/12 bg-white/75 dark:bg-white/[0.04] hover:border-slate-900 dark:hover:border-white/40'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-0 left-0 right-0 h-0.5 bg-red-600 dark:bg-amber-400" />
                    )}
                    <ShinobiAvatar avatar={fighter.id} size="xs" sharp />
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* Two Game Selection Cards */}
        <section aria-label="Choose a game" className="grid md:grid-cols-2 gap-6 sm:gap-7">
          <GameCard
            indexLabel="01"
            jpStamp="記憶戦"
            title="SHINOBIMATCH"
            description="Flip cards, chain combos, and beat up to 6 shinobi."
            tags={['4×4 → 6×6', '10s Peek', '2–6P Race', 'Daily']}
            ctaLabel="PLAY SHINOBIMATCH"
            to="/shinobimatch"
            accent="crimson"
            statLabel="BEST"
            statValue={bestSoloScore > 0 ? String(bestSoloScore) : 'READY'}
            artwork={<ShinobiMatchArtwork />}
          />

          <GameCard
            indexLabel="02"
            jpStamp="速打戦"
            title="SHINOBI TYPO"
            description="Sprint at top WPM and sabotage rivals with 4 Jutsu skills."
            tags={['50 Scrolls', '2–6P Live', '4 Skills', 'Live WPM']}
            ctaLabel="PLAY SHINOBI TYPO"
            to="/shinobi-typo"
            accent="gold"
            statLabel="BEST WPM"
            statValue={typoBestWpm > 0 ? `${typoBestWpm}` : 'NEW'}
            artwork={<ShinobiTypoArtwork />}
          />
        </section>

        {/* Compact Combined Stats */}
        <PlatformStats matchRecords={records} typoRecords={typoRecords} />
      </div>
    </div>
  )
}

function ShinobiMatchArtwork() {
  return (
    <div className="relative h-full w-full flex items-center justify-center overflow-hidden select-none">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,rgba(239,68,68,0.34),transparent_62%)]"
      />
      <div className="relative flex items-center justify-center translate-y-3">
        <div className="w-20 h-26 -mr-4 -rotate-12 group-hover:-rotate-16 group-hover:-translate-x-2 transition-transform duration-300 rounded-xl border-2 border-slate-950 bg-gradient-to-br from-orange-400 to-red-600 shadow-[4px_4px_0px_#000] flex items-center justify-center">
          <AnimeCardArt artId="kitsune" className="w-12 h-12" />
        </div>
        <div className="relative z-10 w-24 h-30 -translate-y-2 group-hover:-translate-y-4 transition-transform duration-300 rounded-xl border-2 border-amber-300 bg-gradient-to-br from-red-700 via-red-900 to-slate-950 shadow-[5px_5px_0px_#000] flex items-center justify-center">
          <AnimeCardArt artId="slime" className="w-14 h-14" />
        </div>
        <div className="w-20 h-26 -ml-4 rotate-12 group-hover:rotate-16 group-hover:translate-x-2 transition-transform duration-300 rounded-xl border-2 border-slate-950 bg-gradient-to-br from-sky-400 to-blue-700 shadow-[4px_4px_0px_#000] flex items-center justify-center">
          <AnimeCardArt artId="mecha" className="w-12 h-12" />
        </div>
      </div>
    </div>
  )
}

function ShinobiTypoArtwork() {
  const lanes = [
    { avatar: 'naruto' as const, pct: '78%', color: 'bg-orange-500' },
    { avatar: 'sasuke' as const, pct: '64%', color: 'bg-red-500' },
    { avatar: 'kakashi' as const, pct: '52%', color: 'bg-amber-400' },
  ]

  return (
    <div className="relative h-full w-full flex flex-col justify-end px-5 pt-9 pb-3 gap-2 overflow-hidden select-none">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(251,191,36,0.28),transparent_58%)]"
      />
      <div className="relative z-10 shrink-0 font-mono text-xs font-bold tracking-wider bg-black/70 border border-amber-400/35 px-2.5 py-1 truncate">
        <span className="text-emerald-400">strike fast like </span>
        <span className="bg-red-600/80 text-white px-0.5">t</span>
        <span className="text-slate-400">hunder_</span>
      </div>
      <div className="relative z-10 shrink-0 space-y-1.5">
        {lanes.map((lane) => (
          <div key={lane.avatar} className="flex items-center gap-2.5">
            <ShinobiAvatar avatar={lane.avatar} size="xs" sharp />
            <div className="flex-1 h-2 bg-white/10 overflow-hidden border border-white/10">
              <div
                className={`h-full ${lane.color} group-hover:brightness-125 transition-all duration-300`}
                style={{ width: lane.pct }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
