import { AnimatePresence, motion } from 'framer-motion'
import { Check, Crown, Home, RotateCcw, Send, Share2, Sparkles, Star, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ShinobiAvatarId } from '../types/game'
import {
  loadShinobiCallsign,
  submitMatchLeaderboardScore,
  type MatchLeaderboardCategory,
  type SubmitMatchScorePayload,
} from '../utils/matchLeaderboard'
import { ShinobiAvatar } from './ShinobiAvatar'

interface VictoryModalProps {
  open: boolean
  jpTag: string
  title: string
  subtitle: string
  stats: { label: string; value: string }[]
  primaryLabel: string
  onPrimaryAction: () => void
  onBackToMenu: () => void
  isDefeat?: boolean
  newRecordBadge?: string | null
  avatar?: ShinobiAvatarId
  shareText?: string | null
  leaderboardPayload?: Omit<SubmitMatchScorePayload, 'playerName'> & { defaultName: string } | null
  onOpenLeaderboard?: (category: MatchLeaderboardCategory) => void
}

const CELEBRATION_LEAVES = [
  { id: 1, left: '8%', delay: 0, color: 'bg-orange-400', size: 'h-3 w-4' },
  { id: 2, left: '18%', delay: 0.15, color: 'bg-amber-300', size: 'h-3 w-3' },
  { id: 3, left: '28%', delay: 0.08, color: 'bg-red-500', size: 'h-2.5 w-4' },
  { id: 4, left: '42%', delay: 0.22, color: 'bg-emerald-400', size: 'h-3 w-3' },
  { id: 5, left: '56%', delay: 0.05, color: 'bg-orange-500', size: 'h-3 w-4' },
  { id: 6, left: '68%', delay: 0.18, color: 'bg-yellow-300', size: 'h-3 w-3' },
  { id: 7, left: '80%', delay: 0.1, color: 'bg-sky-400', size: 'h-2.5 w-4' },
  { id: 8, left: '90%', delay: 0.25, color: 'bg-red-400', size: 'h-3 w-4' },
]

