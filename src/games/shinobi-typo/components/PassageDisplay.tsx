import { AlertCircle } from 'lucide-react'

interface PassageDisplayProps {
  targetText: string
  typed: string
  title: string
  categoryLabel: string
  difficultyLabel: string
  hasError: boolean
  isFinished: boolean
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
  onFocusRequest,
}: PassageDisplayProps) {
  return (
    <section
      onClick={onFocusRequest}
      className={`relative border-2 p-5 sm:p-7 cursor-text select-none transition-colors ${
        hasError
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

        {hasError ? (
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

      {/* Character-by-Character Highlighted Text (Green / Red / Grey) */}
      <p
        aria-label="Typing passage"
        className="font-mono text-lg sm:text-xl md:text-[22px] leading-[1.9] tracking-wide break-words whitespace-pre-wrap"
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
              cls =
                char === ' '
                  ? 'bg-red-600/85 text-white rounded-[2px]'
                  : 'bg-red-600/85 text-white font-bold rounded-[2px]'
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
    </section>
  )
}
