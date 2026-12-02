import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  CloudFog,
  Copy,
  Crown,
  Eye,
  Link2,
  LogOut,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getAvatarMeta, ShinobiAvatar } from '../../../components/ShinobiAvatar'
import { usePlatform } from '../../../context/PlatformContext'
import { buildInviteUrl } from '../../../utils/room'
import {
  playGenjutsuSound,
  playLevelUpSound,
  playMismatchSound,
  playSmokeBombSound,
} from '../../../utils/sound'
import { TYPO_CATEGORIES, TYPO_DIFFICULTIES } from '../data/passages'
import { loadActiveSession, useTypoMultiplayer } from '../hooks/useTypoMultiplayer'
import { useTypingEngine } from '../hooks/useTypingEngine'
import type { TypoSkillId } from '../types/multiplayer'
import type { RaceTrackRacer, TypoCategory, TypoDifficulty } from '../types/typo'
import { formatRaceTime } from '../utils/scoring'
import { recordTypoRun } from '../utils/storage'
import { PassageDisplay } from './PassageDisplay'
import { RaceTrack } from './RaceTrack'
import { TypoBurstOverlay, type TypoBurstState } from './TypoBurstOverlay'

const SKILL_CARDS: {
  id: TypoSkillId
  hotkey: string
  jp: string
  label: string
  effect: string
  btnClass: string
  icon: typeof CloudFog
}[] = [
  {
    id: 'blind',
    hotkey: 'Alt+1',
    jp: '煙玉',
    label: 'Smoke Blind',
    effect: '2.0s Fog',
    btnClass: 'from-purple-700 via-slate-800 to-purple-900 border-purple-400/70 text-white',
    icon: CloudFog,
  },
  {
    id: 'tsukuyomi',
    hotkey: 'Alt+2',
    jp: '月読',
    label: 'Tsukuyomi',
    effect: '2.5s Wave',
    btnClass: 'from-red-700 via-rose-600 to-red-900 border-red-300/70 text-white',
    icon: Eye,
  },
  {
    id: 'freeze',
    hotkey: 'Alt+3',
    jp: '雷切',
    label: 'Chidori Freeze',
    effect: '1.5s Lock',
    btnClass: 'from-sky-500 via-blue-600 to-indigo-700 border-cyan-300/80 text-white',
    icon: Zap,
  },
  {
    id: 'clone',
    hotkey: 'Alt+4',
    jp: '影分身',
    label: 'Shadow Clone',
    effect: '+10 Chars & 3s Shield',
    btnClass: 'from-amber-400 via-orange-500 to-amber-500 border-slate-950 text-slate-950',
    icon: Shield,
  },
]

interface MultiplayerArenaProps {
  initialRoomCode?: string | null
  onClearRoomParam?: () => void
}

