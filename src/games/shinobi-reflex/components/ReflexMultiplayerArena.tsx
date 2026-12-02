import {
  Check,
  CloudFog,
  Copy,
  Crown,
  LogOut,
  Play,
  Send,
  Skull,
  Trophy,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getAvatarMeta, ShinobiAvatar } from '../../../components/ShinobiAvatar'
import { usePlatform } from '../../../context/PlatformContext'
import { loadShinobiCallsign } from '../../../utils/matchLeaderboard'
import { buildInviteUrl, generateRoomCode } from '../../../utils/room'
import type {
  ReflexDifficulty,
  ReflexLeaderboardCategory,
  ReflexRoomSnapshot,
  ReflexRoundSummary,
  ReflexSkillType,
} from '../types/reflex'
import { formatReactionMs, REFLEX_DIFFICULTY_CONFIGS } from '../utils/reflexLogic'
import { playReflexSkillSound } from '../utils/sound'
import { recordReflexRound, submitReflexLeaderboardScore } from '../utils/storage'
import { ReflexTargetStage, type LiveReflexTelemetry } from './ReflexTargetStage'

const SESSION_KEY = 'shinobi-reflex-mp-session-v1'

interface ReflexMultiplayerArenaProps {
  initialRoomCode?: string | null
  onOpenLeaderboard: (category: ReflexLeaderboardCategory) => void
}

