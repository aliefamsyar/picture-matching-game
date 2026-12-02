import { useCallback, useEffect, useRef, useState } from 'react'
import { getRaceLevelConfig } from '../data/gameConfig'
import type {
  JutsuType,
  MultiplayerLevel,
  OnlineConnectionStatus,
  OnlineRoomPlayerState,
  OnlineRoomSnapshot,
  PlayerRaceState,
  ShinobiAvatarId,
  TauntId,
} from '../types/game'

interface UseOnlineRaceOptions {
  enabled: boolean
  roomCode: string
  playerName: string
  avatar: ShinobiAvatarId
  onRaceStart: () => void
  onOpponentWin: (winnerName: string) => void
  onRematch: () => void
  onReceiveJutsu?: (jutsu: JutsuType, fromName: string) => void
  onReceiveTaunt?: (taunt: TauntId, fromName: string, fromAvatar: ShinobiAvatarId) => void
}

function generateClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

function createInitialOpponent(name: string): PlayerRaceState {
  const lv1 = getRaceLevelConfig(1)
  return {
    id: 'online-rival',
    name,
    avatar: 'sasuke',
    currentLevel: 1,
    matchedPairs: 0,
    totalPairs: lv1.pairs,
    score: 0,
    moves: 0,
    finishedAllLevels: false,
  }
}

