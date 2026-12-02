import { ArrowLeft, Keyboard, Layers, Moon, Music, Sun, VolumeX } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { usePlatform } from '../../context/PlatformContext'
import { ShinobiAvatar } from '../ShinobiAvatar'

export function Navbar() {
  const { isDark, isBgmOn, avatar, toggleTheme, toggleBgm } = usePlatform()
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <header className="sticky top-0 z-40 w-full border-b-2 border-slate-900/15 dark:border-red-500/25 bg-amber-50/90 dark:bg-[#0e0914]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: SHINOBI BRAIN Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="group inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border-2 border-slate-950 dark:border-amber-400/70 bg-gradient-to-br from-red-600 to-orange-500 text-white font-black text-xs tracking-tighter shadow-[2px_2px_0px_#0f172a] group-hover:translate-x-[-1px] group-hover:translate-y-[-1px] transition-transform">
              忍脳
            </span>
            <div className="leading-none">
              <span className="font-naruto text-2xl sm:text-3xl tracking-wider text-slate-950 dark:text-white block">
                SHINOBI <span className="text-red-600 dark:text-amber-400">BRAIN</span>
              </span>
              <span className="hidden sm:block font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                SHINOBI MINI-GAME DOJO
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Primary Platform Links */}
        <nav aria-label="Platform navigation" className="hidden md:flex items-center gap-1">
          <NavItem to="/" end label="Home" />
          <NavItem
            to="/shinobimatch"
            label="ShinobiMatch"
            icon={<Layers className="h-3.5 w-3.5" />}
          />
          <NavItem
            to="/shinobi-typo"
            label="Shinobi Typo"
            icon={<Keyboard className="h-3.5 w-3.5" />}
          />
        </nav>

        {/* Right: Back-to-Home (on sub-pages) + Audio + Theme + Fighter Badge */}
        <div className="flex items-center gap-2">
          {!isHome && (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 border-2 border-slate-900 dark:border-amber-400/50 bg-amber-200 dark:bg-white/5 hover:bg-orange-500 hover:text-white dark:hover:bg-red-600 dark:hover:border-red-500 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-amber-300 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Home</span>
            </Link>
          )}

          <button
            type="button"
            onClick={toggleBgm}
            aria-label={isBgmOn ? 'Mute shinobi background music' : 'Play shinobi background music'}
            title={isBgmOn ? 'Music On' : 'Music Off'}
            className={`inline-flex h-9 w-9 items-center justify-center border-2 transition-colors cursor-pointer ${
              isBgmOn
                ? 'border-slate-900 dark:border-amber-400/60 bg-orange-500 text-white'
                : 'border-slate-900/20 dark:border-white/15 bg-white/70 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:border-slate-900 dark:hover:border-white/40'
            }`}
          >
            {isBgmOn ? <Music className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Konoha Daylight mode' : 'Switch to Mugen Tsukuyomi Night mode'}
            title={isDark ? 'Daylight Mode' : 'Night Mode'}
            className="inline-flex h-9 w-9 items-center justify-center border-2 border-slate-900/20 dark:border-white/15 bg-white/70 dark:bg-white/5 text-slate-800 dark:text-amber-300 hover:border-slate-900 dark:hover:border-amber-400/60 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <ShinobiAvatar avatar={avatar} size="sm" sharp className="hidden sm:inline-flex" />
        </div>
      </div>

      {/* Mobile Nav Strip */}
      <nav
        aria-label="Mobile platform navigation"
        className="flex md:hidden items-center justify-around border-t border-slate-900/10 dark:border-white/10 px-2 py-1.5"
      >
        <NavItem to="/" end label="Home" compact />
        <NavItem to="/shinobimatch" label="ShinobiMatch" compact />
        <NavItem to="/shinobi-typo" label="Shinobi Typo" compact />
      </nav>
    </header>
  )
}

interface NavItemProps {
  to: string
  label: string
  end?: boolean
  icon?: React.ReactNode
  compact?: boolean
}

function NavItem({ to, label, end, icon, compact }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-[0.15em] transition-colors ${
          compact ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-2 text-xs'
        } ${
          isActive
            ? 'text-red-600 dark:text-amber-400'
            : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {icon}
          <span>{label}</span>
          {isActive && (
            <span className="absolute left-2 right-2 bottom-0 h-0.5 bg-red-600 dark:bg-amber-400" />
          )}
        </>
      )}
    </NavLink>
  )
}
