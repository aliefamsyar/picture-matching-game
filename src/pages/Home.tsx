import { motion } from 'framer-motion'
import { Cloud, Flame, Swords, Zap } from 'lucide-react'
import { AnimeCardArt } from '../components/AnimeCardArt'
import { GameCard } from '../components/platform/GameCard'
import { Navbar } from '../components/platform/Navbar'
import { PlatformStats } from '../components/platform/PlatformStats'
import { getAvatarMeta, SHINOBI_AVATARS, ShinobiAvatar } from '../components/ShinobiAvatar'
import { usePlatform } from '../context/PlatformContext'

export function HomePage() {
  const { avatar, records, typoRecords, sagaProfile, selectAvatar } = usePlatform()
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

      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-16 space-y-10 sm:space-y-12">
        {/* Centered Title-Screen Hero Floating Among Konoha Clouds */}
        <section className="relative flex flex-col items-center text-center pt-1 sm:pt-3 pb-1 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-2.5 flex flex-col items-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-slate-950/80 dark:border-amber-200/35 bg-gradient-to-r from-red-600 to-orange-500 text-white font-mono text-[10px] font-bold uppercase tracking-[0.2em] px-3.5 py-1 shadow-[0_6px_18px_rgba(220,38,38,0.45)]">
              <Cloud className="h-3 w-3 fill-white/90" />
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

            <p className="inline-block rounded-full bg-slate-950/60 backdrop-blur-md border border-white/20 px-5 py-1.5 text-xs sm:text-sm font-bold text-amber-50 shadow-lg">
              Train Your Mind. Sharpen Your Skills. Become a Shinobi.
            </p>
          </motion.div>

          {/* Billowing Cloud Avatar Pod */}
          <div className="relative pt-4">
            {/* Seamless top cloud puffs rising above the avatar pod */}
            <svg
              aria-hidden="true"
              viewBox="0 0 260 32"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-56 h-8 z-20 overflow-visible text-white/90 dark:text-[#180f28]"
            >
              <path
                d="M28 32 C32 16 54 10 74 18 C88 4 122 2 142 14 C162 2 196 6 208 20 C222 16 234 22 236 32 Z"
                fill="currentColor"
              />
              <path
                d="M30 29 C34 16 54 10 74 18 C88 4 122 2 142 14 C162 2 196 6 208 20 C222 16 232 22 234 29"
                fill="none"
                stroke="rgba(253, 230, 138, 0.35)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>

            <div className="relative z-10 inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border-2 border-slate-950/25 dark:border-amber-200/25 bg-white/86 dark:bg-[#180f28]/88 backdrop-blur-md px-5 py-2 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.5)]">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-red-600 dark:text-amber-300 pl-1 pr-0.5">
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
                      className={`relative flex items-center justify-center p-1 rounded-full border-2 transition-transform cursor-pointer ${
                        active
                          ? 'border-orange-500 dark:border-amber-300 bg-orange-500/20 scale-110 shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                          : 'border-slate-900/15 dark:border-white/15 bg-white/75 dark:bg-white/[0.06] hover:scale-105 hover:border-orange-400'
                      }`}
                    >
                      <ShinobiAvatar avatar={fighter.id} size="xs" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Three Billowing Cloud Game Cards */}
        <section aria-label="Choose a game" className="grid md:grid-cols-2 lg:grid-cols-3 gap-7 pt-2">
          <GameCard
            indexLabel="01"
            jpStamp="記憶戦"
            title="SHINOBIMATCH"
            description="Flip cards, chain combos, and beat up to 6 shinobi."
            tags={['4×4 → 6×6', '3 Ninja Scrolls', '2–6P Race', 'Leaderboard']}
            ctaLabel="PLAY MATCH"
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
            tags={['50 Scrolls', 'Seal Blitz', '2–6P Live', 'Leaderboard']}
            ctaLabel="PLAY TYPO"
            to="/shinobi-typo"
            accent="gold"
            statLabel="BEST WPM"
            statValue={typoBestWpm > 0 ? `${typoBestWpm}` : 'NEW'}
            artwork={<ShinobiTypoArtwork />}
          />

          <GameCard
            indexLabel="03"
            jpStamp="忍伝戦"
            title="SHINOBI SAGA"
            description="Turn-based elemental RPG battles, boss hunts, leveling, and 1v1 PvP."
            tags={['3 Summons', 'Endless Tower', '6 Bosses', '1v1 PvP']}
            ctaLabel="PLAY SAGA"
            to="/shinobi-saga"
            accent="cyan"
            statLabel="LEVEL"
            statValue={`LV.${sagaProfile.level}`}
            artwork={<ShinobiSagaArtwork />}
          />
        </section>

        {/* Billowing Cloud Combined Stats */}
        <PlatformStats
          matchRecords={records}
          typoRecords={typoRecords}
          sagaProfile={sagaProfile}
        />
      </div>
    </div>
  )
}