export function VictoryModal({
  open,
  jpTag,
  title,
  subtitle,
  stats,
  primaryLabel,
  onPrimaryAction,
  onBackToMenu,
  isDefeat = false,
  newRecordBadge = null,
  avatar,
  shareText = null,
  leaderboardPayload = null,
  onOpenLeaderboard,
}: VictoryModalProps) {
  const [copiedShare, setCopiedShare] = useState(false)
  const [callsign, setCallsign] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [postedRank, setPostedRank] = useState<number | null>(null)
  const [didPost, setDidPost] = useState(false)

  useEffect(() => {
    if (open && leaderboardPayload) {
      setCallsign(loadShinobiCallsign(leaderboardPayload.defaultName))
      setSubmitting(false)
      setPostedRank(null)
      setDidPost(false)
    }
  }, [open, leaderboardPayload])

  const handleSubmitLeaderboard = async () => {
    if (!leaderboardPayload || submitting || didPost) return
    setSubmitting(true)
    const res = await submitMatchLeaderboardScore({
      category: leaderboardPayload.category,
      dateKey: leaderboardPayload.dateKey,
      playerName: callsign.trim() || leaderboardPayload.defaultName,
      avatar: leaderboardPayload.avatar,
      score: leaderboardPayload.score,
      elapsedSeconds: leaderboardPayload.elapsedSeconds,
      accuracy: leaderboardPayload.accuracy,
      moves: leaderboardPayload.moves,
    })
    setSubmitting(false)
    setDidPost(res.ok)
    setPostedRank(res.rank)
  }

  const handleCopyShare = async () => {
    if (!shareText) return
    try {
      await navigator.clipboard.writeText(shareText)
      setCopiedShare(true)
      window.setTimeout(() => setCopiedShare(false), 2000)
    } catch {
      setCopiedShare(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-modal-title"
        >
          {!isDefeat && (
            <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
              {CELEBRATION_LEAVES.map((leaf) => (
                <motion.span
                  key={leaf.id}
                  initial={{ y: -30, opacity: 0, rotate: 0 }}
                  animate={{
                    y: ['0vh', '105vh'],
                    opacity: [0, 1, 1, 0],
                    rotate: [0, 180, 360],
                    x: [0, 24, -18, 12],
                  }}
                  transition={{
                    duration: 3.4,
                    delay: leaf.delay,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  style={{ left: leaf.left }}
                  className={`absolute top-0 rounded-full border border-slate-900/30 ${leaf.color} ${leaf.size}`}
                />
              ))}
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, scale: 0.82, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 12 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="anime-panel w-full max-w-md p-6 sm:p-8 text-center space-y-5 relative z-10 overflow-hidden"
          >
            <div className="flex items-center justify-center gap-3">
              {avatar && <ShinobiAvatar avatar={avatar} size="lg" />}
              <motion.div
                animate={isDefeat ? undefined : { rotate: [-4, 4, -4], scale: [1, 1.06, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className={`h-14 w-14 rounded-2xl border-2 border-slate-900 flex items-center justify-center shadow-[3px_3px_0px_#0f172a] ${
                  isDefeat
                    ? 'bg-gradient-to-br from-slate-600 to-red-700 text-white'
                    : 'bg-gradient-to-br from-orange-400 via-amber-400 to-red-500 text-slate-900'
                }`}
              >
                {isDefeat ? <Sparkles className="h-7 w-7" /> : <Crown className="h-7 w-7" />}
              </motion.div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-block -skew-x-6 rounded-lg bg-red-600 border border-slate-900 px-3 py-0.5 text-xs font-black tracking-widest text-white uppercase">
                  {jpTag}
                </span>
                {newRecordBadge && (
                  <span className="inline-flex items-center gap-1 -skew-x-6 rounded-lg bg-amber-300 border border-slate-900 px-2.5 py-0.5 text-xs font-black text-slate-900 uppercase">
                    <Star className="h-3 w-3 fill-current" />
                    {newRecordBadge}
                  </span>
                )}
              </div>
              <h2
                id="victory-modal-title"
                className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white"
              >
                {title}
              </h2>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{subtitle}</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {stats.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border-2 border-slate-900/15 dark:border-red-500/25 bg-amber-50/75 dark:bg-slate-900/70 p-3"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.label}
                  </p>
                  <p className="text-lg font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {leaderboardPayload && !isDefeat && (
              <div className="rounded-2xl border-2 border-amber-400/70 dark:border-amber-400/45 bg-amber-100/75 dark:bg-amber-500/10 p-3 space-y-2 text-left">
                {didPost ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black uppercase text-amber-800 dark:text-amber-300">
                      <Trophy className="h-4 w-4 text-amber-500" />
                      {postedRank ? `RANK #${postedRank} POSTED!` : 'SCORE POSTED!'}
                    </span>
                    {onOpenLeaderboard && (
                      <button
                        type="button"
                        onClick={() => onOpenLeaderboard(leaderboardPayload.category)}
                        className="rounded-xl border-2 border-slate-950 bg-amber-400 hover:bg-orange-400 text-slate-950 px-3 py-1 font-mono text-[11px] font-black uppercase cursor-pointer"
                      >
                        LEADERBOARD →
                      </button>
                    )}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      void handleSubmitLeaderboard()
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={callsign}
                      onChange={(e) => setCallsign(e.target.value)}
                      maxLength={16}
                      placeholder="Shinobi name"
                      aria-label="Leaderboard nickname"
                      className="min-w-0 flex-1 rounded-xl border-2 border-slate-900/25 dark:border-white/20 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="anime-btn shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 text-slate-950 font-black px-3.5 py-1.5 text-xs uppercase disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{submitting ? '...' : 'POST'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {shareText && (
              <button
                type="button"
                onClick={handleCopyShare}
                className="anime-btn w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 text-slate-950 font-black py-2.5 px-4 text-sm"
              >
                {copiedShare ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                <span>{copiedShare ? 'Result Card Copied!' : 'Copy Share Card (WhatsApp / Discord)'}</span>
              </button>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onPrimaryAction}
                className="anime-btn flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-black py-3 px-4"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{primaryLabel}</span>
              </button>

              <button
                type="button"
                onClick={onBackToMenu}
                className="anime-btn inline-flex items-center justify-center gap-2 rounded-2xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold py-3 px-4"
              >
                <Home className="h-4 w-4" />
                <span>Village</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
