import { Flame } from 'lucide-react'
import { memo } from 'react'

interface WpmSpeedometerProps {
  wpm: number
  streak: number
  bestWpm: number
}

export const WpmSpeedometer = memo(function WpmSpeedometer({
  wpm,
  streak,
  bestWpm,
}: WpmSpeedometerProps) {
  const maxGauge = 140
  const clamped = Math.max(0, Math.min(maxGauge, wpm))
  const ratio = clamped / maxGauge
  // Semi-circle arc from -120deg to +120deg (240deg sweep)
  const needleAngle = -120 + ratio * 240
  const r = 40
  const arcLen = (240 / 360) * (2 * Math.PI * r)
  const dashOffset = arcLen * (1 - ratio)

  return (
    <div className="rounded-3xl border-2 border-slate-950/20 dark:border-amber-400/30 bg-white/90 dark:bg-[#140d1c]/90 px-4 py-3 flex items-center gap-3.5 shrink-0">
      <div className="relative h-20 w-24 flex items-center justify-center">
        <svg viewBox="0 0 104 88" className="h-20 w-24 overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="chakra-wpm-arc" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="52%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>
          {/* Track Arc */}
          <circle
            cx="52"
            cy="52"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arcLen} 999`}
            transform="rotate(150 52 52)"
            className="text-slate-200 dark:text-white/10"
          />
          {/* Active Chakra Arc */}
          <circle
            cx="52"
            cy="52"
            r={r}
            fill="none"
            stroke="url(#chakra-wpm-arc)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arcLen} 999`}
            strokeDashoffset={dashOffset}
            transform="rotate(150 52 52)"
            className="transition-all duration-200 ease-out"
          />
          {/* Needle */}
          <g
            transform={`translate(52 52) rotate(${needleAngle})`}
            className="transition-transform duration-200 ease-out"
          >
            <line
              x1="0"
              y1="4"
              x2="0"
              y2="-31"
              stroke="#f97316"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.5" />
          </g>
        </svg>
        <div className="pointer-events-none absolute bottom-0 inset-x-0 text-center">
          <span className="font-naruto text-2xl leading-none text-orange-600 dark:text-amber-300 tabular-nums">
            {wpm}
          </span>
        </div>
      </div>

      <div className="space-y-1 min-w-[76px]">
        <span className="block font-mono text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
          SPEED GAUGE
        </span>
        <p className="font-mono text-xs font-black text-slate-800 dark:text-white">
          PEAK {bestWpm > 0 ? bestWpm : '—'}
        </p>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-black uppercase ${
            streak >= 25
              ? 'bg-orange-500 text-slate-950'
              : 'bg-slate-900/10 dark:bg-white/10 text-slate-600 dark:text-slate-300'
          }`}
        >
          <Flame className="h-2.5 w-2.5" /> x{streak}
        </span>
      </div>
    </div>
  )
})