export function useOnlineRace({
  enabled,
  roomCode,
  playerName,
  avatar,
  onRaceStart,
  onOpponentWin,
  onRematch,
  onReceiveJutsu,
  onReceiveTaunt,
}: UseOnlineRaceOptions) {
  const [status, setStatus] = useState<OnlineConnectionStatus>('idle')
  const [role, setRole] = useState<'host' | 'guest' | null>(null)
  const [isOpponentOnline, setIsOpponentOnline] = useState(true)
  const [players, setPlayers] = useState<OnlineRoomPlayerState[]>([])
  const [maxPlayers, setMaxPlayers] = useState<number>(6)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [opponent, setOpponent] = useState<PlayerRaceState>(() =>
    createInitialOpponent('Waiting for rival...'),
  )

  const playerIdRef = useRef<string>(generateClientId())
  const lastRoundRef = useRef<number>(0)
  const reportedWinnerRoundRef = useRef<number>(0)
  const lastEventIdRef = useRef<string | null>(null)
  const callbacksRef = useRef({
    onRaceStart,
    onOpponentWin,
    onRematch,
    onReceiveJutsu,
    onReceiveTaunt,
  })

  useEffect(() => {
    callbacksRef.current = {
      onRaceStart,
      onOpponentWin,
      onRematch,
      onReceiveJutsu,
      onReceiveTaunt,
    }
  }, [onRaceStart, onOpponentWin, onRematch, onReceiveJutsu, onReceiveTaunt])

  const applySnapshot = useCallback((room: OnlineRoomSnapshot) => {
    const myId = playerIdRef.current
    const amHost = room.host.id === myId
    const roster: OnlineRoomPlayerState[] =
      room.players && room.players.length > 0
        ? room.players
        : [
            { ...room.host, isHost: true, online: room.hostOnline, rank: null },
            ...(room.guest
              ? [{ ...room.guest, isHost: false, online: room.guestOnline, rank: null }]
              : []),
          ]

    setPlayers(roster)
    if (typeof room.maxPlayers === 'number') {
      setMaxPlayers(room.maxPlayers)
    }

    const rivals = roster.filter((p) => p.id !== myId)
    if (rivals.length > 0) {
      // Pick the leading rival for compact single-opponent displays
      const leadRival = [...rivals].sort((a, b) => {
        if (a.finishedAllLevels !== b.finishedAllLevels) return a.finishedAllLevels ? -1 : 1
        if (b.currentLevel !== a.currentLevel) return b.currentLevel - a.currentLevel
        if (b.matchedPairs !== a.matchedPairs) return b.matchedPairs - a.matchedPairs
        return b.score - a.score
      })[0]
      setOpponent(leadRival)
      setIsOpponentOnline(rivals.some((r) => r.online))
    } else {
      setOpponent(createInitialOpponent('Waiting for shinobi...'))
      setIsOpponentOnline(true)
    }

    if (room.status === 'waiting') {
      setStatus('waiting')
    } else if (room.status === 'connected') {
      setStatus('connected')
    } else if (room.status === 'racing' || room.status === 'finished') {
      setStatus('racing')
    }

    if (
      room.round > lastRoundRef.current &&
      (room.status === 'racing' || room.status === 'finished')
    ) {
      const wasFirstRound = lastRoundRef.current === 0
      lastRoundRef.current = room.round
      if (wasFirstRound) {
        callbacksRef.current.onRaceStart()
      } else {
        callbacksRef.current.onRematch()
      }
    }

    if (
      room.status === 'finished' &&
      room.winnerName &&
      reportedWinnerRoundRef.current !== room.round
    ) {
      const mySlot = roster.find((p) => p.id === myId) ?? (amHost ? room.host : room.guest)
      if (!mySlot?.finishedAllLevels) {
        reportedWinnerRoundRef.current = room.round
        callbacksRef.current.onOpponentWin(room.winnerName)
      }
    }

    // Handle incoming Jutsu or Taunt event from rival exactly once
    if (
      room.lastEvent &&
      room.lastEvent.id !== lastEventIdRef.current &&
      room.lastEvent.fromId !== myId
    ) {
      lastEventIdRef.current = room.lastEvent.id
      if (room.lastEvent.kind === 'jutsu') {
        const jutsu = room.lastEvent.value as JutsuType
        if (jutsu === 'smoke' || jutsu === 'genjutsu' || jutsu === 'sharingan') {
          callbacksRef.current.onReceiveJutsu?.(jutsu, room.lastEvent.fromName)
        }
      } else if (room.lastEvent.kind === 'taunt') {
        const taunt = room.lastEvent.value as TauntId
        callbacksRef.current.onReceiveTaunt?.(
          taunt,
          room.lastEvent.fromName,
          room.lastEvent.fromAvatar,
        )
      }
    }
  }, [])

  useEffect(() => {
    if (!enabled) return

    let isCancelled = false
    let pollTimer: number | null = null
    const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')

    lastRoundRef.current = 0
    reportedWinnerRoundRef.current = 0
    lastEventIdRef.current = null
    setStatus('connecting')
    setIsOpponentOnline(true)
    setErrorMessage(null)

    const pollRoom = async () => {
      if (isCancelled) return
      try {
        const res = await fetch(
          `/api/room?code=${encodeURIComponent(cleanCode)}&playerId=${encodeURIComponent(playerIdRef.current)}`,
          {
            cache: 'no-store',
          },
        )
        if (!res.ok) return
        const data = (await res.json()) as { room?: OnlineRoomSnapshot }
        if (!isCancelled && data.room) {
          applySnapshot(data.room)
        }
      } catch {
        // Ignore transient network hiccups.
      }
    }

    const joinRoom = async () => {
      try {
        const res = await fetch('/api/room', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'join',
            code: cleanCode,
            playerId: playerIdRef.current,
            playerName,
            avatar,
          }),
        })

        const data = (await res.json()) as {
          role?: 'host' | 'guest'
          room?: OnlineRoomSnapshot
          error?: string
        }

        if (isCancelled) return

        if (!res.ok || !data.room) {
          setStatus('error')
          setErrorMessage(
            data.error ?? 'Could not join room. Check the scroll code and try again.',
          )
          return
        }

        setRole(data.role ?? 'host')
        setErrorMessage(null)
        // Mark any stale pre-join event as already seen
        if (data.room.lastEvent) {
          lastEventIdRef.current = data.room.lastEvent.id
        }
        applySnapshot(data.room)

        pollTimer = window.setInterval(() => {
          void pollRoom()
        }, 900)
      } catch {
        if (!isCancelled) {
          setStatus('error')
          setErrorMessage(
            'Online server unreachable (on local Vite dev use `vercel dev` or open shinobibrain.vercel.app).',
          )
        }
      }
    }

    void joinRoom()

    return () => {
      isCancelled = true
      if (pollTimer !== null) {
        window.clearInterval(pollTimer)
      }
    }
  }, [applySnapshot, avatar, enabled, playerName, roomCode])

  const startOnlineRace = useCallback(async () => {
    const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    try {
      const res = await fetch('/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          code: cleanCode,
          playerId: playerIdRef.current,
        }),
      })
      const data = (await res.json()) as { room?: OnlineRoomSnapshot; error?: string }
      if (res.ok && data.room) {
        applySnapshot(data.room)
      } else if (data.error) {
        setErrorMessage(data.error)
      }
    } catch {
      setErrorMessage('Could not start duel. Check connection and try again.')
    }
  }, [applySnapshot, roomCode])

  const sendProgress = useCallback(
    async (payload: {
      currentLevel: MultiplayerLevel
      matchedPairs: number
      totalPairs: number
      score: number
      moves: number
      finishedAllLevels: boolean
    }) => {
      const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
      try {
        const res = await fetch('/api/room', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'progress',
            code: cleanCode,
            playerId: playerIdRef.current,
            ...payload,
          }),
        })
        const data = (await res.json()) as { room?: OnlineRoomSnapshot }
        if (res.ok && data.room) {
          applySnapshot(data.room)
        }
      } catch {
        // Next poll will sync.
      }
    },
    [applySnapshot, roomCode],
  )

  const sendJutsu = useCallback(
    async (jutsu: JutsuType) => {
      const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
      try {
        await fetch('/api/room', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'event',
            code: cleanCode,
            playerId: playerIdRef.current,
            kind: 'jutsu',
            value: jutsu,
          }),
        })
      } catch {
        // Ignore transient failure.
      }
    },
    [roomCode],
  )

  const sendTaunt = useCallback(
    async (taunt: TauntId) => {
      const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
      try {
        await fetch('/api/room', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'event',
            code: cleanCode,
            playerId: playerIdRef.current,
            kind: 'taunt',
            value: taunt,
          }),
        })
      } catch {
        // Ignore transient failure.
      }
    },
    [roomCode],
  )

  const sendRematch = useCallback(async () => {
    const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    try {
      const res = await fetch('/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'rematch',
          code: cleanCode,
          playerId: playerIdRef.current,
        }),
      })
      const data = (await res.json()) as { room?: OnlineRoomSnapshot }
      if (res.ok && data.room) {
        applySnapshot(data.room)
      }
    } catch {
      setErrorMessage('Could not start rematch. Try again.')
    }
  }, [applySnapshot, roomCode])

  return {
    myPlayerId: playerIdRef.current,
    status,
    role,
    isOpponentOnline,
    players,
    maxPlayers,
    errorMessage,
    opponent,
    startOnlineRace,
    sendProgress,
    sendJutsu,
    sendTaunt,
    sendRematch,
  }
}
