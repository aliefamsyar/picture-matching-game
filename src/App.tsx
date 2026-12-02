import { MotionConfig } from 'framer-motion'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { JiraiyaBanner, KonohaLiveWallpaper, MainMenu } from './components'
import type {
  Difficulty,
  GameMode,
  MultiplayerSetup,
  PlayerRecords,
  ScreenView,
  ShinobiAvatarId,
} from './types/game'
import { startThemeSong, stopThemeSong } from './utils/bgm'
import { generateRoomCode } from './utils/room'
import { playJiraiyaYoowSound } from './utils/sound'
import {
  loadPlayerRecords,
  loadUserPreferences,
  resetPlayerRecords,
  saveUserPreferences,
} from './utils/storage'

const SoloBoardView = lazy(() =>
  import('./components/SoloBoardView').then((mod) => ({ default: mod.SoloBoardView })),
)

const MultiplayerLobby = lazy(() =>
  import('./components/MultiplayerLobby').then((mod) => ({
    default: mod.MultiplayerLobby,
  })),
)

const MultiplayerRaceView = lazy(() =>
  import('./components/MultiplayerRaceView').then((mod) => ({
    default: mod.MultiplayerRaceView,
  })),
)

function readInviteRoomCode(): string | null {
  if (typeof window === 'undefined') return null
  const raw = new URLSearchParams(window.location.search).get('room')
  if (!raw) return null
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  return clean.length >= 4 ? clean : null
}

function ScreenLoader({ label }: { label: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="anime-panel px-6 py-4 font-naruto text-2xl text-orange-600 dark:text-orange-400">
        {label}
      </div>
    </div>
  )
}

