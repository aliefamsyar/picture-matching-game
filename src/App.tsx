import { useEffect, useState } from 'react'
import {
  generateRoomCode,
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
import {
  loadPlayerRecords,
  loadUserPreferences,
  saveUserPreferences,
} from './utils/storage'

export function App() {
  const [view, setView] = useState<ScreenView>('menu')
  const [selectedMode, setSelectedMode] = useState<GameMode>('solo')
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('easy')
  const [records, setRecords] = useState<PlayerRecords>(() => loadPlayerRecords())

  const [prefs, setPrefs] = useState(() => loadUserPreferences())

  const [multiplayerSetup, setMultiplayerSetup] = useState<MultiplayerSetup>(() => ({
    subMode: 'online',
    playerOneName: 'Player 1',
    playerTwoName: 'Player 2',
    roomCode: generateRoomCode(),
    isHost: true,
    aiSpeed: 'pro',
  }))

  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.isDark)
    saveUserPreferences(prefs)
  }, [prefs])

  const handleToggleTheme = () => {
    setPrefs((prev) => ({ ...prev, isDark: !prev.isDark }))
  }

  const handleToggleMute = () => {
    setPrefs((prev) => ({ ...prev, isMuted: !prev.isMuted }))
  }

  return (
    <main className="min-h-screen anime-bg transition-colors duration-300">
      {view === 'menu' && (
        <MainMenu
          selectedMode={selectedMode}
          selectedDifficulty={selectedDifficulty}
          selectedSubMode={multiplayerSetup.subMode}
          records={records}
          isDark={prefs.isDark}
          onSelectMode={setSelectedMode}
          onSelectDifficulty={setSelectedDifficulty}
          onSelectSubMode={(subMode) =>
            setMultiplayerSetup((prev) => ({ ...prev, subMode }))
          }
          onToggleTheme={handleToggleTheme}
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
          onSelectDifficulty={setSelectedDifficulty}
          onRecordsUpdate={setRecords}
          onBackToMenu={() => setView('menu')}
          onToggleTheme={handleToggleTheme}
          onToggleMute={handleToggleMute}
        />
      )}

      {view === 'multiplayer-lobby' && (
        <MultiplayerLobby
          setup={multiplayerSetup}
          onChangeSetup={setMultiplayerSetup}
          onBack={() => setView('menu')}
          onStartRace={() => setView('multiplayer-race')}
        />
      )}

      {view === 'multiplayer-race' && (
        <MultiplayerRaceView
          setup={multiplayerSetup}
          isDark={prefs.isDark}
          isMuted={prefs.isMuted}
          onRecordsUpdate={setRecords}
          onBackToMenu={() => setView('menu')}
          onToggleTheme={handleToggleTheme}
          onToggleMute={handleToggleMute}
        />
      )}
    </main>
  )
}

export default App
