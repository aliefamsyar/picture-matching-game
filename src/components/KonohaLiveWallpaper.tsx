interface LeafParticle {
  id: number
  left: string
  delay: string
  duration: string
  size: number
  variant: 'konoha' | 'sakura' | 'ember'
}

const LEAF_PARTICLES: LeafParticle[] = [
  { id: 1, left: '4%', delay: '0s', duration: '14s', size: 30, variant: 'konoha' },
  { id: 2, left: '14%', delay: '-5s', duration: '17s', size: 22, variant: 'sakura' },
  { id: 3, left: '24%', delay: '-11s', duration: '15s', size: 28, variant: 'konoha' },
  { id: 4, left: '36%', delay: '-3s', duration: '19s', size: 20, variant: 'ember' },
  { id: 5, left: '48%', delay: '-8s', duration: '16s', size: 32, variant: 'konoha' },
  { id: 6, left: '60%', delay: '-13s', duration: '18s', size: 24, variant: 'sakura' },
  { id: 7, left: '72%', delay: '-2s', duration: '15s', size: 28, variant: 'konoha' },
  { id: 8, left: '83%', delay: '-9s', duration: '20s', size: 22, variant: 'ember' },
  { id: 9, left: '92%', delay: '-6s', duration: '16s', size: 30, variant: 'konoha' },
  { id: 10, left: '30%', delay: '-14s', duration: '21s', size: 18, variant: 'sakura' },
  { id: 11, left: '67%', delay: '-4s', duration: '17s', size: 26, variant: 'konoha' },
  { id: 12, left: '53%', delay: '-12s', duration: '19s', size: 18, variant: 'ember' },
]

export function KonohaLiveWallpaper() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Sunlit Chakra Orb (Day) / Blood-Red Tsukuyomi Moon (Akatsuki Night) */}
      <div className="absolute -top-12 right-8 sm:right-20 h-44 w-44 sm:h-56 sm:w-56 rounded-full bg-gradient-to-br from-amber-200/70 via-orange-300/40 to-transparent dark:from-red-600/45 dark:via-red-800/30 dark:to-transparent blur-md transition-colors duration-500" />
      <div className="hidden dark:block absolute top-8 right-12 sm:right-24 h-24 w-24 sm:h-32 sm:w-32 rounded-full bg-gradient-to-br from-red-500/80 to-rose-900/80 border-2 border-red-400/50 shadow-[0_0_55px_rgba(220,38,38,0.65)]" />

      {/* Rotating Giant Translucent Konoha Leaf Spiral Crest */}
      <svg
        viewBox="0 0 200 200"
        className="konoha-spin absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] text-orange-500/[0.06] dark:text-red-500/[0.08]"
      >
        <circle cx="100" cy="100" r="84" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="14 10" />
        <path
          d="M100 100 C100 84 118 82 122 100 C126 122 100 134 80 124 C56 112 52 78 74 58 C98 34 140 42 154 74 L174 58 L154 104"
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M46 136 L74 120" stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
      </svg>

      {/* Drifting Konoha / Akatsuki Clouds */}
      <svg
        viewBox="0 0 120 60"
        className="konoha-cloud-slow absolute top-16 left-0 w-36 sm:w-48 text-orange-400/20 dark:text-red-600/25"
      >
        <path
          d="M22 48 C10 48 8 34 19 31 C21 16 42 10 54 20 C67 14 86 22 83 35 C95 38 92 49 78 49 Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
      <svg
        viewBox="0 0 120 60"
        className="konoha-cloud-fast absolute top-44 left-0 w-28 sm:w-40 text-amber-500/20 dark:text-red-500/20"
      >
        <path
          d="M22 48 C10 48 8 34 19 31 C21 16 42 10 54 20 C67 14 86 22 83 35 C95 38 92 49 78 49 Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>

      {/* Swirling Live Konoha Leaves, Sakura Petals & Chakra Embers */}
      {LEAF_PARTICLES.map((leaf) => (
        <div
          key={leaf.id}
          className="konoha-leaf-fall absolute -top-12"
          style={{
            left: leaf.left,
            animationDelay: leaf.delay,
            animationDuration: leaf.duration,
          }}
        >
          {leaf.variant === 'konoha' ? (
            <svg
              viewBox="0 0 40 40"
              width={leaf.size}
              height={leaf.size}
              className="text-emerald-600/55 dark:text-orange-400/55 drop-shadow-sm"
            >
              <path
                d="M8 32 C8 14 20 6 34 6 C32 22 24 32 8 32 Z"
                fill="currentColor"
                stroke="#0f172a"
                strokeWidth="1.6"
              />
              <path d="M9 31 L30 10" stroke="#fef3c7" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
            </svg>
          ) : leaf.variant === 'sakura' ? (
            <svg
              viewBox="0 0 32 32"
              width={leaf.size}
              height={leaf.size}
              className="text-pink-400/65 dark:text-rose-400/55"
            >
              <path
                d="M16 4 C24 8 25 22 16 28 C7 22 8 8 16 4 Z"
                fill="currentColor"
              />
            </svg>
          ) : (
            <span
              className="block rounded-full bg-orange-400/65 dark:bg-red-500/70 shadow-[0_0_12px_rgba(249,115,22,0.75)]"
              style={{ width: leaf.size * 0.42, height: leaf.size * 0.42 }}
            />
          )}
        </div>
      ))}

      {/* Hidden Leaf Village Mountain & Rooftop Horizon Silhouette */}
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-28 sm:h-40 text-orange-900/[0.08] dark:text-red-950/60"
      >
        {/* Distant Hokage Rock Mountains */}
        <path
          d="M0 170 L120 95 L260 135 L420 70 L600 130 L780 65 L970 120 L1140 75 L1310 135 L1440 90 L1440 220 L0 220 Z"
          fill="currentColor"
        />
        {/* Konoha Village Pagoda & Rooftop Silhouette */}
        <path
          d="M0 220 L0 185 L85 185 L105 162 L135 162 L155 185 L270 185 L285 165 L350 165 L365 185 L520 185 L545 148 L565 148 L575 135 L585 148 L605 148 L630 185 L830 185 L855 158 L925 158 L950 185 L1120 185 L1140 155 L1195 155 L1215 185 L1340 185 L1365 162 L1440 162 L1440 220 Z"
          fill="currentColor"
          opacity="0.75"
        />
      </svg>
    </div>
  )
}
