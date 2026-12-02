import { AnimatePresence, motion } from 'framer-motion'
import type { ShinobiAvatarId } from '../types/game'
import { ShinobiAvatar } from './ShinobiAvatar'

export interface TauntBubbleState {
  id: string
  fromName: string
  fromAvatar: ShinobiAvatarId
  text: string
}

interface TauntBubbleProps {
  taunt: TauntBubbleState | null
}

export function TauntBubble({ taunt }: TauntBubbleProps) {
  return (
    <AnimatePresence>
      {taunt && (
        <motion.div
          key={taunt.id}
          initial={{ opacity: 0, x: 40, scale: 0.85 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 30, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="fixed bottom-6 right-5 z-50 pointer-events-none max-w-xs"
          role="status"
          aria-live="polite"
        >
          <div className="rounded-3xl rounded-br-sm bg-white dark:bg-[#1e142d] border-3 border-slate-950 dark:border-orange-400 px-4 py-3 shadow-[5px_5px_0px_#0f172a] flex items-center gap-3">
            <ShinobiAvatar avatar={taunt.fromAvatar} size="md" />
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400 truncate">
                {taunt.fromName} shouts:
              </p>
              <p className="font-naruto text-2xl text-slate-950 dark:text-yellow-200 leading-none mt-0.5">
                {taunt.text}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
