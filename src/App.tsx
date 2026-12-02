import { useCallback, useEffect, useRef, useState } from 'react'
import {
  generateRoomCode,
  JiraiyaBanner,
  KonohaLiveWallpaper,
  MainMenu,
  MultiplayerLobby,
  MultiplayerRaceView,
  SoloBoardView,
} from './components'
import type {
  Difficulty,
  GameMode,
  MultiplayerSetup,
  PlayerRecords,
  ScreenView,
} from './types/game'
import { startThemeSong, stopThemeSong } from './utils/bgm'
import { playJiraiyaYoowSound } from './utils/sound'
import {
  loadPlayerRecords,
  loadUserPreferences,
  saveUserPreferences,
} from './utils/storage'

function readInviteRoomCode(): string | null {
  if (typeof window === 'undefined') return null
  const raw = new URLSearchParams(window.location.search).get('room')
  if (!raw) return null
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  return clean.length >= 4 ? clean : null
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
    roomCode: initialInviteCode ?? generateRoomCode(),
    isHost: !initialInviteCode,
    aiSpeed: 'pro',
  }))

  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.isDark)
    saveUserPreferences(prefs)
  }, [prefs])

  // Konoha Theme Song lifecycle (auto-unlocks on first tap/key if BGM enabled & unmuted)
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
    <main className="relative min-h-screen anime-bg transition-colors duration-300 overflow-x-hidden">
      <KonohaLiveWallpaper />
      <JiraiyaBanner visible={jiraiyaState.visible} subtitle={jiraiyaState.subtitle} />

      <div className="relative z-10">
        {view === 'menu' && (
          <MainMenu
            selectedMode={selectedMode}
            selectedDifficulty={selectedDifficulty}
            selectedSubMode={multiplayerSetup.subMode}
            records={records}
            isDark={prefs.isDark}
            isBgmOn={shouldPlayBgm}
            onSelectMode={setSelectedMode}
            onSelectDifficulty={setSelectedDifficulty}
            onSelectSubMode={(subMode) =>
              setMultiplayerSetup((prev) => ({ ...prev, subMode }))
            }
            onToggleTheme={handleToggleTheme}
            onToggleBgm={handleToggleBgm}
            onJiraiyaYoow={() => triggerJiraiyaYoow('TOAD SAGE OF MOUNT MYOBOKU!')}
            onStartSolo={() => setView('solo')}
            onOpenMultiplayerLobby={() => setView('multiplayer-lobby')}
          />
        )}

        {view === 'solo' && (
          <SoloBoardView
            difficulty={selectedDifficulty}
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
        )}

        {view === 'multiplayer-lobby' && (
          <MultiplayerLobby
            setup={multiplayerSetup}
            onChangeSetup={setMultiplayerSetup}
            onBack={handleBackToMenu}
            onStartRace={() => setView('multiplayer-race')}
          />
        )}

        {view === 'multiplayer-race' && (
          <MultiplayerRaceView
            setup={multiplayerSetup}
            isDark={prefs.isDark}
            isMuted={prefs.isMuted}
            isBgmOn={shouldPlayBgm}
            onRecordsUpdate={setRecords}
            onBackToMenu={handleBackToMenu}
            onToggleTheme={handleToggleTheme}
            onToggleMute={handleToggleMute}
            onToggleBgm={handleToggleBgm}
            onJiraiyaYoow={triggerJiraiyaYoow}
          />
        )}
      </div>
    </main>
  )
}

export default App
