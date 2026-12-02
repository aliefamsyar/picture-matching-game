import { motion } from 'framer-motion'
import { Flame, Keyboard, Sparkles, Trophy, Zap } from 'lucide-react'
import { AnimeCardArt } from '../components/AnimeCardArt'
import { GameCard } from '../components/platform/GameCard'
import { Navbar } from '../components/platform/Navbar'
import { getAvatarMeta, SHINOBI_AVATARS, ShinobiAvatar } from '../components/ShinobiAvatar'
import { usePlatform } from '../context/PlatformContext'

function readTypoBestWpm(): number {
  try {
    const raw = window.localStorage.getItem('shinobi-brain-typo-records-v1')
    if (!raw) return 0
    const parsed = JSON.parse(raw) as { bestWpm?: unknown }
    return typeof parsed?.bestWpm === 'number' && parsed.bestWpm > 0
      ? Math.round(parsed.bestWpm)
      : 0
  } catch {
    return 0
  }
}

export function HomePage() {
  const { avatar, records, selectAvatar } = usePlatform()
  const activeFighter = getAvatarMeta(avatar)

  const bestSoloScore = Math.max(
    records.solo.easy.bestScore,
    records.solo.medium.bestScore,
    records.solo.hard.bestScore,
  )
  const typoBestWpm = readTypoBestWpm()

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-20 space-y-12 sm:space-y-14">
        {/* Hero Masthead with Japanese Torii Horizon & Fighter Switcher */}
        <section className="relative overflow-hidden border-b-2 border-slate-900 dark:border-white/15 pb-10 sm:pb-12">
          {/* Oversized Japanese Calligraphy Watermark */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-4 -top-8 font-black text-[160px] sm:text-[220px] leading-none text-slate-900/[0.045] dark:text-red-500/[0.08]"
          >
            忍脳
          </span>

          {/* Subtle Japanese Temple / Torii Silhouette along the lower horizon */}
          <svg
            aria-hidden="true"
            viewBox="0 0 900 110"
            preserveAspectRatio="none"
            className="pointer-events-none select-none absolute bottom-0 right-0 w-[340px] sm:w-[460px] h-24 opacity-[0.12] dark:opacity-[0.2] text-red-700 dark:text-red-500"
          >
            {/* Torii Gate */}
            <path
              d="M540 22 Q640 8 740 22 L734 32 Q640 20 546 32 Z"
              fill="currentColor"
            />
            <rect x="562" y="42" width="156" height="8" fill="currentColor" />
            <rect x="582" y="28" width="14" height="82" fill="currentColor" />
            <rect x="684" y="28" width="14" height="82" fill="currentColor" />
            <rect x="633" y="28" width="14" height="16" fill="currentColor" />
            {/* Distant Pagoda Tier */}
            <path d="M770 68 L830 50 L890 68 Z" fill="currentColor" />
            <rect x="792" y="68" width="76" height="14" fill="currentColor" />
            <path d="M760 88 L830 72 L900 88 Z" fill="currentColor" />
            <rect x="786" y="88" width="88" height="22" fill="currentColor" />
          </svg>

          <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-end">
            {/* Left: Main Platform Identity */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-8 space-y-4"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-[0.22em] px-2.5 py-1">
                  <Flame className="h-3 w-3" />
                  SHINOBI TRAINING COMPOUND
                </span>
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600 dark:text-amber-300/85">
                  忍脳道場 // 2 LIVE ARENAS
                </span>
              </div>

              <h1 className="font-naruto text-6xl sm:text-7xl lg:text-8xl text-slate-950 dark:text-white leading-[0.9] tracking-wider">
                SHINOBI{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-orange-500 to-amber-400">
                  BRAIN
                </span>
              </h1>

              <p className="text-base sm:text-xl font-bold text-slate-700 dark:text-slate-200 max-w-2xl leading-relaxed">
                Train Your Mind. Sharpen Your Skills. Become a Shinobi.
              </p>
            </motion.div>

            {/* Right: Compact Active Shinobi Profile Switcher */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="lg:col-span-4 space-y-2.5"
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.18em]">
                <span className="text-slate-500 dark:text-slate-400">ACTIVE SHINOBI</span>
                <span className="text-red-600 dark:text-amber-400">
                  {activeFighter.label} // {activeFighter.jp}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Select shinobi avatar across Shinobi Brain"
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
                      className={`relative flex flex-col items-center gap-1 p-1.5 border-2 transition-all cursor-pointer ${
                        active
                          ? 'border-slate-950 dark:border-amber-400 bg-orange-500/15 -translate-y-0.5'
                          : 'border-slate-900/15 dark:border-white/12 bg-white/60 dark:bg-white/[0.03] hover:border-slate-900 dark:hover:border-white/40'
                      }`}
                    >
                      {active && (
                        <span className="absolute top-0 left-0 right-0 h-0.5 bg-red-600 dark:bg-amber-400" />
                      )}
                      <ShinobiAvatar avatar={fighter.id} size="sm" sharp />
                      <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 leading-none truncate max-w-full">
                        {fighter.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Two Visually Distinct Game Selection Cards */}
        <section aria-label="Choose a shinobi training game" className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
              SELECT YOUR TRIAL // 試練選択
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-orange-600 dark:text-amber-300/90">
              SOLO · DAILY · MULTIPLAYER ARENAS
            </span>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* GAME 1: SHINOBIMATCH */}
            <GameCard
              indexLabel="01"
              jpStamp="記憶戦"
              title="SHINOBIMATCH"
              subtitle="MEMORY & OBSERVATION DUEL"
              description="Test your memory and sharpen your observation skills. Find matching pictures before your opponent—or before the timer runs out."
              features={[
                'Picture matching',
                'Memory challenges',
                'Multiple difficulty levels',
                'Score tracking',
              ]}
              ctaLabel="PLAY SHINOBIMATCH"
              to="/shinobimatch"
              accent="crimson"
              statLabel="BEST CHAKRA"
              statValue={bestSoloScore > 0 ? String(bestSoloScore) : 'READY'}
              artwork={<ShinobiMatchArtwork />}
            />

            {/* GAME 2: SHINOBI TYPO */}
            <GameCard
              indexLabel="02"
              jpStamp="速打戦"
              title="SHINOBI TYPO"
              subtitle="COMPETITIVE TYPING SPEED BATTLE"
              description="Test your typing speed, accuracy, and reflexes. Challenge yourself or compete against other shinobi in a typing battle."
              features={[
                'Single-player mode',
                'Multiplayer racing (2–4P)',
                'Typing speed measurement',
                'Accuracy tracking',
                'Live competition',
              ]}
              ctaLabel="PLAY SHINOBI TYPO"
              to="/shinobi-typo"
              accent="gold"
              statLabel="BEST WPM"
              statValue={typoBestWpm > 0 ? `${typoBestWpm} WPM` : 'NEW'}
              artwork={<ShinobiTypoArtwork />}
            />
          </div>
        </section>

        {/* Combined Dojo Statistics Strip (Local Storage — No Login Required) */}
        <section
          aria-label="Shinobi Brain personal statistics"
          className="border-y-2 border-slate-900/20 dark:border-white/15 py-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-slate-600 dark:text-slate-300">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              DOJO TELEMETRY // LOCAL PROFILE
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              AUTO-SAVED ON THIS DEVICE
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-y-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-900/15 dark:divide-white/12">
            <DojoMetric
              icon={<Sparkles className="h-3.5 w-3.5 text-orange-500" />}
              label="MATCH BEST"
              value={String(bestSoloScore)}
              accent="text-orange-600 dark:text-orange-400"
            />
            <DojoMetric
              icon={<Flame className="h-3.5 w-3.5 text-red-500" />}
              label="BEST COMBO"
              value={`x${records.bestComboStreak}`}
              accent="text-red-600 dark:text-red-400"
            />
            <DojoMetric
              icon={<Zap className="h-3.5 w-3.5 text-emerald-500" />}
              label="DAILY CLEARS"
              value={String(records.daily.totalDailyClears)}
              accent="text-emerald-600 dark:text-emerald-400"
            />
            <DojoMetric
              icon={<Trophy className="h-3.5 w-3.5 text-amber-500" />}
              label="HOKAGE WINS"
              value={String(records.race.raceWins)}
              accent="text-amber-600 dark:text-amber-300"
            />
            <DojoMetric
              icon={<Keyboard className="h-3.5 w-3.5 text-amber-400" />}
              label="TYPO BEST"
              value={typoBestWpm > 0 ? `${typoBestWpm} WPM` : '—'}
              accent="text-slate-950 dark:text-white"
            />
          </div>
        </section>
      </div>
    </div>
  )
}

function ShinobiMatchArtwork() {
  return (
    <div className="relative h-full w-full flex items-center justify-center overflow-hidden select-none">
      {/* Radial Crimson Sharingan Aura */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,rgba(239,68,68,0.34),transparent_62%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-25deg, rgba(249,115,22,0.4) 0px, rgba(249,115,22,0.4) 1px, transparent 1px, transparent 14px)',
        }}
      />

      {/* Fanned Real ShinobiMatch Seal Cards */}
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
      {/* Golden Moon / Katana Slash Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(251,191,36,0.28),transparent_58%)]"
      />

      {/* Stylized Live Text Highlight Sample */}
      <div className="relative z-10 font-mono text-xs sm:text-sm font-bold tracking-wider bg-black/65 border border-amber-400/30 px-3 py-1.5 truncate">
        <span className="text-emerald-400">strike fast like </span>
        <span className="bg-red-600/80 text-white px-0.5">t</span>
        <span className="text-slate-400">hunder across the hidden leaf_</span>
      </div>

      {/* Mini 3-Lane Shinobi Race Track Preview */}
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

interface DojoMetricProps {
  icon: React.ReactNode
  label: string
  value: string
  accent: string
}

function DojoMetric({ icon, label, value, accent }: DojoMetricProps) {
  return (
    <div className="pt-3 sm:pt-0 sm:px-4 first:pt-0 first:sm:pl-0 last:sm:pr-0">
      <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
        {icon}
        <span>{label}</span>
      </p>
      <p className={`font-naruto text-3xl tabular-nums leading-none mt-1.5 ${accent}`}>
        {value}
      </p>
    </div>
  )
}
