import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CloudFog } from 'lucide-react'

interface PassageDisplayProps {
  targetText: string
  typed: string
  title: string
  categoryLabel: string
  difficultyLabel: string
  hasError: boolean
  isFinished: boolean
  blindedBy?: string | null
  blindRemainingMs?: number
  onFocusRequest: () => void
}

export function PassageDisplay({
  targetText,
  typed,
  title,
  categoryLabel,
  difficultyLabel,
  hasError,
  isFinished,
  blindedBy = null,
  blindRemainingMs = 0,
  onFocusRequest,
}: PassageDisplayProps) {
  const isBlinded = blindRemainingMs > 0 && !isFinished

  return (
    <section
      onClick={onFocusRequest}
      className={`relative overflow-hidden border-2 p-5 sm:p-7 cursor-text select-none transition-colors ${
        isBlinded
          ? 'border-purple-500 bg-slate-900/95'
          : hasError
            ? 'border-red-600 bg-red-50/90 dark:bg-[#1e0c14]/95'
            : isFinished
              ? 'border-emerald-500 bg-emerald-50/90 dark:bg-[#0e1b18]/95'
              : 'border-slate-950 dark:border-white/20 bg-white/95 dark:bg-[#140d1c]/95'
      } shadow-[5px_5px_0px_#0f172a] dark:shadow-[0_16px_38px_-14px_rgba(220,38,38,0.3)]`}
    >
      {/* Passage Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-900/12 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-red-600 text-white font-mono text-[10px] font-bold uppercase tracking-[0.18em] px-2 py-0.5">
            {difficultyLabel}
          </span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-600 dark:text-amber-300">
            {categoryLabel}
          </span>
          <span className="font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500">
            // {title}
          </span>
        </div>

        {isBlinded ? (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase tracking-wider text-amber-300 animate-pulse">
            <CloudFog className="h-3.5 w-3.5" />
            SMOKE BLIND · {(blindRemainingMs / 1000).toFixed(1)}s
          </span>
        ) : hasError ? (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase tracking-wider text-red-600 dark:text-red-400">
            <AlertCircle className="h-3.5 w-3.5" />
            FIX RED TYPO TO FINISH
          </span>
        ) : (
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {typed.length}/{targetText.length} CHARS
          </span>
        )}
      </div>

      {/* Character-by-Character Highlighted Text (Concealed completely during 2s Smoke Blind) */}
      <div className="relative">
        <p
          aria-label="Typing passage"
          aria-hidden={isBlinded}
          className={`font-mono text-lg sm:text-xl md:text-[22px] leading-[1.9] tracking-wide break-words whitespace-pre-wrap transition-all duration-150 ${
            isBlinded ? 'opacity-0 blur-xl pointer-events-none' : 'opacity-100'
          }`}
        >
          {targetText.split('').map((char, index) => {
            const isTyped = index < typed.length
            const isCurrent = index === typed.length && !isFinished
            const isCorrect = isTyped && typed[index] === char

            let cls = 'text-slate-400 dark:text-slate-500'
            if (isTyped) {
              if (isCorrect) {
                cls = 'text-emerald-700 dark:text-emerald-400 font-semibold'
              } else {
                cls = 'bg-red-600/85 text-white font-bold rounded-[2px]'
              }
            } else if (isCurrent) {
              cls =
                'bg-amber-400/40 dark:bg-orange-500/35 text-slate-950 dark:text-white border-b-2 border-orange-500 dark:border-amber-400'
            }

            return (
              <span key={index} className={cls}>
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
              className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center bg-gradient-to-br from-slate-950/95 via-purple-950/92 to-red-950/95 border border-amber-400/30 p-4"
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
      </div>
    </section>
  )
}
