import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { Award } from 'lucide-react'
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
import { CloudRouteTransition } from './components/platform/CloudRouteTransition'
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
  const { jiraiyaState, rankUpBanner } = usePlatform()
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <main
      className={`relative min-h-screen transition-colors duration-300 overflow-x-clip ${
        isHome ? 'bg-[#1c1420]' : 'anime-bg'
      }`}
    >
      <ScrollToTop />
      <CloudRouteTransition />
      {isHome ? <KonohaVideoBackground /> : <KonohaLiveWallpaper />}
      <JiraiyaBanner visible={jiraiyaState.visible} subtitle={jiraiyaState.subtitle} />

      <AnimatePresence>
        {rankUpBanner && (
          <motion.div
            key={rankUpBanner.title}
            initial={{ opacity: 0, y: -36, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.94 }}
            className="pointer-events-none fixed top-5 left-1/2 -translate-x-1/2 z-[70] rounded-full border-2 border-amber-300 bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 px-6 py-2.5 shadow-[0_14px_34px_rgba(251,191,36,0.55)] flex items-center gap-3"
          >
            <span className="h-8 w-8 rounded-full bg-slate-950 text-amber-300 font-black text-xs flex items-center justify-center">
              {rankUpBanner.jp}
            </span>
            <div className="text-left">
              <span className="flex items-center gap-1 font-mono text-[9px] font-black uppercase tracking-[0.2em] text-slate-950">
                <Award className="h-3 w-3" /> RANK PROMOTION
              </span>
              <p className="font-naruto text-2xl text-white leading-none drop-shadow">
                {rankUpBanner.title} SHINOBI!!
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
