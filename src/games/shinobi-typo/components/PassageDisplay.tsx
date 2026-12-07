import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CloudFog, Eye, Flame, Shield, Zap } from 'lucide-react'
import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'

interface PassageDisplayProps {
  targetText: string
  typed: string
  title: string
  categoryLabel: string
  difficultyLabel: string
  hasError: boolean
  isFinished: boolean
  streak?: number
  blindedBy?: string | null
  blindRemainingMs?: number
  tsukuyomiBy?: string | null
  tsukuyomiRemainingMs?: number
  frozenBy?: string | null
  frozenRemainingMs?: number
  shieldRemainingMs?: number
  onFocusRequest: () => void
}

export const PassageDisplay = memo(function PassageDisplay({
  targetText,
  typed,
  title,
  categoryLabel,
  difficultyLabel,
  hasError,
  isFinished,
  streak = 0,
  blindedBy = null,
  blindRemainingMs = 0,
  tsukuyomiBy = null,
  tsukuyomiRemainingMs = 0,
  frozenBy = null,
  frozenRemainingMs = 0,
  shieldRemainingMs = 0,
  onFocusRequest,
}: PassageDisplayProps) {
  const chars = useMemo(() => targetText.split(''), [targetText])
  const containerRef = useRef<HTMLParagraphElement | null>(null)
  const activeSpanRef = useRef<HTMLSpanElement | null>(null)
  const [caretPos, setCaretPos] = useState<{ x: number; y: number; h: number } | null>(null)

  const isBlinded = blindRemainingMs > 0 && !isFinished
  const isTsukuyomi = tsukuyomiRemainingMs > 0 && !isFinished
  const isFrozen = frozenRemainingMs > 0 && !isFinished
  const isShielded = shieldRemainingMs > 0 && !isFinished
  const isOverdrive = streak >= 25 && !hasError && !isBlinded && !isFrozen && !isFinished

  useLayoutEffect(() => {
    const activeEl = activeSpanRef.current
    if (!activeEl || isFinished || isBlinded) {
      setCaretPos(null)
      return
    }
    setCaretPos({
      x: activeEl.offsetLeft,
      y: activeEl.offsetTop,
      h: activeEl.offsetHeight || 26,
    })
  }, [typed.length, targetText, isFinished, isBlinded])

  return (
    <section
      onClick={onFocusRequest}
      className={`relative overflow-hidden rounded-3xl border-2 p-5 sm:p-7 cursor-text select-none transition-all ${
        isFrozen
          ? 'border-sky-400 bg-sky-950/90 chidori-zap'
          : isBlinded
            ? 'border-purple-500 bg-slate-900/95'
            : isTsukuyomi
              ? 'border-red-500 bg-red-950/90 shadow-[0_0_32px_rgba(220,38,38,0.65)]'
              : isShielded
                ? 'border-amber-400 bg-amber-50/95 dark:bg-[#1a1510]/95 shadow-[0_0_28px_rgba(251,191,36,0.45)]'
                : hasError
                  ? 'border-red-600 bg-red-50/90 dark:bg-[#1e0c14]/95'
                  : isFinished
                    ? 'border-emerald-500 bg-emerald-50/90 dark:bg-[#0e1b18]/95'
                    : isOverdrive
                      ? 'border-orange-500 dark:border-amber-400 bg-white/95 dark:bg-[#180d1e]/95 shadow-[0_0_36px_rgba(249,115,22,0.55)]'
                      : 'border-slate-950 dark:border-white/20 bg-white/95 dark:bg-[#140d1c]/95 shadow-[0_16px_38px_-14px_rgba(15,23,42,0.45)]'
      }`}
    >
      {/* Passage Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-900/12 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-[0.18em] px-2.5 py-0.5">
            {difficultyLabel}
          </span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600 dark:text-amber-300">
            {categoryLabel}
          </span>
          <span className="font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500">
            // {title}
          </span>
          {streak >= 10 && !isFinished && (
            <span
              className={`inline-flex items-center gap-1 rounded-full font-mono text-[10px] font-black uppercase px-2.5 py-0.5 ${
                streak >= 40
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 animate-pulse'
                  : 'bg-orange-500/20 text-orange-600 dark:text-amber-300 border border-orange-500/40'
              }`}
            >
              <Flame className="h-3 w-3" />
              x{streak} {streak >= 40 ? 'OVERDRIVE' : streak >= 25 ? 'FLOW' : 'STREAK'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isShielded && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 font-mono text-[10px] font-black uppercase px-2.5 py-0.5">
              <Shield className="h-3 w-3" />
              SHIELD {(shieldRemainingMs / 1000).toFixed(1)}s
            </span>
          )}
          {isFrozen ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase tracking-wider text-cyan-300 animate-pulse">
              <Zap className="h-3.5 w-3.5" />
              CHIDORI · {(frozenRemainingMs / 1000).toFixed(1)}s
            </span>
          ) : isBlinded ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase tracking-wider text-amber-300 animate-pulse">
              <CloudFog className="h-3.5 w-3.5" />
              SMOKE · {(blindRemainingMs / 1000).toFixed(1)}s
            </span>
          ) : isTsukuyomi ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase tracking-wider text-red-300 animate-pulse">
              <Eye className="h-3.5 w-3.5" />
              TSUKUYOMI ({tsukuyomiBy ?? 'RIVAL'}) · {(tsukuyomiRemainingMs / 1000).toFixed(1)}s
            </span>
          ) : hasError ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase text-red-600 dark:text-red-400">
              <AlertCircle className="h-3.5 w-3.5" />
              FIX TYPO
            </span>
          ) : (
            <span className="font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500">
              {typed.length}/{targetText.length}
            </span>
          )}
        </div>
      </div>

      {/* Character-by-Character Highlighted Text + Smooth GPU Gliding Chakra Caret */}
      <div className={`relative ${isTsukuyomi ? 'tsukuyomi-wave' : ''}`}>
        <p
          ref={containerRef}
          aria-label="Typing passage"
          aria-hidden={isBlinded}
          className={`relative font-mono text-lg sm:text-xl md:text-[22px] leading-[1.9] tracking-wide break-words whitespace-pre-wrap transition-all duration-150 ${
            isBlinded ? 'opacity-0 blur-xl pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Smooth-Gliding GPU Chakra Caret */}
          {caretPos && (
            <span
              aria-hidden="true"
              style={{
                transform: `translate3d(${caretPos.x}px, ${caretPos.y}px, 0)`,
                height: `${caretPos.h}px`,
              }}
              className={`pointer-events-none absolute top-0 left-0 w-[3px] rounded-full will-change-transform transition-transform duration-75 ease-out ${
                hasError
                  ? 'bg-red-500 shadow-[0_0_12px_#ef4444]'
                  : isOverdrive
                    ? 'bg-amber-300 shadow-[0_0_14px_#fbbf24]'
                    : 'bg-orange-500 dark:bg-cyan-300 shadow-[0_0_10px_rgba(56,189,248,0.85)]'
              }`}
            >
              <span className="absolute -top-1 -left-[2.5px] h-2 w-2 rounded-full bg-amber-300" />
            </span>
          )}

          {chars.map((char, index) => {
            const isTyped = index < typed.length
            const isCurrent = index === typed.length && !isFinished
            const isCorrect = isTyped && typed[index] === char

            let cls = isTsukuyomi
              ? 'text-red-300/65'
              : 'text-slate-400 dark:text-slate-500'
            if (isTyped) {
              if (isCorrect) {
                cls = 'text-emerald-700 dark:text-emerald-400 font-semibold'
              } else {
                cls = 'bg-red-600/85 text-white font-bold rounded-[3px]'
              }
            } else if (isCurrent) {
              cls =
                'bg-amber-400/30 dark:bg-orange-500/25 text-slate-950 dark:text-white rounded-[3px]'
            }

            return (
              <span
                key={index}
                ref={isCurrent ? activeSpanRef : undefined}
                className={cls}
              >
                {char}
              </span>
            )
          })}
        </p>

        {/* 2-Second Shinobi Smoke Blind Fog Cloud Overlay */}
        <AnimatePresence>
          {isBlinded && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.14 }}
              role="status"
              aria-live="assertive"
              className="absolute inset-0 z-20 rounded-2xl flex flex-col items-center justify-center text-center bg-gradient-to-br from-slate-950/95 via-purple-950/92 to-red-950/95 border border-amber-400/30 p-4"
            >
              <CloudFog className="h-12 w-12 text-amber-300 animate-bounce mb-2" />
              <p className="font-naruto text-3xl sm:text-4xl text-white tracking-wider leading-none">
                SMOKE BLIND JUTSU!!
              </p>
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-amber-300 mt-1.5">
                {blindedBy ? `${blindedBy.toUpperCase()} SHROUDED YOUR SCROLL` : 'VISION BLOCKED'} ·{' '}
                {(blindRemainingMs / 1000).toFixed(1)}s
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 1.5-Second Chidori Electric Paralysis Banner */}
        <AnimatePresence>
          {isFrozen && !isBlinded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-0 z-10 rounded-2xl flex items-center justify-center bg-sky-950/55 backdrop-blur-[1px]"
            >
              <div className="rounded-2xl border-2 border-cyan-300 bg-slate-950/90 px-5 py-2.5 text-center shadow-[0_0_24px_rgba(56,189,248,0.85)]">
                <p className="font-naruto text-3xl text-cyan-300 tracking-wider leading-none flex items-center justify-center gap-2">
                  <Zap className="h-6 w-6 animate-pulse" />
                  CHIDORI FREEZE!!
                </p>
                <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-sky-200 mt-1">
                  PARALYZED BY {(frozenBy ?? 'RIVAL').toUpperCase()} ·{' '}
                  {(frozenRemainingMs / 1000).toFixed(1)}s
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
})
