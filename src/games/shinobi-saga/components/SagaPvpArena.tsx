import { Check, Copy, LogOut, Play, Send, Swords, Trophy } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getAvatarMeta, ShinobiAvatar } from '../../../components/ShinobiAvatar'
import { usePlatform } from '../../../context/PlatformContext'
import { loadShinobiCallsign } from '../../../utils/matchLeaderboard'
import { buildInviteUrl, generateRoomCode } from '../../../utils/room'
import { SAGA_ELEMENTS } from '../data/sagaData'
import type { SagaLeaderboardCategory, SagaPvpRoomSnapshot } from '../types/saga'
import { playSagaVfxSound } from '../utils/sound'
import { applyPvpVictory, submitSagaLeaderboard } from '../utils/storage'
import { SagaBattleStage } from './SagaBattleStage'

const PVP_SESSION_KEY = 'shinobi-saga-pvp-session-v1'

interface SagaPvpArenaProps {
  initialRoomCode?: string | null
  onOpenLeaderboard: (cat: SagaLeaderboardCategory) => void
}

export function SagaPvpArena({
  initialRoomCode = null,
  onOpenLeaderboard,
}: SagaPvpArenaProps) {
  const { avatar, isMuted, sagaProfile, setSagaProfile } = usePlatform()
  const avatarMeta = getAvatarMeta(avatar)

  const [playerName, setPlayerName] = useState(() => loadShinobiCallsign(avatarMeta.label))
  const [joinCode, setJoinCode] = useState(initialRoomCode ?? '')
  const [room, setRoom] = useState<SagaPvpRoomSnapshot | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [didPost, setDidPost] = useState(false)
  const [postedRank, setPostedRank] = useState<number | null>(null)

  const lastEventIdRef = useRef<string | null>(null)
  const recordedWinRoundRef = useRef(0)

  const handleRoomUpdate = useCallback(
    (snap: SagaPvpRoomSnapshot, myId: string | null) => {
      setRoom(snap)
      if (snap.lastEvent && snap.lastEvent.id !== lastEventIdRef.current) {
        lastEventIdRef.current = snap.lastEvent.id
        playSagaVfxSound(isMuted, snap.lastEvent.vfx)
      }
      if (
        snap.status === 'finished' &&
        myId &&
        snap.winnerId === myId &&
        recordedWinRoundRef.current !== snap.round
      ) {
        recordedWinRoundRef.current = snap.round
        const res = applyPvpVictory(sagaProfile, 1800)
        setSagaProfile(res.profile)
      }
    },
    [isMuted, sagaProfile, setSagaProfile],
  )

  const postAction = useCallback(async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/saga-room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = (await res.json()) as {
      error?: string
      playerId?: string
      room?: SagaPvpRoomSnapshot
    }
    if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`)
    return data
  }, [])

  // Restore mid-session PvP reconnect
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(PVP_SESSION_KEY)
      if (!raw) return
      const saved = JSON.parse(raw) as { code?: string; playerId?: string }
      if (!saved.code || !saved.playerId) return
      if (initialRoomCode && initialRoomCode !== saved.code) return
      void fetch(
        `/api/saga-room?code=${encodeURIComponent(saved.code)}&playerId=${encodeURIComponent(saved.playerId)}`,
        { cache: 'no-store' },
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((snap: SagaPvpRoomSnapshot | null) => {
          if (snap && snap.players.some((p) => p.id === saved.playerId)) {
            setPlayerId(saved.playerId!)
            handleRoomUpdate(snap, saved.playerId!)
          }
        })
        .catch(() => {})
    } catch {
      // Ignore sessionStorage errors.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Poll active room state
  useEffect(() => {
    if (!room || !playerId) return
    const ms = room.status === 'battling' ? 750 : 1200
    const id = window.setInterval(async () => {
      try {
        const res = await fetch(
          `/api/saga-room?code=${encodeURIComponent(room.code)}&playerId=${encodeURIComponent(playerId)}`,
          { cache: 'no-store' },
        )
        if (!res.ok) return
        const snap = (await res.json()) as SagaPvpRoomSnapshot
        handleRoomUpdate(snap, playerId)
      } catch {
        // Ignore transient poll error.
      }
    }, ms)
    return () => window.clearInterval(id)
  }, [room?.code, room?.status, playerId, handleRoomUpdate])

  const handleCreate = async () => {
    setBusy(true)
    setError(null)
    try {
      const data = await postAction({
        action: 'create',
        code: generateRoomCode(),
        name: playerName.trim() || avatarMeta.label,
        avatar,
        primaryElement: sagaProfile.primaryElement,
        secondaryElement: sagaProfile.secondaryElement,
      })
      if (data.room && data.playerId) {
        setPlayerId(data.playerId)
        handleRoomUpdate(data.room, data.playerId)
        window.sessionStorage.setItem(
          PVP_SESSION_KEY,
          JSON.stringify({ code: data.room.code, playerId: data.playerId }),
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room.')
    } finally {
      setBusy(false)
    }
  }

  const handleJoin = async () => {
    const clean = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (clean.length < 4) {
      setError('Enter valid room code.')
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
        primaryElement: sagaProfile.primaryElement,
        secondaryElement: sagaProfile.secondaryElement,
      })
      if (data.room && data.playerId) {
        setPlayerId(data.playerId)
        handleRoomUpdate(data.room, data.playerId)
        window.sessionStorage.setItem(
          PVP_SESSION_KEY,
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
    window.sessionStorage.removeItem(PVP_SESSION_KEY)
    setRoom(null)
    setPlayerId(null)
    setDidPost(false)
    setPostedRank(null)
  }

  const handleAct = useCallback(
    async (moveId: string) => {
      if (!room || !playerId || busy) return
      setBusy(true)
      try {
        const data = await postAction({
          action: 'act',
          code: room.code,
          playerId,
          moveId,
        })
        if (data.room) handleRoomUpdate(data.room, playerId)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Turn action failed.')
      } finally {
        setBusy(false)
      }
    },
    [room, playerId, busy, postAction, handleRoomUpdate],
  )

  const handlePostPvpBoard = async () => {
    if (didPost) return
    const res = await submitSagaLeaderboard({
      category: 'pvp',
      playerName: playerName.trim() || avatarMeta.label,
      avatar,
      profile: sagaProfile,
    })
    setDidPost(res.ok)
    setPostedRank(res.rank)
  }

  // ── NOT IN ROOM ──
  if (!room || !playerId) {
    const prim = SAGA_ELEMENTS[sagaProfile.primaryElement]
    const sec = SAGA_ELEMENTS[sagaProfile.secondaryElement]
    return (
      <div className="grid md:grid-cols-2 gap-5">
        <div className="border-2 border-slate-950/20 dark:border-amber-400/30 bg-white/88 dark:bg-[#130d1e]/88 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-naruto text-3xl text-slate-950 dark:text-white tracking-wider">
              CREATE 1V1 ARENA
            </h3>
            <span className="font-mono text-[10px] font-black text-amber-600 dark:text-amber-300">
              {prim.jp} + {sec.jp}
            </span>
          </div>

          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            maxLength={16}
            placeholder="Your shinobi name"
            className="w-full border-2 border-slate-900/20 dark:border-white/20 bg-white dark:bg-black/40 px-3.5 py-2 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-400"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCreate()}
            className="w-full border-2 border-slate-950 dark:border-amber-300 bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 py-3 font-naruto text-2xl tracking-widest cursor-pointer disabled:opacity-50"
          >
            {busy ? 'OPENING...' : 'CREATE PVP ROOM'}
          </button>
        </div>

        <div className="border-2 border-slate-950/20 dark:border-white/15 bg-white/88 dark:bg-[#130d1e]/88 p-5 space-y-4">
          <h3 className="font-naruto text-3xl text-slate-950 dark:text-white tracking-wider">
            JOIN RIVAL ROOM
          </h3>

          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={8}
            placeholder="ROOM CODE"
            className="w-full border-2 border-slate-900/20 dark:border-white/20 bg-white dark:bg-black/40 px-3.5 py-2 font-mono text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleJoin()}
            className="w-full border-2 border-slate-950 dark:border-red-400 bg-red-600 hover:bg-red-500 text-white py-3 font-naruto text-2xl tracking-widest cursor-pointer disabled:opacity-50"
          >
            {busy ? 'JOINING...' : 'JOIN 1V1 DUEL'}
          </button>

          {error && <p className="font-mono text-xs font-bold text-red-500">{error}</p>}
        </div>
      </div>
    )
  }

  // ── IN ROOM ──
  const inviteUrl = buildInviteUrl(room.code, '/shinobi-saga')
  const me = room.players.find((p) => p.id === playerId) ?? room.players[0]
  const rival = room.players.find((p) => p.id !== playerId) ?? null
  const isHost = Boolean(me?.isHost)

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Room Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-slate-950/20 dark:border-white/15 bg-white/88 dark:bg-[#130d1e]/88 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-black tracking-widest bg-amber-400 text-slate-950 px-2.5 py-0.5">
            {room.code}
          </span>
          <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
            {room.players.length}/2 SHINOBI · BALANCED LV.6
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void copyInvite()}
            className="inline-flex items-center gap-1.5 border border-slate-900/20 dark:border-white/20 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200 hover:border-amber-400 cursor-pointer"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'COPIED' : 'INVITE LINK'}</span>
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

      {/* Waiting Room or Active Turn-Based Ninja Saga Stage */}
      {!rival || room.status === 'waiting' ? (
        <div className="border-2 border-slate-950/20 dark:border-amber-400/30 bg-white/88 dark:bg-[#130d1e]/88 p-8 text-center space-y-5">
          <div className="flex items-center justify-center gap-8">
            <div className="flex flex-col items-center gap-2">
              <ShinobiAvatar avatar={me.avatar} size="lg" sharp />
              <span className="font-naruto text-2xl text-slate-950 dark:text-white">{me.name}</span>
              <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-300">
                {SAGA_ELEMENTS[me.primaryElement].jp} + {SAGA_ELEMENTS[me.secondaryElement].jp}
              </span>
            </div>

            <Swords className="h-8 w-8 text-red-500" />

            <div className="flex flex-col items-center gap-2">
              {rival ? (
                <>
                  <ShinobiAvatar avatar={rival.avatar} size="lg" sharp />
                  <span className="font-naruto text-2xl text-slate-950 dark:text-white">
                    {rival.name}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-300">
                    {SAGA_ELEMENTS[rival.primaryElement].jp} + {SAGA_ELEMENTS[rival.secondaryElement].jp}
                  </span>
                </>
              ) : (
                <div className="h-14 w-14 border-2 border-dashed border-slate-400 dark:border-white/25 flex items-center justify-center font-mono text-xs text-slate-400">
                  ?
                </div>
              )}
            </div>
          </div>

          {isHost ? (
            <button
              type="button"
              disabled={!rival}
              onClick={() => {
                setDidPost(false)
                setPostedRank(null)
                void postAction({ action: 'start', code: room.code, playerId })
                  .then((d) => d.room && handleRoomUpdate(d.room, playerId))
                  .catch((err) => setError(err instanceof Error ? err.message : 'Start failed'))
              }}
              className="inline-flex items-center gap-2 border-2 border-slate-950 dark:border-amber-300 bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 px-8 py-3 font-naruto text-2xl tracking-widest cursor-pointer disabled:opacity-40"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>{rival ? 'START 1V1 DUEL' : 'SHARE CODE TO INVITE'}</span>
            </button>
          ) : (
            <p className="font-mono text-xs font-bold uppercase text-amber-600 dark:text-amber-300">
              WAITING FOR HOST TO START DUEL...
            </p>
          )}
        </div>
      ) : (
        <SagaBattleStage
          leftFighter={me}
          rightFighter={rival}
          activePlayerId={room.activePlayerId}
          myPlayerId={playerId}
          turnNumber={room.turnNumber}
          arenaTheme="shrine"
          lastEvent={room.lastEvent}
          busy={busy}
          onSelectMove={(moveId) => void handleAct(moveId)}
          overlay={
            room.status === 'finished' ? (
              <div className="absolute inset-0 z-30 bg-slate-950/88 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center gap-4">
                <h3
                  className={`font-naruto text-5xl tracking-wider ${
                    room.winnerId === playerId ? 'text-amber-300' : 'text-red-400'
                  }`}
                >
                  {room.winnerName} WINS!!
                </h3>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {room.winnerId === playerId && !didPost && (
                    <button
                      type="button"
                      onClick={() => void handlePostPvpBoard()}
                      className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 px-4 py-2 font-mono text-xs font-black uppercase cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>POST PVP WIN</span>
                    </button>
                  )}
                  {didPost && (
                    <button
                      type="button"
                      onClick={() => onOpenLeaderboard('pvp')}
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
                        setDidPost(false)
                        setPostedRank(null)
                        void postAction({ action: 'rematch', code: room.code, playerId })
                          .then((d) => d.room && handleRoomUpdate(d.room, playerId))
                          .catch(() => {})
                      }}
                      className="border-2 border-amber-300 bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 px-6 py-2 font-naruto text-2xl tracking-wider cursor-pointer"
                    >
                      REMATCH
                    </button>
                  )}
                </div>
              </div>
            ) : null
          }
        />
      )}
    </div>
  )
}
