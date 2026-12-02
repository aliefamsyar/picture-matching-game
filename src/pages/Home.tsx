import { motion } from 'framer-motion'
import { AnimeCardArt } from '../components/AnimeCardArt'
import { GameCard } from '../components/platform/GameCard'
import { Navbar } from '../components/platform/Navbar'
import { PlatformStats } from '../components/platform/PlatformStats'
import { SakuraAmbientOverlay } from '../components/platform/SakuraAmbientOverlay'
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
      <SakuraAmbientOverlay />
      <Navbar />

      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16 space-y-10 sm:space-y-12">
        {/* Clean Editorial Masthead + Avatar Picker */}
        <section className="relative overflow-hidden border-b-2 border-slate-900 dark:border-white/15 pb-8 sm:pb-10">
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-4 -top-8 font-black text-[150px] sm:text-[210px] leading-none text-slate-900/[0.045] dark:text-red-500/[0.08]"
          >
            忍脳
          </span>

          <svg
            aria-hidden="true"
            viewBox="0 0 900 110"
            preserveAspectRatio="none"
            className="pointer-events-none select-none absolute bottom-0 right-0 w-[320px] sm:w-[440px] h-22 opacity-[0.12] dark:opacity-[0.2] text-red-700 dark:text-red-500"
          >
            <path d="M540 22 Q640 8 740 22 L734 32 Q640 20 546 32 Z" fill="currentColor" />
            <rect x="562" y="42" width="156" height="8" fill="currentColor" />
            <rect x="582" y="28" width="14" height="82" fill="currentColor" />
            <rect x="684" y="28" width="14" height="82" fill="currentColor" />
            <rect x="633" y="28" width="14" height="16" fill="currentColor" />
            <path d="M770 68 L830 50 L890 68 Z" fill="currentColor" />
            <rect x="792" y="68" width="76" height="14" fill="currentColor" />
            <path d="M760 88 L830 72 L900 88 Z" fill="currentColor" />
            <rect x="786" y="88" width="88" height="22" fill="currentColor" />
          </svg>

          <div className="relative z-10 grid lg:grid-cols-12 gap-6 items-end">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-8 space-y-2.5"
            >
              <span className="inline-block bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-[0.22em] px-2.5 py-0.5">
                忍脳道場
              </span>

              <h1 className="font-naruto text-6xl sm:text-7xl lg:text-8xl text-slate-950 dark:text-white leading-[0.9] tracking-wider">
                SHINOBI{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-orange-500 to-amber-400">
                  BRAIN
                </span>
              </h1>

              <p className="text-sm sm:text-lg font-bold text-slate-700 dark:text-slate-200">
                Train Your Mind. Sharpen Your Skills. Become a Shinobi.
              </p>
            </motion.div>

            {/* Compact Fighter Switcher */}
            <div className="lg:col-span-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                <span className="text-slate-500 dark:text-slate-400">AVATAR</span>
                <span className="text-red-600 dark:text-amber-400">
                  {activeFighter.label} · {activeFighter.jp}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Select shinobi avatar"
                className="grid grid-cols-6 gap-1.5"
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
                      className={`relative flex items-center justify-center p-1.5 border-2 transition-transform cursor-pointer ${
                        active
                          ? 'border-slate-950 dark:border-amber-400 bg-orange-500/15 -translate-y-0.5'
                          : 'border-slate-900/15 dark:border-white/12 bg-white/60 dark:bg-white/[0.03] hover:border-slate-900 dark:hover:border-white/40'
                      }`}
                    >
                      {active && (
                        <span className="absolute top-0 left-0 right-0 h-0.5 bg-red-600 dark:bg-amber-400" />
                      )}
                      <ShinobiAvatar avatar={fighter.id} size="sm" sharp />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Two Game Selection Cards */}
        <section aria-label="Choose a game" className="grid lg:grid-cols-2 gap-7">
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
    <div className="relative h-full w-full flex flex-col justify-center px-6 pt-8 pb-4 gap-3 overflow-hidden select-none">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(251,191,36,0.28),transparent_58%)]"
      />
      <div className="relative z-10 font-mono text-xs sm:text-sm font-bold tracking-wider bg-black/65 border border-amber-400/30 px-3 py-1.5 truncate">
        <span className="text-emerald-400">strike fast like </span>
        <span className="bg-red-600/80 text-white px-0.5">t</span>
        <span className="text-slate-400">hunder_</span>
      </div>
      <div className="relative z-10 space-y-2">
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
