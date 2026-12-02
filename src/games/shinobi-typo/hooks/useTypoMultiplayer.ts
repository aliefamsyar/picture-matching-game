import { useCallback, useEffect, useRef, useState } from 'react'
import type { ShinobiAvatarId } from '../../../types/game'
import type { TypoRoomSnapshot, TypoSkillId } from '../types/multiplayer'
import type { TypoCategory, TypoDifficulty } from '../types/typo'

const CLIENT_ID_KEY = 'shinobi-typo-client-id-v1'
const ACTIVE_SESSION_KEY = 'shinobi-typo-active-room-v1'

interface SavedRoomSession {
  code: string
  playerName: string
}

function getOrCreateClientId(): string {
  try {
    const existing = window.sessionStorage.getItem(CLIENT_ID_KEY)
    if (existing && existing.length >= 8) return existing
  } catch {
    // Ignore sessionStorage restrictions.
  }

  const fresh =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `sb_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`
      : `sb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`

  try {
    window.sessionStorage.setItem(CLIENT_ID_KEY, fresh)
  } catch {
    // Ignore.
  }
  return fresh
}

function saveActiveSession(session: SavedRoomSession | null): void {
  try {
    if (!session) {
      window.sessionStorage.removeItem(ACTIVE_SESSION_KEY)
    } else {
      window.sessionStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session))
    }
  } catch {
    // Ignore.
  }
}

