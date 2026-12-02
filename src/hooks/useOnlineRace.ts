import { useCallback, useEffect, useRef, useState } from 'react'
import { getRaceLevelConfig } from '../data/gameConfig'
import type {
  MultiplayerLevel,
  OnlineConnectionStatus,
  OnlineRoomSnapshot,
  PlayerRaceState,
} from '../types/game'

interface UseOnlineRaceOptions {
  enabled: boolean
  roomCode: string
  playerName: string
  onRaceStart: () => void
  onOpponentWin: (winnerName: string) => void
  onRematch: () => void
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
  onRaceStart,
  onOpponentWin,
  onRematch,
}: UseOnlineRaceOptions) {
  const [status, setStatus] = useState<OnlineConnectionStatus>('idle')
  const [role, setRole] = useState<'host' | 'guest' | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [opponent, setOpponent] = useState<PlayerRaceState>(() =>
    createInitialOpponent('Waiting for rival...'),
  )

  const playerIdRef = useRef<string>(generateClientId())
  const lastRoundRef = useRef<number>(0)
  const reportedWinnerRoundRef = useRef<number>(0)
  const callbacksRef = useRef({ onRaceStart, onOpponentWin, onRematch })

  useEffect(() => {
    callbacksRef.current = { onRaceStart, onOpponentWin, onRematch }
  }, [onRaceStart, onOpponentWin, onRematch])

  const applySnapshot = useCallback((room: OnlineRoomSnapshot) => {
    const myId = playerIdRef.current
    const amHost = room.host.id === myId
    const rival = amHost ? room.guest : room.host

    if (rival) {
      setOpponent(rival)
    } else {
      setOpponent(createInitialOpponent('Waiting for rival...'))
    }

    if (room.status === 'waiting') {
      setStatus('waiting')
    } else if (room.status === 'connected') {
      setStatus('connected')
    } else if (room.status === 'racing' || room.status === 'finished') {
      setStatus('racing')
    }

    // Detect synchronized race start or rematch when server round advances
    if (room.round > lastRoundRef.current && (room.status === 'racing' || room.status === 'finished')) {
      const wasFirstRound = lastRoundRef.current === 0
      lastRoundRef.current = room.round
      if (wasFirstRound) {
        callbacksRef.current.onRaceStart()
      } else {
        callbacksRef.current.onRematch()
      }
    }

    // Detect opponent victory once per round
    if (
      room.status === 'finished' &&
      room.winnerName &&
      reportedWinnerRoundRef.current !== room.round
    ) {
      const mySlot = amHost ? room.host : room.guest
      if (!mySlot?.finishedAllLevels) {
        reportedWinnerRoundRef.current = room.round
        callbacksRef.current.onOpponentWin(room.winnerName)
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
    setStatus('connecting')
    setErrorMessage(null)

    const pollRoom = async () => {
      if (isCancelled) return
      try {
        const res = await fetch(`/api/room?code=${encodeURIComponent(cleanCode)}`, {
          cache: 'no-store',
        })
        if (!res.ok) return
        const data = (await res.json()) as { room?: OnlineRoomSnapshot }
        if (!isCancelled && data.room) {
          applySnapshot(data.room)
        }
      } catch {
        // Ignore transient network hiccups; next poll will recover.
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
        applySnapshot(data.room)

        pollTimer = window.setInterval(() => {
          void pollRoom()
        }, 900)
      } catch {
        if (!isCancelled) {
          setStatus('error')
          setErrorMessage(
            'Online server unreachable (on local Vite dev use `vercel dev` or open the live Vercel URL).',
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
  }, [applySnapshot, enabled, playerName, roomCode])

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
        // Next progress update or poll will sync.
      }
    },
    [applySnapshot, roomCode],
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
    status,
    role,
    errorMessage,
    opponent,
    startOnlineRace,
    sendProgress,
    sendRematch,
  }
}