function ShinobiMatchArtwork() {
  return (
    <div className="relative h-full w-full flex items-center justify-center overflow-hidden select-none pb-3">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,rgba(239,68,68,0.34),transparent_62%)]"
      />
      <div className="relative flex items-center justify-center translate-y-2">
        <div className="w-19 h-24 -mr-4 -rotate-12 group-hover:-rotate-16 group-hover:-translate-x-2 transition-transform duration-300 rounded-2xl border-2 border-slate-950 bg-gradient-to-br from-orange-400 to-red-600 shadow-[4px_4px_0px_#000] flex items-center justify-center">
          <AnimeCardArt artId="kitsune" className="w-11 h-11" />
        </div>
        <div className="relative z-10 w-22 h-28 -translate-y-2 group-hover:-translate-y-4 transition-transform duration-300 rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-red-700 via-red-900 to-slate-950 shadow-[5px_5px_0px_#000] flex items-center justify-center">
          <AnimeCardArt artId="slime" className="w-13 h-13" />
        </div>
        <div className="w-19 h-24 -ml-4 rotate-12 group-hover:rotate-16 group-hover:translate-x-2 transition-transform duration-300 rounded-2xl border-2 border-slate-950 bg-gradient-to-br from-sky-400 to-blue-700 shadow-[4px_4px_0px_#000] flex items-center justify-center">
          <AnimeCardArt artId="mecha" className="w-11 h-11" />
        </div>
      </div>
    </div>
  )
}

function ShinobiTypoArtwork() {
  const lanes = [
    { avatar: 'naruto' as const, pct: '78%', color: 'bg-gradient-to-r from-orange-500 to-amber-400' },
    { avatar: 'sasuke' as const, pct: '64%', color: 'bg-gradient-to-r from-red-600 to-rose-400' },
    { avatar: 'kakashi' as const, pct: '52%', color: 'bg-gradient-to-r from-amber-400 to-yellow-300' },
  ]

  return (
    <div className="relative h-full w-full flex flex-col justify-end px-6 pt-10 pb-6 gap-2 overflow-hidden select-none">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(251,191,36,0.28),transparent_58%)]"
      />
      <div className="relative z-10 shrink-0 rounded-full font-mono text-xs font-bold tracking-wider bg-black/70 border border-amber-400/35 px-3.5 py-1 truncate">
        <span className="text-emerald-400">strike fast like </span>
        <span className="rounded bg-red-600/85 text-white px-0.5">t</span>
        <span className="text-slate-400">hunder_</span>
      </div>
      <div className="relative z-10 shrink-0 space-y-1.5">
        {lanes.map((lane) => (
          <div key={lane.avatar} className="flex items-center gap-2.5">
            <ShinobiAvatar avatar={lane.avatar} size="xs" />
            <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden border border-white/15">
              <div
                className={`h-full rounded-full ${lane.color} group-hover:brightness-125 transition-all duration-300`}
                style={{ width: lane.pct }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ShinobiSagaArtwork() {
  return (
    <div className="relative h-full w-full flex items-center justify-center overflow-hidden select-none pb-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(34,211,238,0.34),transparent_62%)]"
      />
      <div className="relative flex items-center gap-4 translate-y-2">
        <div className="flex flex-col items-center gap-1 group-hover:translate-x-1 transition-transform">
          <div className="rounded-full p-1 border-2 border-orange-400 bg-orange-500/20 shadow-[0_0_18px_rgba(249,115,22,0.55)]">
            <ShinobiAvatar avatar="naruto" size="md" />
          </div>
          <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-black text-orange-300">
            <Flame className="h-2.5 w-2.5" /> 火
          </span>
        </div>

        <div className="h-11 w-11 rounded-full border-2 border-cyan-300 bg-slate-950/85 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.7)] group-hover:scale-110 transition-transform">
          <Swords className="h-5 w-5 text-cyan-300" />
        </div>

        <div className="flex flex-col items-center gap-1 group-hover:-translate-x-1 transition-transform">
          <div className="rounded-full p-1 border-2 border-cyan-400 bg-cyan-500/20 shadow-[0_0_18px_rgba(34,211,238,0.55)]">
            <ShinobiAvatar avatar="sasuke" size="md" />
          </div>
          <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-black text-cyan-300">
            <Zap className="h-2.5 w-2.5" /> 雷
          </span>
        </div>
      </div>
    </div>
  )
}