export function App() {
  const initialInviteCode = readInviteRoomCode()

  const [view, setView] = useState<ScreenView>(
    initialInviteCode ? 'multiplayer-lobby' : 'menu',
  )
  const [selectedMode, setSelectedMode] = useState<GameMode>(
    initialInviteCode ? 'multiplayer' : 'solo',
  )
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('easy')
  const [records, setRecords] = useState<PlayerRecords>(() => loadPlayerRecords())
  const [prefs, setPrefs] = useState(() => loadUserPreferences())

  const [jiraiyaState, setJiraiyaState] = useState<{
    visible: boolean
    subtitle: string
  }>({ visible: false, subtitle: 'TOAD SAGE OF MOUNT MYOBOKU!' })
  const jiraiyaTimerRef = useRef<number | null>(null)

  const [multiplayerSetup, setMultiplayerSetup] = useState<MultiplayerSetup>(() => ({
    subMode: 'online',
    playerOneName: initialInviteCode ? 'Sasuke' : 'Naruto',
    playerTwoName: 'Sasuke',
    playerOneAvatar: initialInviteCode ? 'sasuke' : prefs.avatar,
    playerTwoAvatar: 'sasuke',
    roomCode: initialInviteCode ?? generateRoomCode(),
    isHost: !initialInviteCode,
    aiSpeed: 'pro',
  }))

  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.isDark)
    saveUserPreferences(prefs)
  }, [prefs])

  const shouldPlayBgm = prefs.isBgmEnabled && !prefs.isMuted

  useEffect(() => {
    if (!shouldPlayBgm) {
      stopThemeSong()
      return
    }

    const unlockAndPlay = () => {
      startThemeSong()
    }

    startThemeSong()
    window.addEventListener('pointerdown', unlockAndPlay, { once: true })
    window.addEventListener('keydown', unlockAndPlay, { once: true })

    return () => {
      window.removeEventListener('pointerdown', unlockAndPlay)
      window.removeEventListener('keydown', unlockAndPlay)
    }
  }, [shouldPlayBgm])

  useEffect(() => {
    return () => {
      stopThemeSong()
      if (jiraiyaTimerRef.current !== null) {
        window.clearTimeout(jiraiyaTimerRef.current)
      }
    }
  }, [])

  const triggerJiraiyaYoow = useCallback(
    (subtitle: string = 'TOAD SAGE OF MOUNT MYOBOKU!', silent: boolean = false) => {
      if (!silent) {
        playJiraiyaYoowSound(prefs.isMuted)
      }
      if (jiraiyaTimerRef.current !== null) {
        window.clearTimeout(jiraiyaTimerRef.current)
      }
      setJiraiyaState({ visible: true, subtitle })
      jiraiyaTimerRef.current = window.setTimeout(() => {
        setJiraiyaState((prev) => ({ ...prev, visible: false }))
        jiraiyaTimerRef.current = null
      }, 1750)
    },
    [prefs.isMuted],
  )

  const handleBackToMenu = () => {
    if (typeof window !== 'undefined' && window.location.search.includes('room=')) {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`
      window.history.replaceState({}, '', cleanUrl)
    }
    setView('menu')
  }

  const handleSelectAvatar = (avatar: ShinobiAvatarId) => {
    setPrefs((prev) => ({ ...prev, avatar }))
    setMultiplayerSetup((prev) => ({ ...prev, playerOneAvatar: avatar }))
  }

  const handleResetRecords = () => {
    setRecords(resetPlayerRecords())
  }

  const handleSwitchToAi = () => {
    setMultiplayerSetup((prev) => ({ ...prev, subMode: 'ai-rival' }))
  }

  const handleToggleTheme = () => {
    setPrefs((prev) => ({ ...prev, isDark: !prev.isDark }))
  }

  const handleToggleMute = () => {
    setPrefs((prev) => ({ ...prev, isMuted: !prev.isMuted }))
  }

  const handleToggleBgm = () => {
    setPrefs((prev) => {
      const nextBgm = !prev.isBgmEnabled
      if (nextBgm) {
        startThemeSong()
        return { ...prev, isBgmEnabled: true, isMuted: false }
      }
      stopThemeSong()
      return { ...prev, isBgmEnabled: false }
    })
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative min-h-screen anime-bg transition-colors duration-300 overflow-x-clip">
        <KonohaLiveWallpaper />
        <JiraiyaBanner visible={jiraiyaState.visible} subtitle={jiraiyaState.subtitle} />

        <div className="relative z-10">
          {view === 'menu' && (
            <MainMenu
              selectedMode={selectedMode}
              selectedDifficulty={selectedDifficulty}
              selectedSubMode={multiplayerSetup.subMode}
              selectedAvatar={prefs.avatar}
              records={records}
              isDark={prefs.isDark}
              isBgmOn={shouldPlayBgm}
              onSelectMode={setSelectedMode}
              onSelectDifficulty={setSelectedDifficulty}
              onSelectSubMode={(subMode) =>
                setMultiplayerSetup((prev) => ({ ...prev, subMode }))
              }
              onSelectAvatar={handleSelectAvatar}
              onToggleTheme={handleToggleTheme}
              onToggleBgm={handleToggleBgm}
              onJiraiyaYoow={() => triggerJiraiyaYoow('TOAD SAGE OF MOUNT MYOBOKU!')}
              onStartSolo={() => setView('solo')}
              onStartDaily={() => setView('daily')}
              onOpenMultiplayerLobby={() => setView('multiplayer-lobby')}
              onResetRecords={handleResetRecords}
            />
          )}

          {(view === 'solo' || view === 'daily') && (
            <Suspense fallback={<ScreenLoader label="Loading Mission Board..." />}>
              <SoloBoardView
                difficulty={selectedDifficulty}
                isDaily={view === 'daily'}
                avatar={prefs.avatar}
                bestRecord={records.solo[selectedDifficulty]}
                isDark={prefs.isDark}
                isMuted={prefs.isMuted}
                isBgmOn={shouldPlayBgm}
                onSelectDifficulty={setSelectedDifficulty}
                onRecordsUpdate={setRecords}
                onBackToMenu={handleBackToMenu}
                onToggleTheme={handleToggleTheme}
                onToggleMute={handleToggleMute}
                onToggleBgm={handleToggleBgm}
                onJiraiyaYoow={triggerJiraiyaYoow}
              />
            </Suspense>
          )}

          {view === 'multiplayer-lobby' && (
            <Suspense fallback={<ScreenLoader label="Opening Chunin Lobby..." />}>
              <MultiplayerLobby
                setup={multiplayerSetup}
                onChangeSetup={setMultiplayerSetup}
                onBack={handleBackToMenu}
                onStartRace={() => setView('multiplayer-race')}
              />
            </Suspense>
          )}

          {view === 'multiplayer-race' && (
            <Suspense fallback={<ScreenLoader label="Loading Chunin Arena..." />}>
              <MultiplayerRaceView
                setup={multiplayerSetup}
                isDark={prefs.isDark}
                isMuted={prefs.isMuted}
                isBgmOn={shouldPlayBgm}
                onRecordsUpdate={setRecords}
                onSwitchToAi={handleSwitchToAi}
                onBackToMenu={handleBackToMenu}
                onToggleTheme={handleToggleTheme}
                onToggleMute={handleToggleMute}
                onToggleBgm={handleToggleBgm}
                onJiraiyaYoow={triggerJiraiyaYoow}
              />
            </Suspense>
          )}
        </div>
      </main>
    </MotionConfig>
  )
}

export default App