export function loadActiveSession(): SavedRoomSession | null {
  try {
    const raw = window.sessionStorage.getItem(ACTIVE_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SavedRoomSession>
    if (typeof parsed.code === 'string' && parsed.code.length >= 4) {
      return {
        code: parsed.code,
        playerName: typeof parsed.playerName === 'string' ? parsed.playerName : 'Shinobi',
      }
    }
  } catch {
    // Ignore.
  }
  return null
}

export function useTypoMultiplayer() {
  const playerIdRef = useRef<string>(getOrCreateClientId())
  const [room, setRoom] = useState<TypoRoomSnapshot | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reconnecting, setReconnecting] = useState(false)
  const [serverOffsetMs, setServerOffsetMs] = useState(0)

  const lastProgressSentAtRef = useRef(0)
  const pendingProgressTimerRef = useRef<number | null>(null)
  const latestRoomCodeRef = useRef<string | null>(null)

  useEffect(() => {
    latestRoomCodeRef.current = room?.code ?? null
  }, [room?.code])

  const applyRoom = useCallback((next: TypoRoomSnapshot) => {
    setServerOffsetMs(next.serverNow - Date.now())
    setRoom(next)
    setReconnecting(false)
  }, [])

  const postAction = useCallback(
    async (payload: Record<string, unknown>): Promise<{
      room?: TypoRoomSnapshot
      error?: string
      ok?: boolean
      skill?: TypoSkillId
      cloneBonusChars?: number
      affectedCount?: number
      blockedCount?: number
    }> => {
      const res = await fetch('/api/typo-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          playerId: playerIdRef.current,
        }),
      })
      const data = (await res.json()) as {
        room?: TypoRoomSnapshot
        error?: string
        ok?: boolean
        skill?: TypoSkillId
        cloneBonusChars?: number
        affectedCount?: number
        blockedCount?: number
      }
      if (!res.ok) {
        return { error: data.error ?? 'Room request failed.' }
      }
      if (data.room) {
        applyRoom(data.room)
      }
      return data
    },
    [applyRoom],
  )

  const createRoom = useCallback(
    async (params: {
      playerName: string
      avatar: ShinobiAvatarId
      difficulty: TypoDifficulty
      category: TypoCategory
    }): Promise<boolean> => {
      setBusy(true)
      setError(null)
      try {
        const res = await postAction({
          action: 'create',
          playerName: params.playerName,
          avatar: params.avatar,
          difficulty: params.difficulty,
          category: params.category,
        })
        if (res.error || !res.room) {
          setError(res.error ?? 'Could not create race room.')
          return false
        }
        saveActiveSession({ code: res.room.code, playerName: params.playerName })
        return true
      } catch {
        setError('Multiplayer server unreachable (use `vercel dev` locally or play on the live Vercel site).')
        return false
      } finally {
        setBusy(false)
      }
    },
    [postAction],
  )

  const joinRoom = useCallback(
    async (params: {
      code: string
      playerName: string
      avatar: ShinobiAvatarId
    }): Promise<boolean> => {
      const cleanCode = params.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
      if (cleanCode.length < 4) {
        setError('Enter a valid 4–8 character room code.')
        return false
      }

      setBusy(true)
      setError(null)
      try {
        const res = await postAction({
          action: 'join',
          code: cleanCode,
          playerName: params.playerName,
          avatar: params.avatar,
        })
        if (res.error || !res.room) {
          setError(res.error ?? 'Could not join race room.')
          return false
        }
        saveActiveSession({ code: res.room.code, playerName: params.playerName })
        return true
      } catch {
        setError('Multiplayer server unreachable (use `vercel dev` locally or play on the live Vercel site).')
        return false
      } finally {
        setBusy(false)
      }
    },
    [postAction],
  )

  const toggleReady = useCallback(async () => {
    if (!room) return
    setError(null)
    try {
      const me = room.players.find((p) => p.id === playerIdRef.current)
      const res = await postAction({
        action: 'ready',
        code: room.code,
        ready: !(me?.ready ?? false),
      })
      if (res.error) setError(res.error)
    } catch {
      setError('Connection hiccup — retrying...')
    }
  }, [postAction, room])

  const updateSettings = useCallback(
    async (difficulty: TypoDifficulty, category: TypoCategory) => {
      if (!room) return
      setError(null)
      try {
        const res = await postAction({
          action: 'settings',
          code: room.code,
          difficulty,
          category,
        })
        if (res.error) setError(res.error)
      } catch {
        setError('Could not update room settings.')
      }
    },
    [postAction, room],
  )

  const startRace = useCallback(
    async (action: 'start' | 'rematch' = 'start') => {
      if (!room) return
      setBusy(true)
      setError(null)
      try {
        const res = await postAction({
          action,
          code: room.code,
          difficulty: room.difficulty,
          category: room.category,
        })
        if (res.error) setError(res.error)
      } catch {
        setError('Could not start race. Check your connection.')
      } finally {
        setBusy(false)
      }
    },
    [postAction, room],
  )

  const returnToLobby = useCallback(async () => {
    if (!room) return
    setError(null)
    try {
      const res = await postAction({ action: 'lobby', code: room.code })
      if (res.error) setError(res.error)
    } catch {
      setError('Could not return to lobby.')
    }
  }, [postAction, room])

  const castSkill = useCallback(
    async (
      skill: TypoSkillId,
      targetId: string = 'all',
    ): Promise<{
      ok: boolean
      cloneBonusChars?: number
      affectedCount?: number
      blockedCount?: number
    }> => {
      const code = latestRoomCodeRef.current
      if (!code) return { ok: false }
      setError(null)
      try {
        const res = await postAction({
          action: 'skill',
          code,
          skill,
          targetId,
        })
        if (res.error) {
          setError(res.error)
          return { ok: false }
        }
        return {
          ok: true,
          cloneBonusChars: res.cloneBonusChars,
          affectedCount: res.affectedCount,
          blockedCount: res.blockedCount,
        }
      } catch {
        setError('Could not cast Shinobi Jutsu.')
        return { ok: false }
      }
    },
    [postAction],
  )

  const sendProgressImmediate = useCallback(
    async (code: string, typedText: string, totalKeystrokes: number, totalErrors: number) => {
      lastProgressSentAtRef.current = Date.now()
      try {
        await postAction({
          action: 'progress',
          code,
          typedText,
          totalKeystrokes,
          totalErrors,
        })
      } catch {
        // Next poll or progress send will resync.
      }
    },
    [postAction],
  )

  const sendProgress = useCallback(
    (typedText: string, totalKeystrokes: number, totalErrors: number, force: boolean = false) => {
      const code = latestRoomCodeRef.current
      if (!code) return

      if (pendingProgressTimerRef.current !== null) {
        window.clearTimeout(pendingProgressTimerRef.current)
        pendingProgressTimerRef.current = null
      }

      const elapsedSinceLast = Date.now() - lastProgressSentAtRef.current
      if (force || elapsedSinceLast >= 350) {
        void sendProgressImmediate(code, typedText, totalKeystrokes, totalErrors)
      } else {
        const waitMs = Math.max(80, 350 - elapsedSinceLast)
        pendingProgressTimerRef.current = window.setTimeout(() => {
          pendingProgressTimerRef.current = null
          const activeCode = latestRoomCodeRef.current
          if (activeCode) {
            void sendProgressImmediate(activeCode, typedText, totalKeystrokes, totalErrors)
          }
        }, waitMs)
      }
    },
    [sendProgressImmediate],
  )

  const leaveRoom = useCallback(async () => {
    const code = latestRoomCodeRef.current
    if (pendingProgressTimerRef.current !== null) {
      window.clearTimeout(pendingProgressTimerRef.current)
      pendingProgressTimerRef.current = null
    }
    saveActiveSession(null)
    setRoom(null)
    setError(null)
    setReconnecting(false)

    if (code) {
      try {
        await postAction({ action: 'leave', code })
      } catch {
        // Ignore network errors while leaving.
      }
    }
  }, [postAction])

  // Active polling loop (~500ms) while in a room + heartbeat refresh
  useEffect(() => {
    if (!room?.code) return

    let cancelled = false
    let consecutiveFails = 0
    const roomCode = room.code

    const poll = async () => {
      if (cancelled) return
      try {
        const res = await fetch(
          `/api/typo-room?code=${encodeURIComponent(roomCode)}&playerId=${encodeURIComponent(playerIdRef.current)}`,
          { cache: 'no-store' },
        )

        if (res.status === 404 || res.status === 403) {
          if (!cancelled) {
            saveActiveSession(null)
            setRoom(null)
            setError('Room closed or you were removed from the session.')
          }
          return
        }

        if (!res.ok) {
          consecutiveFails += 1
          if (consecutiveFails >= 3 && !cancelled) setReconnecting(true)
          return
        }

        const data = (await res.json()) as { room?: TypoRoomSnapshot }
        if (!cancelled && data.room) {
          consecutiveFails = 0
          applyRoom(data.room)
        }
      } catch {
        consecutiveFails += 1
        if (consecutiveFails >= 2 && !cancelled) {
          setReconnecting(true)
        }
      }
    }

    const interval = window.setInterval(() => {
      void poll()
    }, 500)

    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [applyRoom, room?.code])

  useEffect(() => {
    return () => {
      if (pendingProgressTimerRef.current !== null) {
        window.clearTimeout(pendingProgressTimerRef.current)
      }
    }
  }, [])

  const myPlayerId = playerIdRef.current
  const selfPlayer = room?.players.find((p) => p.id === myPlayerId) ?? null
  const isHost = Boolean(room && room.hostId === myPlayerId)

  return {
    myPlayerId,
    room,
    selfPlayer,
    isHost,
    busy,
    error,
    reconnecting,
    serverOffsetMs,
    clearError: () => setError(null),
    createRoom,
    joinRoom,
    toggleReady,
    updateSettings,
    startRace,
    returnToLobby,
    castSkill,
    sendProgress,
    leaveRoom,
  }
}
