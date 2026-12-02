import type PeerType from 'peerjs'
import type { DataConnection } from 'peerjs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getRaceLevelConfig } from '../data/gameConfig'
import type {
  MultiplayerLevel,
  OnlineConnectionStatus,
  OnlineRaceMessage,
  PlayerRaceState,
} from '../types/game'

interface UseOnlineRaceOptions {
  enabled: boolean
  isHost: boolean
  roomCode: string
  playerName: string
  onRaceStart: () => void
  onOpponentWin: (winnerName: string) => void
  onRematch: () => void
}

function buildPeerRoomId(roomCode: string): string {
  const clean = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  return `memorymatch-anime-v1-${clean}`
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
  isHost,
  roomCode,
  playerName,
  onRaceStart,
  onOpponentWin,
  onRematch,
}: UseOnlineRaceOptions) {
  const [status, setStatus] = useState<OnlineConnectionStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [opponent, setOpponent] = useState<PlayerRaceState>(() =>
    createInitialOpponent('Waiting for rival...'),
  )

  const connRef = useRef<DataConnection | null>(null)
  const callbacksRef = useRef({ onRaceStart, onOpponentWin, onRematch })

  useEffect(() => {
    callbacksRef.current = { onRaceStart, onOpponentWin, onRematch }
  }, [onRaceStart, onOpponentWin, onRematch])

  const sendMessage = useCallback((message: OnlineRaceMessage) => {
    if (connRef.current && connRef.current.open) {
      connRef.current.send(message)
    }
  }, [])

  const resetOpponentProgress = useCallback(() => {
    setOpponent((prev) => ({
      ...createInitialOpponent(prev.name),
    }))
  }, [])

  useEffect(() => {
    if (!enabled) return

    let isCancelled = false
    let activePeer: PeerType | null = null

    const targetRoomId = buildPeerRoomId(roomCode)
    setStatus('connecting')
    setErrorMessage(null)

    const initPeer = async () => {
      try {
        const { default: Peer } = await import('peerjs')
        if (isCancelled) return

        const peer = isHost ? new Peer(targetRoomId) : new Peer()
        activePeer = peer

        const attachConnection = (conn: DataConnection) => {
          connRef.current = conn

          conn.on('open', () => {
            if (isCancelled) return
            setStatus('connected')
            setErrorMessage(null)
            conn.send({ type: 'HELLO', playerName } satisfies OnlineRaceMessage)
          })

          conn.on('data', (raw) => {
            if (isCancelled) return
            const msg = raw as OnlineRaceMessage
            if (!msg || typeof msg !== 'object' || !('type' in msg)) return

            switch (msg.type) {
              case 'HELLO':
                setOpponent((prev) => ({
                  ...prev,
                  name: msg.playerName || 'Online Rival',
                }))
                break
              case 'START_RACE':
                setStatus('racing')
                resetOpponentProgress()
                callbacksRef.current.onRaceStart()
                break
              case 'PROGRESS':
                setOpponent((prev) => ({
                  ...prev,
                  currentLevel: msg.currentLevel,
                  matchedPairs: msg.matchedPairs,
                  totalPairs: msg.totalPairs,
                  score: msg.score,
                  moves: msg.moves,
                  finishedAllLevels: msg.finishedAllLevels,
                }))
                break
              case 'WINNER':
                setOpponent((prev) => ({ ...prev, finishedAllLevels: true }))
                callbacksRef.current.onOpponentWin(msg.winnerName)
                break
              case 'REMATCH':
                setStatus('racing')
                resetOpponentProgress()
                callbacksRef.current.onRematch()
                break
            }
          })

          conn.on('close', () => {
            if (isCancelled) return
            setStatus('disconnected')
            setErrorMessage('Opponent disconnected from the room.')
          })

          conn.on('error', () => {
            if (isCancelled) return
            setStatus('error')
            setErrorMessage('Connection error with opponent.')
          })
        }

        peer.on('open', () => {
          if (isCancelled) return
          if (isHost) {
            setStatus('waiting')
          } else {
            const conn = peer.connect(targetRoomId, { reliable: true })
            attachConnection(conn)
          }
        })

        peer.on('connection', (incomingConn) => {
          if (isCancelled) return
          attachConnection(incomingConn)
        })

        peer.on('error', (err) => {
          if (isCancelled) return
          setStatus('error')
          if (err.type === 'peer-unavailable') {
            setErrorMessage(
              'Room not found. Ask Host to open the arena first and verify the code.',
            )
          } else if (err.type === 'unavailable-id') {
            setErrorMessage('Room code is already in use. Go back and create a fresh code.')
          } else {
            setErrorMessage(
              `Network error (${err.type}). Try again or use Local Split-Screen / AI Rival.`,
            )
          }
        })
      } catch {
        if (!isCancelled) {
          setStatus('error')
          setErrorMessage('Could not load WebRTC networking module.')
        }
      }
    }

    void initPeer()

    return () => {
      isCancelled = true
      connRef.current?.close()
      connRef.current = null
      activePeer?.destroy()
    }
  }, [enabled, isHost, playerName, resetOpponentProgress, roomCode])

  const startOnlineRace = useCallback(() => {
    setStatus('racing')
    resetOpponentProgress()
    sendMessage({ type: 'START_RACE' })
    callbacksRef.current.onRaceStart()
  }, [resetOpponentProgress, sendMessage])

  const sendProgress = useCallback(
    (payload: {
      currentLevel: MultiplayerLevel
      matchedPairs: number
      totalPairs: number
      score: number
      moves: number
      finishedAllLevels: boolean
    }) => {
      sendMessage({ type: 'PROGRESS', ...payload })
    },
    [sendMessage],
  )

  const sendWinner = useCallback(
    (winnerName: string) => {
      sendMessage({ type: 'WINNER', winnerName })
    },
    [sendMessage],
  )

  const sendRematch = useCallback(() => {
    setStatus('racing')
    resetOpponentProgress()
    sendMessage({ type: 'REMATCH' })
    callbacksRef.current.onRematch()
  }, [resetOpponentProgress, sendMessage])

  return {
    status,
    errorMessage,
    opponent,
    startOnlineRace,
    sendProgress,
    sendWinner,
    sendRematch,
  }
}