export function MultiplayerArena({
  initialRoomCode = null,
  onClearRoomParam,
}: MultiplayerArenaProps) {
  const { avatar, isMuted, setTypoRecords, triggerJiraiyaYoow } = usePlatform()
  const fighter = getAvatarMeta(avatar)

  const mp = useTypoMultiplayer()
  const { room, selfPlayer, isHost, myPlayerId, serverOffsetMs } = mp

  const [playerName, setPlayerName] = useState<string>(() => {
    const saved = loadActiveSession()
    return saved?.playerName || fighter.label
  })
  const [joinCodeInput, setJoinCodeInput] = useState<string>(initialRoomCode ?? '')
  const [createDifficulty, setCreateDifficulty] = useState<TypoDifficulty>('medium')
  const [createCategory, setCreateCategory] = useState<TypoCategory>('shinobi')
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const savedSession = useMemo(() => loadActiveSession(), [room?.code])
  const inputRef = useRef<HTMLInputElement | null>(null)
  const recordedRoundRef = useRef<number>(0)
  const totalKeysRef = useRef(0)
  const totalErrorsRef = useRef(0)
  const lastBlindedUntilRef = useRef<number>(0)
  const lastTsukuyomiUntilRef = useRef<number>(0)
  const lastFrozenUntilRef = useRef<number>(0)
  const burstTimerRef = useRef<number | null>(null)
  const [castingSkill, setCastingSkill] = useState(false)
  const [skillFeedback, setSkillFeedback] = useState<string | null>(null)
  const [burst, setBurst] = useState<TypoBurstState | null>(null)

  const triggerBurst = useCallback((text: string, subtext: string, tone: TypoBurstState['tone']) => {
    if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current)
    setBurst({ id: Date.now(), text, subtext, tone })
    burstTimerRef.current = window.setTimeout(() => {
      setBurst(null)
      burstTimerRef.current = null
    }, 1050)
  }, [])

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current)
    }
  }, [])

  // Keep local invite input synced if URL ?room= changes
  useEffect(() => {
    if (initialRoomCode) {
      setJoinCodeInput(initialRoomCode)
    }
  }, [initialRoomCode])

  // High-resolution tick during countdown so 3-2-1 unlocks cleanly
  useEffect(() => {
    if (!room || (room.status !== 'countdown' && room.status !== 'racing')) return
    const timer = window.setInterval(() => setNowMs(Date.now()), 100)
    return () => window.clearInterval(timer)
  }, [room?.status, room])

  const localRaceStartAt =
    room?.raceStartAt != null ? room.raceStartAt - serverOffsetMs : null
  const msUntilStart =
    localRaceStartAt !== null ? Math.max(0, localRaceStartAt - nowMs) : 0
  const isCountingDown =
    room != null &&
    (room.status === 'countdown' || room.status === 'racing') &&
    localRaceStartAt !== null &&
    msUntilStart > 0
  const countdownNumber = Math.max(1, Math.ceil(msUntilStart / 1000))
  const isRaceLive =
    room != null &&
    (room.status === 'racing' || room.status === 'countdown') &&
    localRaceStartAt !== null &&
    msUntilStart <= 0

  const localBlindUntil =
    selfPlayer?.blindedUntil != null ? selfPlayer.blindedUntil - serverOffsetMs : null
  const blindRemainingMs =
    localBlindUntil !== null ? Math.max(0, localBlindUntil - nowMs) : 0

  const localTsukuyomiUntil =
    selfPlayer?.tsukuyomiUntil != null ? selfPlayer.tsukuyomiUntil - serverOffsetMs : null
  const tsukuyomiRemainingMs =
    localTsukuyomiUntil !== null ? Math.max(0, localTsukuyomiUntil - nowMs) : 0

  const localFrozenUntil =
    selfPlayer?.frozenUntil != null ? selfPlayer.frozenUntil - serverOffsetMs : null
  const frozenRemainingMs =
    localFrozenUntil !== null ? Math.max(0, localFrozenUntil - nowMs) : 0

  const localShieldUntil =
    selfPlayer?.shieldUntil != null ? selfPlayer.shieldUntil - serverOffsetMs : null
  const shieldRemainingMs =
    localShieldUntil !== null ? Math.max(0, localShieldUntil - nowMs) : 0

  const localSkillCooldownUntil =
    selfPlayer?.skillCooldownUntil != null ? selfPlayer.skillCooldownUntil - serverOffsetMs : null
  const skillCooldownMs =
    localSkillCooldownUntil !== null ? Math.max(0, localSkillCooldownUntil - nowMs) : 0
  const skillCharges = selfPlayer?.skillCharges ?? 0
  const canCastSkill =
    isRaceLive &&
    room?.status !== 'finished' &&
    !selfPlayer?.finished &&
    skillCharges > 0 &&
    skillCooldownMs <= 0 &&
    !castingSkill

  // Play distinct SFX + impact bursts when hit by enemy Jutsus
  useEffect(() => {
    if (
      selfPlayer?.blindedUntil &&
      selfPlayer.blindedUntil > lastBlindedUntilRef.current &&
      blindRemainingMs > 0
    ) {
      lastBlindedUntilRef.current = selfPlayer.blindedUntil
      playSmokeBombSound(isMuted)
      triggerBurst('SMOKE BLIND!!', `${selfPlayer.blindedBy ?? 'RIVAL'} FOGGED YOUR SCROLL`, 'crimson')
    }
  }, [blindRemainingMs, isMuted, selfPlayer?.blindedBy, selfPlayer?.blindedUntil, triggerBurst])

  useEffect(() => {
    if (
      selfPlayer?.tsukuyomiUntil &&
      selfPlayer.tsukuyomiUntil > lastTsukuyomiUntilRef.current &&
      tsukuyomiRemainingMs > 0
    ) {
      lastTsukuyomiUntilRef.current = selfPlayer.tsukuyomiUntil
      playGenjutsuSound(isMuted)
      triggerBurst('MUGEN TSUKUYOMI!!', `${selfPlayer.tsukuyomiBy ?? 'RIVAL'} WARPED YOUR VISION`, 'crimson')
    }
  }, [isMuted, selfPlayer?.tsukuyomiBy, selfPlayer?.tsukuyomiUntil, triggerBurst, tsukuyomiRemainingMs])

  useEffect(() => {
    if (
      selfPlayer?.frozenUntil &&
      selfPlayer.frozenUntil > lastFrozenUntilRef.current &&
      frozenRemainingMs > 0
    ) {
      lastFrozenUntilRef.current = selfPlayer.frozenUntil
      playMismatchSound(isMuted)
      triggerBurst('CHIDORI FREEZE!!', `${selfPlayer.frozenBy ?? 'RIVAL'} PARALYZED YOUR KEYS`, 'electric')
    }
  }, [frozenRemainingMs, isMuted, selfPlayer?.frozenBy, selfPlayer?.frozenUntil, triggerBurst])

  const targetText = room?.passage?.text ?? ''

  const engine = useTypingEngine({
    targetText,
    disabled:
      !isRaceLive ||
      frozenRemainingMs > 0 ||
      Boolean(selfPlayer?.finished) ||
      room?.status === 'finished',
    isMuted,
    externalStartAtMs: isRaceLive ? localRaceStartAt : null,
  })

  const handleCastSkill = useCallback(
    async (skill: TypoSkillId) => {
      if (!canCastSkill) return
      setCastingSkill(true)

      if (skill === 'blind') playSmokeBombSound(isMuted)
      else if (skill === 'tsukuyomi') playGenjutsuSound(isMuted)
      else if (skill === 'freeze') playLevelUpSound(isMuted)
      else playLevelUpSound(isMuted)

      const res = await mp.castSkill(skill, 'all')
      setCastingSkill(false)

      if (res.ok) {
        if (skill === 'clone') {
          const bonus = res.cloneBonusChars ?? 10
          const { nextTyped, addedChars, completed } = engine.advanceCorrectCharacters(bonus)
          totalKeysRef.current += addedChars
          mp.sendProgress(nextTyped, totalKeysRef.current, totalErrorsRef.current, true)
          const msg = completed
            ? `SHADOW CLONE FINISHED THE SCROLL!!`
            : `SHADOW CLONE +${addedChars} CHARS + 3s SHIELD!!`
          setSkillFeedback(msg)
          triggerBurst('SHADOW CLONE!!', `+${addedChars} CHARS · 3s CHAKRA SHIELD`, 'gold')
        } else if (skill === 'blind') {
          const msg = `SMOKE BLIND HIT ${res.affectedCount ?? 0} RIVALS (2.0s)${res.blockedCount ? ` · ${res.blockedCount} SHIELDED` : ''}`
          setSkillFeedback(msg)
          triggerBurst('SMOKE BLIND!!', msg, 'crimson')
        } else if (skill === 'tsukuyomi') {
          const msg = `TSUKUYOMI HIT ${res.affectedCount ?? 0} RIVALS (2.5s)${res.blockedCount ? ` · ${res.blockedCount} SHIELDED` : ''}`
          setSkillFeedback(msg)
          triggerBurst('MUGEN TSUKUYOMI!!', msg, 'crimson')
        } else if (skill === 'freeze') {
          const msg = `CHIDORI FROZE ${res.affectedCount ?? 0} RIVALS (1.5s)${res.blockedCount ? ` · ${res.blockedCount} SHIELDED` : ''}`
          setSkillFeedback(msg)
          triggerBurst('CHIDORI FREEZE!!', msg, 'electric')
        }
        window.setTimeout(() => setSkillFeedback(null), 2600)
      }
      inputRef.current?.focus()
    },
    [canCastSkill, engine, isMuted, mp, triggerBurst],
  )

  // Keyboard shortcuts: Alt+1 (Smoke), Alt+2 (Tsukuyomi), Alt+3 (Freeze), Alt+4 (Clone)
  useEffect(() => {
    if (!isRaceLive) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return
      if (e.key === '1') {
        e.preventDefault()
        void handleCastSkill('blind')
      } else if (e.key === '2') {
        e.preventDefault()
        void handleCastSkill('tsukuyomi')
      } else if (e.key === '3') {
        e.preventDefault()
        void handleCastSkill('freeze')
      } else if (e.key === '4') {
        e.preventDefault()
        void handleCastSkill('clone')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleCastSkill, isRaceLive])

  // Reset typing engine whenever a new multiplayer round starts
  useEffect(() => {
    engine.reset()
    totalKeysRef.current = 0
    totalErrorsRef.current = 0
  }, [room?.round, room?.code]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-focus typing input the instant countdown ends
  useEffect(() => {
    if (isRaceLive && !selfPlayer?.finished && room?.status !== 'finished') {
      window.setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [isRaceLive, room?.status, selfPlayer?.finished])

  // Persist multiplayer race result once per round as soon as self finishes
  useEffect(() => {
    if (!room || !selfPlayer || !selfPlayer.finished) return
    if (recordedRoundRef.current === room.round) return
    recordedRoundRef.current = room.round

    const didWin = room.winnerId === myPlayerId || selfPlayer.rank === 1
    const saved = recordTypoRun(room.difficulty, {
      wpm: selfPlayer.wpm,
      accuracy: selfPlayer.accuracy,
      elapsedSeconds: selfPlayer.finishTimeSeconds ?? Math.max(1, engine.elapsedMs / 1000),
      isMultiplayer: true,
      didWin,
    })
    setTypoRecords(saved.records)

    if (didWin) {
      triggerJiraiyaYoow(`${selfPlayer.name.toUpperCase()} WINS · ${selfPlayer.wpm} WPM!!`)
    }
  }, [engine.elapsedMs, myPlayerId, room, selfPlayer, setTypoRecords, triggerJiraiyaYoow])

  const focusInput = useCallback(() => {
    if (isRaceLive && !selfPlayer?.finished) {
      inputRef.current?.focus()
    }
  }, [isRaceLive, selfPlayer?.finished])

  const handleTypingChange = (nextValue: string) => {
    if (!isRaceLive || frozenRemainingMs > 0 || selfPlayer?.finished || !targetText) return

    const bounded = nextValue.slice(0, targetText.length + 12)
    const prevLen = engine.typed.length
    if (bounded.length > prevLen) {
      for (let i = prevLen; i < bounded.length; i++) {
        totalKeysRef.current += 1
        if (i >= targetText.length || bounded[i] !== targetText[i]) {
          totalErrorsRef.current += 1
        }
      }
    }

    engine.handleInputChange(bounded)

    const isDone = bounded === targetText
    mp.sendProgress(bounded, totalKeysRef.current, totalErrorsRef.current, isDone)
  }

  const handleCopyCode = async () => {
    if (!room) return
    try {
      await navigator.clipboard.writeText(room.code)
      setCopiedCode(true)
      window.setTimeout(() => setCopiedCode(false), 1800)
    } catch {
      setCopiedCode(false)
    }
  }

  const handleCopyInviteLink = async () => {
    if (!room) return
    try {
      await navigator.clipboard.writeText(buildInviteUrl(room.code, '/shinobi-typo'))
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 1800)
    } catch {
      setCopiedLink(false)
    }
  }

  const handleLeave = async () => {
    onClearRoomParam?.()
    await mp.leaveRoom()
  }

  const raceTrackRacers: RaceTrackRacer[] = useMemo(() => {
    if (!room) return []
    return room.players.map((p) => {
      const isMe = p.id === myPlayerId
      return {
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        // Use instant local progress for self while typing, authoritative server data once finished
        progress: isMe && !p.finished && isRaceLive ? engine.evaluation.progressPercent : p.progress,
        wpm: isMe && !p.finished && isRaceLive ? engine.wpm : p.wpm,
        accuracy: isMe && !p.finished && isRaceLive ? engine.accuracy : p.accuracy,
        finished: p.finished,
        rank: p.rank,
        isSelf: isMe,
        isOnline: p.online,
        isBlinded: Boolean(
          p.blindedUntil && p.blindedUntil - serverOffsetMs > nowMs && !p.finished,
        ),
        isTsukuyomi: Boolean(
          p.tsukuyomiUntil && p.tsukuyomiUntil - serverOffsetMs > nowMs && !p.finished,
        ),
        isFrozen: Boolean(
          p.frozenUntil && p.frozenUntil - serverOffsetMs > nowMs && !p.finished,
        ),
        isShielded: Boolean(
          p.shieldUntil && p.shieldUntil - serverOffsetMs > nowMs && !p.finished,
        ),
      }
    })
  }, [engine.accuracy, engine.evaluation.progressPercent, engine.wpm, isRaceLive, myPlayerId, nowMs, room, serverOffsetMs])

  const leaderboard = useMemo(() => {
    if (!room) return []
    return [...room.players].sort((a, b) => {
      if (a.rank !== null && b.rank !== null) return a.rank - b.rank
      if (a.rank !== null) return -1
      if (b.rank !== null) return 1
      if (b.progress !== a.progress) return b.progress - a.progress
      return b.wpm - a.wpm
    })
  }, [room])

  // ==================== VIEW 1: CREATE OR JOIN ROOM ====================
  if (!room) {
    return (
      <div className="space-y-8">
        {mp.error && (
          <div
            role="alert"
            className="border-2 border-red-600 bg-red-50 dark:bg-red-950/60 px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 text-sm font-bold text-red-700 dark:text-red-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{mp.error}</span>
            </div>
            <button
              type="button"
              onClick={mp.clearError}
              className="font-mono text-[10px] font-bold uppercase text-red-600 dark:text-red-300 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Saved Session Reconnect Prompt */}
        {savedSession && !initialRoomCode && (
          <div className="border-2 border-amber-500 bg-amber-100/80 dark:bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono text-xs font-bold text-slate-900 dark:text-amber-200">
              ACTIVE SESSION DETECTED — ROOM{' '}
              <span className="text-red-600 dark:text-amber-400">{savedSession.code}</span>
            </div>
            <button
              type="button"
              disabled={mp.busy}
              onClick={() =>
                void mp.joinRoom({
                  code: savedSession.code,
                  playerName: playerName.trim() || savedSession.playerName,
                  avatar,
                })
              }
              className="inline-flex items-center gap-1.5 border-2 border-slate-950 dark:border-amber-300 bg-amber-400 text-slate-950 px-3.5 py-1.5 font-mono text-xs font-black uppercase cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reconnect</span>
            </button>
          </div>
        )}

        {/* Shinobi Callsign Bar */}
        <section className="border-b-2 border-slate-900/15 dark:border-white/12 pb-6 flex flex-wrap items-center gap-4">
          <ShinobiAvatar avatar={avatar} size="lg" sharp />
          <div className="flex-1 min-w-[220px] max-w-md space-y-1">
            <label
              htmlFor="typo-mp-name"
              className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400"
            >
              YOUR SHINOBI CALLSIGN (SHOWN IN LOBBY &amp; RACE TRACK)
            </label>
            <input
              id="typo-mp-name"
              type="text"
              maxLength={18}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Enter shinobi name..."
              className="w-full border-2 border-slate-950 dark:border-white/25 bg-white dark:bg-[#140d1c] px-3.5 py-2.5 font-mono text-sm font-bold text-slate-950 dark:text-white outline-none focus:border-orange-500 dark:focus:border-amber-400"
            />
          </div>
        </section>

        {/* Asymmetric Create vs Join Split */}
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-0">
          {/* LEFT: Create Private Room */}
          <section className="lg:col-span-7 lg:pr-10 lg:border-r border-slate-900/15 dark:border-white/12 space-y-5">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-orange-600 dark:text-amber-400">
                HOST NEW ARENA // 01
              </span>
              <h2 className="font-naruto text-4xl text-slate-950 dark:text-white leading-none mt-1">
                CREATE PRIVATE ROOM (2–6 PLAYERS)
              </h2>
            </div>

            <div className="space-y-3">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                DIFFICULTY
              </span>
              <div className="flex flex-wrap gap-2">
                {TYPO_DIFFICULTIES.map((diff) => {
                  const active = createDifficulty === diff.id
                  return (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => setCreateDifficulty(diff.id)}
                      className={`px-3 py-1.5 border-2 font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                        active
                          ? 'border-slate-950 dark:border-amber-400 bg-orange-500 text-slate-950'
                          : 'border-slate-900/20 dark:border-white/15 bg-white/70 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {diff.jp} · {diff.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-3">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                CATEGORY
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TYPO_CATEGORIES.map((cat) => {
                  const active = createCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCreateCategory(cat.id)}
                      className={`px-2.5 py-1 border font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors ${
                        active
                          ? 'border-red-600 dark:border-amber-400 bg-red-600 text-white'
                          : 'border-slate-900/15 dark:border-white/12 bg-white/60 dark:bg-white/[0.02] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cat.jp} · {cat.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={mp.busy}
              onClick={() =>
                void mp.createRoom({
                  playerName: playerName.trim() || fighter.label,
                  avatar,
                  difficulty: createDifficulty,
                  category: createCategory,
                })
              }
              className="group w-full border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 flex items-stretch justify-between shadow-[5px_5px_0px_#0f172a] transition-colors cursor-pointer"
            >
              <span className="px-6 py-4 font-naruto text-2xl sm:text-3xl tracking-wider leading-none flex items-center">
                {mp.busy ? 'CREATING ROOM...' : 'CREATE PRIVATE ROOM'}
              </span>
              <span className="px-5 bg-slate-950 text-white flex items-center justify-center">
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          </section>

          {/* RIGHT: Join Existing Room */}
          <section className="lg:col-span-5 lg:pl-10 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-red-600 dark:text-red-400">
                  ENTER BY CODE // 02
                </span>
                <h2 className="font-naruto text-4xl text-slate-950 dark:text-white leading-none mt-1">
                  JOIN A LIVE ROOM
                </h2>
              </div>

              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                Paste a friend&apos;s 6-character room code or open their invite link to join up to
                6 shinobi in the same typing race with 2s Smoke Blind Jutsus.
              </p>

              <div className="space-y-1.5">
                <label
                  htmlFor="typo-join-code"
                  className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400"
                >
                  ROOM CODE
                </label>
                <input
                  id="typo-join-code"
                  type="text"
                  maxLength={8}
                  value={joinCodeInput}
                  onChange={(e) =>
                    setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  placeholder="E.G. K7M4P9"
                  className="w-full border-2 border-slate-950 dark:border-white/25 bg-white dark:bg-[#140d1c] px-4 py-3 font-mono text-xl font-black tracking-[0.28em] uppercase text-slate-950 dark:text-amber-300 outline-none focus:border-red-600 dark:focus:border-amber-400"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={mp.busy || joinCodeInput.trim().length < 4}
              onClick={() =>
                void mp.joinRoom({
                  code: joinCodeInput,
                  playerName: playerName.trim() || fighter.label,
                  avatar,
                })
              }
              className="group w-full border-2 border-slate-950 dark:border-red-400/70 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white flex items-stretch justify-between shadow-[5px_5px_0px_#0f172a] transition-colors cursor-pointer"
            >
              <span className="px-6 py-4 font-naruto text-2xl sm:text-3xl tracking-wider leading-none flex items-center">
                {mp.busy ? 'JOINING...' : 'JOIN RACE ROOM'}
              </span>
              <span className="px-5 bg-slate-950 text-white flex items-center justify-center">
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </span>
            </button>
          </section>
        </div>
      </div>
    )
  }

  // ==================== VIEW 2: LOBBY (2–4 PLAYERS) ====================
  if (room.status === 'lobby') {
    const canHostStart = isHost && room.players.length >= 2
    const readyCount = room.players.filter((p) => p.ready).length
    const emptySlots = Math.max(0, room.maxPlayers - room.players.length)

    return (
      <div className="space-y-6">
        {mp.error && (
          <div
            role="alert"
            className="border-2 border-red-600 bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm font-bold text-red-700 dark:text-red-200 flex items-center justify-between"
          >
            <span>{mp.error}</span>
            <button
              type="button"
              onClick={mp.clearError}
              className="font-mono text-[10px] uppercase cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Room Code & Share Strip */}
        <section className="border-2 border-slate-950 dark:border-amber-400/45 bg-white/90 dark:bg-[#140d1c]/95 p-5 flex flex-wrap items-center justify-between gap-4 shadow-[5px_5px_0px_#0f172a]">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
              PRIVATE RACE ROOM · {room.players.length}/{room.maxPlayers} SHINOBI
            </span>
            <div className="flex items-center gap-3 mt-1">
              <span className="font-mono text-3xl sm:text-4xl font-black tracking-[0.24em] text-red-600 dark:text-amber-300">
                {room.code}
              </span>
              <span className="inline-flex items-center gap-1 border border-emerald-500/60 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                <Wifi className="h-3 w-3" />
                LIVE
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyInviteLink()}
              className="inline-flex items-center gap-1.5 border-2 border-slate-950 dark:border-emerald-400/60 bg-emerald-400 text-slate-950 px-3.5 py-2 font-mono text-xs font-black uppercase cursor-pointer"
            >
              {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              <span>{copiedLink ? 'Invite Copied!' : 'Copy Invite Link'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex items-center gap-1.5 border-2 border-slate-950 dark:border-amber-400/50 bg-amber-300 text-slate-950 px-3.5 py-2 font-mono text-xs font-black uppercase cursor-pointer"
            >
              {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copiedCode ? 'Copied!' : 'Copy Code'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLeave()}
              className="inline-flex items-center gap-1.5 border-2 border-slate-900/25 dark:border-white/20 px-3 py-2 font-mono text-xs font-bold uppercase text-slate-700 dark:text-slate-300 hover:border-red-500 hover:text-red-500 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Leave</span>
            </button>
          </div>
        </section>

        {/* 4-Slot Shinobi Lobby Grid */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <Users className="h-3.5 w-3.5 text-orange-500" />
              JOINED RACERS ({room.players.length}/{room.maxPlayers})
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">
              {readyCount}/{room.players.length} READY
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {room.players.map((p, idx) => (
              <div
                key={p.id}
                className={`border-2 p-4 flex items-center justify-between gap-3 ${
                  p.ready
                    ? 'border-emerald-600/80 dark:border-emerald-400/60 bg-emerald-50/70 dark:bg-emerald-950/25'
                    : 'border-slate-900/20 dark:border-white/15 bg-white/80 dark:bg-[#140d1c]/80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-black text-slate-400">0{idx + 1}</span>
                  <ShinobiAvatar avatar={p.avatar} size="md" sharp />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-sm font-black text-slate-950 dark:text-white truncate">
                        {p.name}
                      </span>
                      {p.id === myPlayerId && (
                        <span className="bg-orange-500 text-slate-950 font-mono text-[9px] font-black px-1.5 py-0.5">
                          YOU
                        </span>
                      )}
                      {p.isHost && (
                        <span className="inline-flex items-center gap-0.5 bg-amber-400 text-slate-950 font-mono text-[9px] font-black px-1.5 py-0.5">
                          <Crown className="h-2.5 w-2.5" />
                          HOST
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase mt-0.5 ${
                        p.online
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {p.online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                      {p.online ? 'CONNECTED' : 'RECONNECTING...'}
                    </span>
                  </div>
                </div>

                <span
                  className={`shrink-0 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider border ${
                    p.ready
                      ? 'border-emerald-600 bg-emerald-400 text-slate-950'
                      : 'border-slate-900/20 dark:border-white/20 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {p.ready ? 'READY' : 'WAITING'}
                </span>
              </div>
            ))}

            {Array.from({ length: emptySlots }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="border-2 border-dashed border-slate-900/20 dark:border-white/12 p-4 flex items-center justify-between text-slate-400 dark:text-slate-500 font-mono text-xs font-bold uppercase"
              >
                <span>SLOT 0{room.players.length + i + 1} · OPEN</span>
                <span className="text-[10px]">SHARE CODE TO JOIN</span>
              </div>
            ))}
          </div>
        </section>

        {/* Host Settings + Ready / Launch Controls */}
        <section className="border-t-2 border-slate-900/15 dark:border-white/12 pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                RACE SETTINGS {isHost ? '(HOST CONTROLS)' : '(LOCKED BY HOST)'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {TYPO_DIFFICULTIES.map((diff) => {
                  const active = room.difficulty === diff.id
                  return (
                    <button
                      key={diff.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => void mp.updateSettings(diff.id, room.category)}
                      className={`px-2.5 py-1 border font-mono text-[11px] font-bold uppercase transition-colors ${
                        active
                          ? 'border-slate-950 dark:border-amber-400 bg-orange-500 text-slate-950'
                          : 'border-slate-900/15 dark:border-white/15 text-slate-600 dark:text-slate-400'
                      } ${isHost ? 'cursor-pointer' : 'opacity-80 cursor-default'}`}
                    >
                      {diff.label}
                    </button>
                  )
                })}

                <select
                  aria-label="Race text category"
                  disabled={!isHost}
                  value={room.category}
                  onChange={(e) =>
                    void mp.updateSettings(room.difficulty, e.target.value as TypoCategory)
                  }
                  className="border border-slate-900/25 dark:border-white/20 bg-white dark:bg-[#140d1c] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-slate-900 dark:text-amber-300"
                >
                  {TYPO_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void mp.toggleReady()}
                className={`border-2 px-5 py-3 font-naruto text-2xl tracking-wider cursor-pointer transition-colors ${
                  selfPlayer?.ready
                    ? 'border-emerald-600 bg-emerald-400 text-slate-950'
                    : 'border-slate-950 dark:border-white/30 bg-white dark:bg-white/10 text-slate-950 dark:text-white hover:bg-amber-300 hover:text-slate-950'
                }`}
              >
                {selfPlayer?.ready ? '✓ READY' : 'MARK READY'}
              </button>

              {isHost ? (
                <button
                  type="button"
                  disabled={!canHostStart || mp.busy}
                  onClick={() => void mp.startRace('start')}
                  className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-red-600 hover:bg-orange-500 disabled:opacity-45 text-white px-6 py-3 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] transition-colors cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>
                    {room.players.length < 2
                      ? 'NEED 2+ PLAYERS'
                      : mp.busy
                        ? 'STARTING...'
                        : 'START RACE (3-2-1)'}
                  </span>
                </button>
              ) : (
                <span className="font-mono text-xs font-bold uppercase text-slate-500 dark:text-amber-300/80">
                  Waiting for host to start...
                </span>
              )}
            </div>
          </div>
        </section>
      </div>
    )
  }

  // ==================== VIEW 3: COUNTDOWN, LIVE RACE & FINAL LEADERBOARD ====================
  const activeCatLabel =
    TYPO_CATEGORIES.find((c) => c.id === room.passage?.category)?.label ?? 'Shinobi'

  return (
    <div className="space-y-6">
      <TypoBurstOverlay burst={burst} />

      {/* Reconnect Alert */}
      {mp.reconnecting && (
        <div
          role="alert"
          className="border-2 border-amber-500 bg-amber-100 dark:bg-amber-950/60 px-4 py-2.5 flex items-center gap-2 font-mono text-xs font-bold text-amber-900 dark:text-amber-200"
        >
          <WifiOff className="h-4 w-4 animate-pulse" />
          <span>Network hiccup — reconnecting to room {room.code}...</span>
        </div>
      )}

      {/* Top Multiplayer Race HUD */}
      <section className="border-b-2 border-slate-900/15 dark:border-white/12 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="border-2 border-red-600 bg-red-600 text-white px-2.5 py-1 font-mono text-xs font-black tracking-[0.2em]">
            ROOM {room.code}
          </span>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-amber-300">
            ROUND #{room.round} · {room.players.length} RACERS
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="border-2 border-slate-950 dark:border-white/20 bg-white/90 dark:bg-[#140d1c] px-3.5 py-1.5 flex items-center gap-2">
            <Clock className="h-4 w-4 text-orange-500" />
            <span className="font-mono text-base font-black tabular-nums text-slate-950 dark:text-white">
              {isCountingDown
                ? `START IN ${countdownNumber}s`
                : formatRaceTime(engine.elapsedMs)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void handleLeave()}
            className="inline-flex items-center gap-1 border-2 border-slate-900/20 dark:border-white/15 px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 hover:border-red-500 hover:text-red-500 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Leave</span>
          </button>
        </div>
      </section>

      {/* Live 2–4 Player Race Track */}
      <RaceTrack racers={raceTrackRacers} title={`LIVE ${room.players.length}-PLAYER RACE TRACK`} />

      {/* Synchronized 3-2-1 Countdown Banner */}
      <AnimatePresence>
        {isCountingDown && (
          <motion.div
            key={countdownNumber}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.15 }}
            transition={{ duration: 0.22 }}
            className="border-2 border-red-600 bg-gradient-to-r from-red-700 via-orange-600 to-red-700 text-white py-5 px-6 text-center shadow-[5px_5px_0px_#0f172a]"
          >
            <p className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-amber-200">
              HANDS ON HOME ROW — ALL SHINOBI START TOGETHER
            </p>
            <p className="font-naruto text-6xl sm:text-7xl leading-none mt-1">
              {countdownNumber}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Final Leaderboard & Winner Announcement */}
      {room.status === 'finished' ? (
        <section
          aria-label="Multiplayer race leaderboard"
          className="border-2 border-slate-950 dark:border-amber-400/60 bg-white/95 dark:bg-[#140d1c]/95 p-6 sm:p-7 space-y-6 shadow-[6px_6px_0px_#0f172a]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/15 dark:border-white/12 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 font-mono text-[10px] font-black uppercase tracking-[0.2em] px-2.5 py-0.5">
                <Trophy className="h-3 w-3" />
                RACE COMPLETE · ROUND #{room.round}
              </span>
              <h2 className="font-naruto text-4xl sm:text-5xl text-slate-950 dark:text-white leading-none mt-1.5">
                WINNER:{' '}
                <span className="text-orange-500 dark:text-amber-300">
                  {room.winnerName ?? leaderboard[0]?.name ?? 'SHINOBI'}!!
                </span>
              </h2>
            </div>

            {isHost ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={mp.busy}
                  onClick={() => void mp.startRace('rematch')}
                  className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-5 py-2.5 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] cursor-pointer"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>REMATCH</span>
                </button>
                <button
                  type="button"
                  onClick={() => void mp.returnToLobby()}
                  className="border-2 border-slate-900/25 dark:border-white/25 px-4 py-2.5 font-mono text-xs font-bold uppercase text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Lobby
                </button>
              </div>
            ) : (
              <span className="font-mono text-xs font-bold uppercase text-slate-500 dark:text-amber-300/80">
                Waiting for host to launch rematch...
              </span>
            )}
          </div>

          {/* Ranked Podium Table */}
          <div className="divide-y divide-slate-900/15 dark:divide-white/12 border-y border-slate-900/15 dark:border-white/12">
            {leaderboard.map((p, idx) => (
              <div
                key={p.id}
                className={`py-3.5 px-3 flex flex-wrap items-center justify-between gap-3 ${
                  idx === 0 ? 'bg-amber-400/12' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`font-naruto text-3xl w-8 leading-none ${
                      idx === 0
                        ? 'text-amber-500'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    #{p.rank ?? idx + 1}
                  </span>
                  <ShinobiAvatar avatar={p.avatar} size="sm" sharp />
                  <div>
                    <p className="font-mono text-sm font-black text-slate-950 dark:text-white flex items-center gap-1.5">
                      <span>{p.name}</span>
                      {p.id === myPlayerId && (
                        <span className="bg-orange-500 text-slate-950 text-[9px] px-1.5 py-0.5">
                          YOU
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      {p.finished
                        ? `FINISHED IN ${p.finishTimeSeconds?.toFixed(1) ?? '—'}s`
                        : `${p.progress}% COMPLETE`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-5 font-mono text-xs font-bold tabular-nums">
                  <div className="text-right">
                    <span className="block text-[9px] text-slate-400">WPM</span>
                    <span className="font-naruto text-2xl text-orange-600 dark:text-amber-300 leading-none">
                      {p.wpm}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[9px] text-slate-400">ACC</span>
                    <span className="font-naruto text-2xl text-emerald-600 dark:text-emerald-400 leading-none">
                      {p.accuracy}%
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[9px] text-slate-400">ERR</span>
                    <span className="font-naruto text-2xl text-slate-800 dark:text-white leading-none">
                      {p.errors}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* Shared Passage (Reacts to Smoke Blind, Tsukuyomi, Chidori Freeze, Shield & Overdrive!) */}
          {room.passage && (
            <PassageDisplay
              targetText={room.passage.text}
              typed={engine.typed}
              title={room.passage.title}
              categoryLabel={activeCatLabel}
              difficultyLabel={room.difficulty.toUpperCase()}
              hasError={engine.evaluation.hasError}
              isFinished={Boolean(selfPlayer?.finished)}
              streak={engine.streak}
              blindedBy={selfPlayer?.blindedBy ?? null}
              blindRemainingMs={blindRemainingMs}
              tsukuyomiBy={selfPlayer?.tsukuyomiBy ?? null}
              tsukuyomiRemainingMs={tsukuyomiRemainingMs}
              frozenBy={selfPlayer?.frozenBy ?? null}
              frozenRemainingMs={frozenRemainingMs}
              shieldRemainingMs={shieldRemainingMs}
              onFocusRequest={focusInput}
            />
          )}

          {/* 4-Skill Shinobi Jutsu Arsenal Bar */}
          {!selfPlayer?.finished && (
            <div className="border-2 border-slate-950 dark:border-amber-400/40 bg-white/90 dark:bg-[#140d1c]/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs font-black uppercase tracking-wider text-slate-950 dark:text-white">
                  SHINOBI JUTSU ARSENAL · CHARGES{' '}
                  <span className="text-orange-600 dark:text-amber-300">{skillCharges}/3</span>
                </p>
                <p className="font-mono text-[10px] font-bold uppercase text-slate-500 dark:text-amber-300/85">
                  {skillFeedback ??
                    (skillCooldownMs > 0
                      ? `JUTSU COOLDOWN: ${Math.ceil(skillCooldownMs / 1000)}s`
                      : 'EARN BONUS CHARGES AT 40% & 75% PROGRESS')}
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                {SKILL_CARDS.map((sk) => {
                  const Icon = sk.icon
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      disabled={!canCastSkill}
                      onClick={() => void handleCastSkill(sk.id)}
                      className={`border-2 bg-gradient-to-r px-3 py-2.5 text-left transition-all cursor-pointer disabled:opacity-40 hover:brightness-110 shadow-[3px_3px_0px_#0f172a] ${sk.btnClass}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1.5 font-naruto text-xl tracking-wide leading-none">
                          <Icon className="h-4 w-4 shrink-0" />
                          {sk.label}
                        </span>
                        <span className="font-mono text-[9px] font-black bg-black/30 px-1.5 py-0.5 text-white">
                          {sk.hotkey}
                        </span>
                      </div>
                      <p className="font-mono text-[9px] font-bold uppercase opacity-90 mt-1">
                        {sk.jp} · {sk.effect}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {selfPlayer?.finished ? (
            <div className="border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/35 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-naruto text-3xl text-emerald-700 dark:text-emerald-300 leading-none">
                  FINISHED #{selfPlayer.rank ?? 1} · {selfPlayer.wpm} WPM ({selfPlayer.accuracy}%
                  ACC)!!
                </p>
                <p className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">
                  Watching remaining shinobi cross the finish line...
                </p>
              </div>
              {isHost && (
                <button
                  type="button"
                  onClick={() => void mp.startRace('rematch')}
                  className="border-2 border-slate-950 dark:border-amber-300 bg-amber-400 text-slate-950 px-4 py-2 font-mono text-xs font-black uppercase cursor-pointer"
                >
                  New Round Now
                </button>
              )}
            </div>
          ) : (
            <section className="space-y-4">
              <input
                ref={inputRef}
                type="text"
                aria-label="Multiplayer typing input"
                disabled={!isRaceLive || frozenRemainingMs > 0}
                value={engine.typed}
                onChange={(e) => handleTypingChange(e.target.value)}
                onPaste={(e) => e.preventDefault()}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={
                  isCountingDown
                    ? `Get ready... race unlocks in ${countdownNumber}s`
                    : frozenRemainingMs > 0
                      ? `⚡ PARALYZED BY CHIDORI FREEZE (${(frozenRemainingMs / 1000).toFixed(1)}s)...`
                      : 'Type the passage as fast & accurately as you can!'
                }
                className={`w-full border-2 px-4 py-4 font-mono text-base sm:text-lg font-bold outline-none transition-colors disabled:opacity-60 ${
                  frozenRemainingMs > 0
                    ? 'border-sky-400 bg-sky-950/70 text-cyan-200 chidori-zap'
                    : engine.evaluation.hasError
                      ? 'border-red-600 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-200'
                      : 'border-slate-950 dark:border-amber-400/60 bg-white dark:bg-[#140d1c] text-slate-950 dark:text-white focus:border-orange-500'
                }`}
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 border-y border-slate-900/15 dark:border-white/12 py-3 divide-x divide-slate-900/15 dark:divide-white/12">
                <div className="px-3 first:pl-0">
                  <span className="block font-mono text-[9px] font-bold uppercase text-slate-500">
                    YOUR WPM
                  </span>
                  <span className="font-naruto text-3xl text-orange-600 dark:text-amber-300 tabular-nums">
                    {engine.wpm}
                  </span>
                </div>
                <div className="px-3">
                  <span className="block font-mono text-[9px] font-bold uppercase text-slate-500">
                    ACCURACY
                  </span>
                  <span className="font-naruto text-3xl text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {engine.accuracy}%
                  </span>
                </div>
                <div className="px-3">
                  <span className="block font-mono text-[9px] font-bold uppercase text-slate-500">
                    PROGRESS
                  </span>
                  <span className="font-naruto text-3xl text-slate-950 dark:text-white tabular-nums">
                    {engine.evaluation.progressPercent}%
                  </span>
                </div>
                <div className="px-3">
                  <span className="block font-mono text-[9px] font-bold uppercase text-slate-500">
                    ERRORS
                  </span>
                  <span className="font-naruto text-3xl text-red-600 dark:text-red-400 tabular-nums">
                    {engine.totalErrors}
                  </span>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
