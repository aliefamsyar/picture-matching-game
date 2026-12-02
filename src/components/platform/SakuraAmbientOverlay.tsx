const PETALS = [
  { left: '6%', delay: '-2s', duration: '14s', size: 13 },
  { left: '19%', delay: '-8s', duration: '17s', size: 11 },
  { left: '34%', delay: '-4s', duration: '15s', size: 14 },
  { left: '51%', delay: '-11s', duration: '18s', size: 12 },
  { left: '68%', delay: '-6s', duration: '16s', size: 15 },
  { left: '83%', delay: '-13s', duration: '15s', size: 11 },
  { left: '93%', delay: '-3s', duration: '19s', size: 13 },
]

const EMBERS = [
  { left: '12%', delay: '-1s', duration: '9s', size: 4, gold: true },
  { left: '28%', delay: '-5s', duration: '11s', size: 5, gold: false },
  { left: '44%', delay: '-3s', duration: '8s', size: 3, gold: true },
  { left: '61%', delay: '-7s', duration: '10s', size: 5, gold: false },
  { left: '77%', delay: '-2s', duration: '9.5s', size: 4, gold: true },
  { left: '89%', delay: '-6s', duration: '12s', size: 4, gold: false },
]

export function SakuraAmbientOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden select-none"
    >
      {/* Drifting Japanese Sakura Petals */}
      {PETALS.map((p, idx) => (
        <svg
          key={`petal-${idx}`}
          viewBox="0 0 24 24"
          className="sakura-drift absolute -top-6 text-rose-400/75 dark:text-rose-400/55"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          <path
            d="M12 2 C16 6 20 11 16 18 C13 21 12 22 12 22 C12 22 11 21 8 18 C4 11 8 6 12 2 Z"
            fill="currentColor"
          />
        </svg>
      ))}

      {/* Rising Crimson & Gold Chakra Sparks */}
      {EMBERS.map((e, idx) => (
        <span
          key={`ember-${idx}`}
          className={`ember-rise absolute bottom-0 rounded-full ${
            e.gold
              ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]'
              : 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.9)]'
          }`}
          style={{
            left: e.left,
            width: e.size,
            height: e.size,
            animationDelay: e.delay,
            animationDuration: e.duration,
          }}
        />
      ))}
    </div>
  )
}
