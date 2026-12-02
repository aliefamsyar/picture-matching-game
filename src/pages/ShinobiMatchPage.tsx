import { ArrowLeft } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MainMenu } from '../components'
import { usePlatform } from '../context/PlatformContext'
import type {
  Difficulty,
  GameMode,
  MultiplayerSetup,
  ScreenView,
  ShinobiAvatarId,
} from '../types/game'
import type { MatchLeaderboardCategory } from '../utils/matchLeaderboard'
import { generateRoomCode } from '../utils/room'

const SoloBoardView = lazy(() =>
  import('../components/SoloBoardView').then((mod) => ({ default: mod.SoloBoardView })),
)

const MultiplayerLobby = lazy(() =>
  import('../components/MultiplayerLobby').then((mod) => ({
    default: mod.MultiplayerLobby,
  })),
)

const MultiplayerRaceView = lazy(() =>
  import('../components/MultiplayerRaceView').then((mod) => ({
    default: mod.MultiplayerRaceView,
  })),
)

function sanitizeInviteCode(raw: string | null): string | null {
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

export function ShinobiMatchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialInviteCode = sanitizeInviteCode(searchParams.get('room'))

  const {
    isDark,
    isMuted,
    isBgmOn,
    avatar,
    records,
    setRecords,
    resetRecords,
    selectAvatar,
    toggleTheme,
    toggleMute,
    toggleBgm,
    triggerJiraiyaYoow,
  } = usePlatform()

  const [view, setView] = useState<ScreenView>(
    initialInviteCode ? 'multiplayer-lobby' : 'menu',
  )
  const [selectedMode, setSelectedMode] = useState<GameMode>(
    initialInviteCode ? 'multiplayer' : 'solo',
  )
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('easy')
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [leaderboardCategory, setLeaderboardCategory] =
    useState<MatchLeaderboardCategory>('easy')
  const [leaderboardJumpNonce, setLeaderboardJumpNonce] = useState(0)

  const [multiplayerSetup, setMultiplayerSetup] = useState<MultiplayerSetup>(() => ({
    subMode: 'online',
    playerOneName: initialInviteCode ? 'Sasuke' : 'Naruto',
    playerTwoName: 'Sasuke',
    playerOneAvatar: initialInviteCode ? 'sasuke' : avatar,
    playerTwoAvatar: 'sasuke',
    roomCode: initialInviteCode ?? generateRoomCode(),
    isHost: !initialInviteCode,
    aiSpeed: 'pro',
  }))

  // Keep playerOneAvatar synced if changed from platform bar
  useEffect(() => {
    if (!initialInviteCode) {
      setMultiplayerSetup((prev) =>
        prev.playerOneAvatar === avatar ? prev : { ...prev, playerOneAvatar: avatar },
      )
    }
  }, [avatar, initialInviteCode])

  // Handle incoming `?room=CODE` query changes even if ShinobiMatch is already mounted
  useEffect(() => {
    const incoming = sanitizeInviteCode(searchParams.get('room'))
    if (!incoming) return
    setSelectedMode('multiplayer')
    setMultiplayerSetup((prev) =>
      prev.roomCode === incoming && prev.subMode === 'online'
        ? prev
        : {
            ...prev,
            subMode: 'online',
            roomCode: incoming,
            isHost: false,
          },
    )
    setView('multiplayer-lobby')
  }, [searchParams])

  // Start Solo/Daily/Lobby/Race views cleanly at top of screen
  useEffect(() => {
    if (view !== 'menu') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }, [view])

  const handleBackToMenu = () => {
    if (searchParams.has('room')) {
      setSearchParams({}, { replace: true })
    }
    setView('menu')
  }

  const handleSelectAvatar = (nextAvatar: ShinobiAvatarId) => {
    selectAvatar(nextAvatar)
    setMultiplayerSetup((prev) => ({ ...prev, playerOneAvatar: nextAvatar }))
  }

  const handleSwitchToAi = () => {
    setMultiplayerSetup((prev) => ({ ...prev, subMode: 'ai-rival' }))
  }

  const handleOpenLeaderboard = (category: MatchLeaderboardCategory) => {
    if (searchParams.has('room')) {
      setSearchParams({}, { replace: true })
    }
    setLeaderboardCategory(category)
    setShowLeaderboard(true)
    setLeaderboardJumpNonce((n) => n + 1)
    setView('menu')
  }

  const handleLaunchLeaderboardCategory = (category: MatchLeaderboardCategory) => {
    setShowLeaderboard(false)
    if (category === 'daily') {
      setView('daily')
      return
    }
    if (category === 'race') {
      setSelectedMode('multiplayer')
      setView('multiplayer-lobby')
      return
    }
    setSelectedMode('solo')
    setSelectedDifficulty(category)
    setView('solo')
  }

  return (
    <>
      {/* Non-intrusive Floating Return Pill — keeps ShinobiMatch 100% pixel-identical */}
      <Link
        to="/"
        aria-label="Back to SHINOBI BRAIN Home"
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-1.5 border-2 border-slate-950 dark:border-amber-400/60 bg-amber-50/95 dark:bg-[#140d1c]/95 backdrop-blur-md px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-950 dark:text-amber-300 shadow-[3px_3px_0px_#0f172a] hover:bg-orange-500 hover:text-white dark:hover:bg-red-600 dark:hover:text-white transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>SHINOBI BRAIN</span>
      </Link>

      {view === 'menu' && (
        <MainMenu
          selectedMode={selectedMode}
          selectedDifficulty={selectedDifficulty}
          selectedSubMode={multiplayerSetup.subMode}
          selectedAvatar={avatar}
          records={records}
          isDark={isDark}
          isBgmOn={isBgmOn}
          showLeaderboard={showLeaderboard}
          leaderboardCategory={leaderboardCategory}
          leaderboardJumpNonce={leaderboardJumpNonce}
          onSelectMode={setSelectedMode}
          onSelectDifficulty={setSelectedDifficulty}
          onSelectSubMode={(subMode) =>
            setMultiplayerSetup((prev) => ({ ...prev, subMode }))
          }
          onSelectAvatar={handleSelectAvatar}
          onToggleTheme={toggleTheme}
          onToggleBgm={toggleBgm}
          onJiraiyaYoow={() => triggerJiraiyaYoow('TOAD SAGE OF MOUNT MYOBOKU!')}
          onStartSolo={() => setView('solo')}
          onStartDaily={() => setView('daily')}
          onOpenMultiplayerLobby={() => setView('multiplayer-lobby')}
          onToggleLeaderboardTab={setShowLeaderboard}
          onLaunchLeaderboardCategory={handleLaunchLeaderboardCategory}
          onResetRecords={resetRecords}
        />
      )}

      {(view === 'solo' || view === 'daily') && (
        <Suspense fallback={<ScreenLoader label="Loading Mission Board..." />}>
          <SoloBoardView
            difficulty={selectedDifficulty}
            isDaily={view === 'daily'}
            avatar={avatar}
            bestRecord={records.solo[selectedDifficulty]}
            isDark={isDark}
            isMuted={isMuted}
            isBgmOn={isBgmOn}
            onSelectDifficulty={setSelectedDifficulty}
            onRecordsUpdate={setRecords}
            onBackToMenu={handleBackToMenu}
            onOpenLeaderboard={handleOpenLeaderboard}
            onToggleTheme={toggleTheme}
            onToggleMute={toggleMute}
            onToggleBgm={toggleBgm}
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
            isDark={isDark}
            isMuted={isMuted}
            isBgmOn={isBgmOn}
            onRecordsUpdate={setRecords}
            onSwitchToAi={handleSwitchToAi}
            onBackToMenu={handleBackToMenu}
            onOpenLeaderboard={handleOpenLeaderboard}
            onToggleTheme={toggleTheme}
            onToggleMute={toggleMute}
            onToggleBgm={toggleBgm}
            onJiraiyaYoow={triggerJiraiyaYoow}
          />
        </Suspense>
      )}
    </>
  )
}
