const PETALS = [
  { left: '8%', delay: '-2s', duration: '15s', size: 12 },
  { left: '26%', delay: '-7s', duration: '17s', size: 11 },
  { left: '49%', delay: '-4s', duration: '16s', size: 13 },
  { left: '72%', delay: '-10s', duration: '18s', size: 11 },
  { left: '90%', delay: '-5s', duration: '15s', size: 12 },
]

const EMBERS = [
  { left: '16%', delay: '-1s', duration: '10s', size: 4, gold: true },
  { left: '45%', delay: '-4s', duration: '9s', size: 4, gold: false },
  { left: '78%', delay: '-6s', duration: '11s', size: 4, gold: true },
]

export function SakuraAmbientOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden select-none"
    >
      {PETALS.map((p, idx) => (
        <svg
          key={`petal-${idx}`}
          viewBox="0 0 24 24"
          className="sakura-drift absolute -top-6 text-rose-400/70 dark:text-rose-400/45"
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

      {EMBERS.map((e, idx) => (
        <span
          key={`ember-${idx}`}
          className={`ember-rise absolute bottom-0 rounded-full ${
            e.gold ? 'bg-amber-400/85' : 'bg-red-500/85'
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
