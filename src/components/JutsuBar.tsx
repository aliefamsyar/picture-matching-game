import { CloudFog, Eye, MessageCircle, Shuffle, Zap } from 'lucide-react'
import type { JutsuType, TauntId } from '../types/game'

export const TAUNT_OPTIONS: { id: TauntId; label: string; bubble: string }[] = [
  { id: 'yoow', label: 'YYOOWWWW!', bubble: '油 YYOOWWWW!!' },
  { id: 'dattebayo', label: 'Dattebayo!', bubble: 'DATTEBAYO!!' },
  { id: 'nani', label: 'Nani?!', bubble: 'NANI?!' },
  { id: 'tooslow', label: 'Too Slow!', bubble: 'TOO SLOW!!' },
]

interface JutsuBarProps {
  chakraProgress: number // 0..2 towards next charge
  jutsuCharges: number // 0..2 ready charges
  disabled?: boolean
  compact?: boolean
  ownerLabel?: string
  showTaunts?: boolean
  tauntCooldown?: boolean
  onCastJutsu: (jutsu: JutsuType) => void
  onSendTaunt?: (taunt: TauntId) => void
}

export function JutsuBar({
  chakraProgress,
  jutsuCharges,
  disabled = false,
  compact = false,
  ownerLabel,
  showTaunts = false,
  tauntCooldown = false,
  onCastJutsu,
  onSendTaunt,
}: JutsuBarProps) {
  const canCast = !disabled && jutsuCharges > 0

  return (
    <section
      className={
        compact
          ? 'rounded-2xl bg-amber-50/90 dark:bg-slate-900/80 border-2 border-slate-900/15 dark:border-red-500/25 p-2.5 flex flex-wrap items-center justify-between gap-2'
          : 'anime-panel p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3'
      }
    >
      {/* Chakra Charge Meter + Jutsu Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-xl bg-amber-100/90 dark:bg-slate-900 border-2 border-slate-900/20 dark:border-orange-400/30 px-2.5 py-1.5">
          <Zap
            className={`h-3.5 w-3.5 ${
              jutsuCharges > 0 ? 'text-orange-500 animate-pulse fill-current' : 'text-slate-400'
            }`}
          />
          <div className="space-y-0.5">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 leading-none">
              {ownerLabel ? `${ownerLabel} Jutsu: ` : 'Jutsu: '}
              <span className="text-orange-600 dark:text-orange-400">{jutsuCharges}/2</span>
            </p>
            <div className="flex items-center gap-1">
              {[0, 1, 2].map((slot) => {
                const filled = jutsuCharges > 0 || chakraProgress > slot
                return (
                  <span
                    key={slot}
                    className={`h-1.5 ${compact ? 'w-4' : 'w-6'} rounded-full transition-colors ${
                      filled ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  />
                )
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onCastJutsu('sharingan')}
          disabled={!canCast}
          title="Reveal 2 unmatched cards on your board for 2.2s"
          className={`anime-btn inline-flex items-center gap-1 rounded-xl bg-red-600 text-white font-black disabled:opacity-40 disabled:cursor-not-allowed ${
            compact ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{compact ? 'Peek' : '写輪眼 Peek'}</span>
        </button>

        <button
          type="button"
          onClick={() => onCastJutsu('smoke')}
          disabled={!canCast}
          title="Blast a 3s smoke bomb onto your rival's board (or stun AI)"
          className={`anime-btn inline-flex items-center gap-1 rounded-xl bg-slate-800 dark:bg-slate-700 text-amber-200 font-black disabled:opacity-40 disabled:cursor-not-allowed ${
            compact ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
          }`}
        >
          <CloudFog className="h-3.5 w-3.5" />
          <span>{compact ? 'Smoke' : '煙玉 Smoke'}</span>
        </button>

        <button
          type="button"
          onClick={() => onCastJutsu('genjutsu')}
          disabled={!canCast}
          title="Scramble your rival's unmatched cards (or disrupt AI)"
          className={`anime-btn inline-flex items-center gap-1 rounded-xl bg-purple-600 text-white font-black disabled:opacity-40 disabled:cursor-not-allowed ${
            compact ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
          }`}
        >
          <Shuffle className="h-3.5 w-3.5" />
          <span>{compact ? 'Shuffle' : '幻術 Shuffle'}</span>
        </button>
      </div>

      {/* Online Quick-Taunt Emotes */}
      {showTaunts && onSendTaunt && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 mr-1">
            <MessageCircle className="h-3.5 w-3.5" />
            Taunt:
          </span>
          {TAUNT_OPTIONS.map((taunt) => (
            <button
              key={taunt.id}
              type="button"
              onClick={() => onSendTaunt(taunt.id)}
              disabled={tauntCooldown}
              className="anime-btn rounded-xl bg-amber-300 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-black text-slate-900 dark:text-amber-200 disabled:opacity-50"
            >
              {taunt.label}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