export function ReflexMultiplayerArena({
  initialRoomCode = null,
  onOpenLeaderboard,
}: ReflexMultiplayerArenaProps) {
  const { avatar, isMuted, setReflexRecords } = usePlatform()
  const avatarMeta = getAvatarMeta(avatar)

  const [playerName, setPlayerName] = useState(() => loadShinobiCallsign(avatarMeta.label))
  const [joinCode, setJoinCode] = useState(initialRoomCode ?? '')
  const [difficulty, setDifficulty] = useState<ReflexDifficulty>('medium')
  const [room, setRoom] = useState<ReflexRoomSnapshot | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [nowTick, setNowTick] = useState(() => Date.now())
  const [trapNonce, setTrapNonce] = useState(0)
  const [didPostBoard, setDidPostBoard] = useState(false)
  const [postedRank, setPostedRank] = useState<number | null>(null)

  const clockOffsetRef = useRef(0)
  const lastEventIdRef = useRef<string | null>(null)
  const recordedRoundRef = useRef<number>(0)
  const lastSyncRef = useRef(0)
  const latestTelemetryRef = useRef<LiveReflexTelemetry | null>(null)

  const syncServerTime = (snap: ReflexRoomSnapshot) => {
    clockOffsetRef.current = snap.serverNow - Date.now()
    if (snap.lastEvent && snap.lastEvent.id !== lastEventIdRef.current) {
      lastEventIdRef.current = snap.lastEvent.id
      if (snap.lastEvent.fromId !== playerId && snap.lastEvent.skill === 'trap') {
        setTrapNonce((n) => n + 1)
      }
    }
  }

  // Restore mid-session reconnect
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY)
      if (!raw) return
      const saved = JSON.parse(raw) as { code?: string; playerId?: string }
      if (!saved.code || !saved.playerId) return
      if (initialRoomCode && initialRoomCode !== saved.code) return
      void fetch(
        `/api/reflex-room?code=${encodeURIComponent(saved.code)}&playerId=${encodeURIComponent(saved.playerId)}`,
        { cache: 'no-store' },
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((snap: ReflexRoomSnapshot | null) => {
          if (snap && snap.players.some((p) => p.id === saved.playerId)) {
            setPlayerId(saved.playerId!)
            setRoom(snap)
            syncServerTime(snap)
          }
        })
        .catch(() => {})
    } catch {
      // Ignore sessionStorage errors.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const postAction = useCallback(async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/reflex-room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = (await res.json()) as {
      error?: string
      playerId?: string
      room?: ReflexRoomSnapshot
    }
    if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`)
    return data
  }, [])

  const handleCreate = async () => {
    setBusy(true)
    setError(null)
    try {
      const code = generateRoomCode()
      const data = await postAction({
        action: 'create',
        code,
        name: playerName.trim() || avatarMeta.label,
        avatar,
        difficulty,
      })
      if (data.room && data.playerId) {
        setPlayerId(data.playerId)
        setRoom(data.room)
        syncServerTime(data.room)
        window.sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ code: data.room.code, playerId: data.playerId }),
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room.')
    } finally {
      setBusy(false)
    }
  }

  const handleJoin = async (overrideCode?: string) => {
    const clean = (overrideCode ?? joinCode).trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (clean.length < 4) {
      setError('Enter a valid room code.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const data = await postAction({
        action: 'join',
        code: clean,
        name: playerName.trim() || avatarMeta.label,
        avatar,
      })
      if (data.room && data.playerId) {
        setPlayerId(data.playerId)
        setRoom(data.room)
        syncServerTime(data.room)
        window.sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ code: data.room.code, playerId: data.playerId }),
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room.')
    } finally {
      setBusy(false)
    }
  }

  const handleLeave = async () => {
    if (room && playerId) {
      await postAction({ action: 'leave', code: room.code, playerId }).catch(() => {})
    }
    window.sessionStorage.removeItem(SESSION_KEY)
    setRoom(null)
    setPlayerId(null)
    setDidPostBoard(false)
    setPostedRank(null)
  }

  // Adaptive room poll
  useEffect(() => {
    if (!room || !playerId) return
    const ms = room.status === 'playing' || room.status === 'countdown' ? 650 : 1200
    const id = window.setInterval(async () => {
      try {
        const res = await fetch(
          `/api/reflex-room?code=${encodeURIComponent(room.code)}&playerId=${encodeURIComponent(playerId)}`,
          { cache: 'no-store' },
        )
        if (!res.ok) return
        const snap = (await res.json()) as ReflexRoomSnapshot
        setRoom(snap)
        syncServerTime(snap)
      } catch {
        // Ignore transient poll errors.
      }
    }, ms)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.code, room?.status, playerId])

  // Adaptive local clock for countdown / skill cooldowns
  useEffect(() => {
    if (!room) return
    const fast = room.status === 'countdown' || room.status === 'playing'
    const id = window.setInterval(() => setNowTick(Date.now()), fast ? 120 : 500)
    return () => window.clearInterval(id)
  }, [room?.status])

  const me = room?.players.find((p) => p.id === playerId) ?? null
  const isHost = Boolean(me?.isHost)
  const serverNow = nowTick + clockOffsetRef.current

  const effectiveStatus =
    room?.status === 'countdown' && room.countdownEndsAt && serverNow >= room.countdownEndsAt
      ? 'playing'
      : room?.status === 'playing' && room.endsAt && serverNow >= room.endsAt
        ? 'finished'
        : room?.status ?? 'waiting'

  const countdownSec =
    room?.countdownEndsAt && effectiveStatus === 'countdown'
      ? Math.max(1, Math.ceil((room.countdownEndsAt - serverNow) / 1000))
      : null

  const smokeActive = Boolean(me && me.smokeUntil > serverNow)
  const cooldownMs = me ? Math.max(0, me.skillCooldownUntil - serverNow) : 0
  const canCast = effectiveStatus === 'playing' && Boolean(me && me.skillCharges > 0 && cooldownMs <= 0)

  const handleCastSkill = useCallback(
    async (skill: ReflexSkillType) => {
      if (!room || !playerId || !canCast) return
      playReflexSkillSound(isMuted)
      try {
        const data = await postAction({ action: 'skill', code: room.code, playerId, skill })
        if (data.room) {
          setRoom(data.room)
          syncServerTime(data.room)
        }
      } catch {
        // Ignore cooldown race.
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [room?.code, playerId, canCast, isMuted, postAction],
  )

  // Hotkeys 1 & 2 for fast skill casting during duel
  useEffect(() => {
    if (effectiveStatus !== 'playing') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') void handleCastSkill('smoke')
      if (e.key === '2') void handleCastSkill('trap')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [effectiveStatus, handleCastSkill])

  const handleTelemetry = useCallback(
    (stats: LiveReflexTelemetry) => {
      latestTelemetryRef.current = stats
      if (!room || !playerId) return
      const now = Date.now()
      if (now - lastSyncRef.current < 550) return
      lastSyncRef.current = now
      void postAction({
        action: 'progress',
        code: room.code,
        playerId,
        ...stats,
        finished: false,
      })
        .then((d) => {
          if (d.room) {
            setRoom(d.room)
            syncServerTime(d.room)
          }
        })
        .catch(() => {})
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [room?.code, playerId, postAction],
  )

  const handleRoundComplete = useCallback(
    (summary: ReflexRoundSummary) => {
      if (!room || !playerId) return
      void postAction({
        action: 'progress',
        code: room.code,
        playerId,
        score: summary.score,
        hits: summary.hits,
        misses: summary.misses,
        decoyHits: summary.decoyHits,
        streak: summary.bestStreak,
        bestStreak: summary.bestStreak,
        avgReactionMs: summary.avgReactionMs,
        accuracy: summary.accuracy,
        finished: true,
      })
        .then((d) => {
          if (d.room) {
            setRoom(d.room)
            syncServerTime(d.room)
          }
        })
        .catch(() => {})

      if (recordedRoundRef.current !== room.round) {
        recordedRoundRef.current = room.round
        const myRank = room.players.find((p) => p.id === playerId)?.rank
        const saved = recordReflexRound(room.difficulty, summary, { wonMultiplayer: myRank === 1 })
        setReflexRecords(saved.records)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [room?.code, room?.round, room?.difficulty, playerId, postAction, setReflexRecords],
  )

  const handlePostDuelLeaderboard = async () => {
    if (!me || didPostBoard || me.hits < 1 || me.score < 50) return
    const res = await submitReflexLeaderboardScore({
      category: 'multiplayer',
      playerName: me.name,
      avatar: me.avatar,
      score: me.score,
      avgReactionMs: me.avgReactionMs || 450,
      fastestReactionMs: null,
      accuracy: me.accuracy,
      hits: me.hits,
      bestStreak: me.bestStreak,
    })
    setDidPostBoard(res.ok)
    setPostedRank(res.rank)
  }

  // ── LOBBY ENTRY (NOT IN ROOM) ──
  if (!room || !playerId) {
    return (
      <div className="grid md:grid-cols-2 gap-5">
        <div className="border-2 border-slate-950/20 dark:border-cyan-400/30 bg-white/88 dark:bg-[#120e1f]/88 backdrop-blur-md p-5 space-y-4">
          <h3 className="font-naruto text-3xl text-slate-950 dark:text-white tracking-wider">
            CREATE 2–6P ROOM
          </h3>

          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            maxLength={16}
            placeholder="Your shinobi name"
            className="w-full border-2 border-slate-900/20 dark:border-white/20 bg-white dark:bg-black/40 px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-400"
          />

          <div className="flex gap-1.5">
            {(Object.values(REFLEX_DIFFICULTY_CONFIGS)).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className={`flex-1 border-2 py-1.5 font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  difficulty === d.id
                    ? 'border-slate-950 dark:border-cyan-300 bg-cyan-400 text-slate-950'
                    : 'border-slate-900/15 dark:border-white/15 text-slate-600 dark:text-slate-300'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCreate()}
            className="w-full border-2 border-slate-950 dark:border-cyan-300 bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 py-3 font-naruto text-2xl tracking-widest cursor-pointer disabled:opacity-50"
          >
            {busy ? 'CREATING...' : 'CREATE ROOM'}
          </button>
        </div>

        <div className="border-2 border-slate-950/20 dark:border-white/15 bg-white/88 dark:bg-[#120e1f]/88 backdrop-blur-md p-5 space-y-4">
          <h3 className="font-naruto text-3xl text-slate-950 dark:text-white tracking-wider">
            JOIN ROOM
          </h3>

          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={8}
            placeholder="ROOM CODE (e.g. KONOHA)"
            className="w-full border-2 border-slate-900/20 dark:border-white/20 bg-white dark:bg-black/40 px-3.5 py-2 font-mono text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white focus:outline-none focus:border-amber-400"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleJoin()}
            className="w-full border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 py-3 font-naruto text-2xl tracking-widest cursor-pointer disabled:opacity-50"
          >
            {busy ? 'JOINING...' : 'JOIN DUEL'}
          </button>

          {error && (
            <p className="font-mono text-xs font-bold text-red-500">{error}</p>
          )}
        </div>
      </div>
    )
  }

  // ── IN ROOM ──
  const inviteUrl = buildInviteUrl(room.code, '/shinobi-reflex')
  const sortedPlayers = [...room.players].sort((a, b) => {
    if (a.rank && b.rank) return a.rank - b.rank
    return b.score - a.score
  })

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 1800)
    } catch {
      setCopiedLink(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Compact Room Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-slate-950/20 dark:border-white/15 bg-white/88 dark:bg-[#120e1f]/88 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-black tracking-widest bg-cyan-400 text-slate-950 px-2.5 py-0.5">
            {room.code}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
            <Users className="h-3.5 w-3.5" />
            {room.players.length}/{room.maxPlayers}
          </span>
          <span className="font-mono text-[10px] font-bold uppercase text-amber-600 dark:text-amber-300">
            {REFLEX_DIFFICULTY_CONFIGS[room.difficulty].label}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void copyInvite()}
            className="inline-flex items-center gap-1.5 border border-slate-900/20 dark:border-white/20 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200 hover:border-cyan-400 cursor-pointer"
          >
            {copiedLink ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            <span>{copiedLink ? 'COPIED' : 'INVITE'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLeave()}
            className="inline-flex items-center gap-1 border border-red-500/40 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3 w-3" />
            <span>LEAVE</span>
          </button>
        </div>
      </div>

      {/* Live 2-6 Player Standings Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {sortedPlayers.map((p) => {
          const isMe = p.id === playerId
          return (
            <div
              key={p.id}
              className={`flex items-center justify-between gap-2 border-2 px-3 py-2 ${
                isMe
                  ? 'border-cyan-400 bg-cyan-500/12'
                  : 'border-slate-900/15 dark:border-white/15 bg-white/80 dark:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-xs font-black text-amber-500 w-5">
                  {p.rank ? `#${p.rank}` : '·'}
                </span>
                <ShinobiAvatar avatar={p.avatar} size="xs" sharp />
                <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                  {p.name}
                </span>
                {p.isHost && <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
              </div>
              <div className="font-mono text-xs font-black tabular-nums shrink-0 text-orange-600 dark:text-amber-300">
                {p.score}
                <span className="text-[10px] text-slate-400 ml-1">
                  {formatReactionMs(p.avgReactionMs || null)}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Multiplayer Jutsu Skills Bar (Active During Duel) */}
      {effectiveStatus === 'playing' && me && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-cyan-400/40 bg-slate-950/85 px-4 py-2 text-white">
          <span className="font-mono text-[11px] font-bold uppercase text-cyan-300">
            JUTSU CHARGES: <strong>{me.skillCharges}</strong>
            {cooldownMs > 0 && ` · CD ${(cooldownMs / 1000).toFixed(1)}s`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canCast}
              onClick={() => void handleCastSkill('smoke')}
              className="inline-flex items-center gap-1.5 border border-cyan-300 bg-cyan-500/20 hover:bg-cyan-400 hover:text-slate-950 px-3 py-1 font-mono text-[11px] font-black uppercase cursor-pointer disabled:opacity-40"
            >
              <CloudFog className="h-3.5 w-3.5" />
              <span>[1] SMOKE 2s</span>
            </button>
            <button
              type="button"
              disabled={!canCast}
              onClick={() => void handleCastSkill('trap')}
              className="inline-flex items-center gap-1.5 border border-purple-400 bg-purple-500/20 hover:bg-purple-400 hover:text-slate-950 px-3 py-1 font-mono text-[11px] font-black uppercase cursor-pointer disabled:opacity-40"
            >
              <Skull className="h-3.5 w-3.5" />
              <span>[2] CLONE TRAP</span>
            </button>
          </div>
        </div>
      )}

      {/* Shared Synchronized Target Arena */}
      <ReflexTargetStage
        difficulty={room.difficulty}
        active={effectiveStatus === 'playing'}
        seed={room.roundSeed}
        isMuted={isMuted}
        smokeActive={smokeActive}
        trapNonce={trapNonce}
        onTelemetry={handleTelemetry}
        onRoundComplete={handleRoundComplete}
        idleOverlay={
          effectiveStatus === 'waiting' ? (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center gap-4"
            >
              <h3 className="font-naruto text-4xl text-white tracking-wider">
                {room.players.length < 2 ? 'WAITING FOR RIVALS...' : 'READY TO STRIKE!'}
              </h3>
              {isHost ? (
                <button
                  type="button"
                  disabled={room.players.length < 2}
                  onClick={() => {
                    setDidPostBoard(false)
                    setPostedRank(null)
                    void postAction({ action: 'start', code: room.code, playerId })
                      .then((d) => d.room && setRoom(d.room))
                      .catch((err) => setError(err instanceof Error ? err.message : 'Start failed'))
                  }}
                  className="inline-flex items-center gap-2 border-2 border-cyan-300 bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 px-7 py-3 font-naruto text-2xl tracking-widest cursor-pointer disabled:opacity-40"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>START DUEL ({room.players.length}P)</span>
                </button>
              ) : (
                <p className="font-mono text-xs font-bold uppercase text-cyan-300">
                  WAITING FOR HOST TO START...
                </p>
              )}
              {error && <p className="font-mono text-xs text-red-400">{error}</p>}
            </div>
          ) : effectiveStatus === 'countdown' ? (
            <div className="absolute inset-0 z-30 bg-slate-950/80 flex flex-col items-center justify-center gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-cyan-300">
                SYNCING {room.players.length} SHINOBI
              </span>
              <span className="font-naruto text-8xl text-amber-300">{countdownSec ?? 1}</span>
            </div>
          ) : effectiveStatus === 'finished' ? (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center"
            >
              <div className="w-full max-w-md space-y-4">
                <h3 className="font-naruto text-4xl text-amber-300 tracking-wider">
                  {sortedPlayers[0]?.name} WINS!!
                </h3>

                <div className="divide-y divide-white/10 border border-white/15 bg-white/[0.04]">
                  {sortedPlayers.map((p, idx) => (
                    <div key={p.id} className="px-3.5 py-2 flex items-center justify-between text-xs">
                      <span className="font-bold text-white">
                        #{idx + 1} {p.name} {p.id === playerId && '(YOU)'}
                      </span>
                      <span className="font-mono font-black text-cyan-300">
                        {p.score} PTS · {formatReactionMs(p.avgReactionMs || null)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {me && me.score >= 50 && !didPostBoard && (
                    <button
                      type="button"
                      onClick={() => void handlePostDuelLeaderboard()}
                      className="inline-flex items-center gap-1.5 bg-cyan-400 text-slate-950 px-4 py-2 font-mono text-xs font-black uppercase cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>POST TO BOARD</span>
                    </button>
                  )}
                  {didPostBoard && (
                    <button
                      type="button"
                      onClick={() => onOpenLeaderboard('multiplayer')}
                      className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 px-4 py-2 font-mono text-xs font-black uppercase cursor-pointer"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      <span>{postedRank ? `RANK #${postedRank} →` : 'BOARD →'}</span>
                    </button>
                  )}
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => {
                        setDidPostBoard(false)
                        setPostedRank(null)
                        void postAction({ action: 'rematch', code: room.code, playerId })
                          .then((d) => d.room && setRoom(d.room))
                          .catch(() => {})
                      }}
                      className="border-2 border-cyan-300 bg-gradient-to-r from-cyan-400 to-amber-300 text-slate-950 px-5 py-2 font-naruto text-xl tracking-wider cursor-pointer"
                    >
                      REMATCH
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null
        }
      />
    </div>
  )
}
