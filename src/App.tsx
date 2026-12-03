import { MotionConfig } from 'framer-motion'
import { lazy, Suspense, useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useSearchParams,
} from 'react-router-dom'
import { JiraiyaBanner, KonohaLiveWallpaper } from './components'
import { KonohaVideoBackground } from './components/platform/KonohaVideoBackground'
import { PlatformProvider, usePlatform } from './context/PlatformContext'
import { HomePage } from './pages/Home'

const ShinobiMatchPage = lazy(() =>
  import('./pages/ShinobiMatchPage').then((mod) => ({ default: mod.ShinobiMatchPage })),
)

const ShinobiTypoPage = lazy(() =>
  import('./pages/ShinobiTypoPage').then((mod) => ({ default: mod.ShinobiTypoPage })),
)

const ShinobiSagaPage = lazy(() =>
  import('./pages/ShinobiSagaPage').then((mod) => ({ default: mod.ShinobiSagaPage })),
)

function RouteLoader({ label }: { label: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="border-2 border-slate-950 dark:border-amber-400/50 bg-white/90 dark:bg-[#140d1c]/90 px-6 py-4 font-naruto text-2xl text-orange-600 dark:text-amber-300 shadow-[4px_4px_0px_#0f172a]">
        {label}
      </div>
    </div>
  )
}

/**
 * Preserves legacy ShinobiMatch invite links like `/?room=ABC123` by forwarding
 * them straight to `/shinobimatch?room=ABC123`.
 */
function HomeOrLegacyInvite() {
  const [searchParams] = useSearchParams()
  const room = searchParams.get('room')
  if (room && room.trim().length >= 4) {
    return <Navigate to={`/shinobimatch?room=${encodeURIComponent(room.trim())}`} replace />
  }
  return <HomePage />
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

function PlatformShell() {
  const { jiraiyaState } = usePlatform()
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <main
      className={`relative min-h-screen transition-colors duration-300 overflow-x-clip ${
        isHome ? 'bg-[#1c1420]' : 'anime-bg'
      }`}
    >
      <ScrollToTop />
      {isHome ? <KonohaVideoBackground /> : <KonohaLiveWallpaper />}
      <JiraiyaBanner visible={jiraiyaState.visible} subtitle={jiraiyaState.subtitle} />

      <div className="relative z-10">
        <Routes>
          <Route path="/" element={<HomeOrLegacyInvite />} />
          <Route
            path="/shinobimatch"
            element={
              <Suspense fallback={<RouteLoader label="Entering ShinobiMatch..." />}>
                <ShinobiMatchPage />
              </Suspense>
            }
          />
          <Route
            path="/shinobi-typo"
            element={
              <Suspense fallback={<RouteLoader label="Entering Shinobi Typo..." />}>
                <ShinobiTypoPage />
              </Suspense>
            }
          />
          <Route
            path="/shinobi-saga"
            element={
              <Suspense fallback={<RouteLoader label="Entering Shinobi Saga..." />}>
                <ShinobiSagaPage />
              </Suspense>
            }
          />
          <Route path="/shinobi-reflex" element={<Navigate to="/shinobi-saga" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </main>
  )
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <PlatformProvider>
          <PlatformShell />
        </PlatformProvider>
      </BrowserRouter>
    </MotionConfig>
  )
}

export default App
