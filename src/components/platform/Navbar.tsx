import { ArrowLeft, Crosshair, Keyboard, Layers, Moon, Music, Sun, VolumeX } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { usePlatform } from '../../context/PlatformContext'
import { ShinobiAvatar } from '../ShinobiAvatar'

export function Navbar() {
  const { isDark, isBgmOn, avatar, toggleTheme, toggleBgm } = usePlatform()
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <header className="sticky top-0 z-40 w-full px-3 sm:px-6 pt-3 pb-1 pointer-events-none">
      <div className="pointer-events-auto max-w-5xl mx-auto rounded-full border-2 border-slate-900/20 dark:border-amber-200/20 bg-white/80 dark:bg-[#140c20]/78 backdrop-blur-lg shadow-[0_12px_32px_-10px_rgba(15,23,42,0.45)] dark:shadow-[0_14px_36px_-10px_rgba(220,38,38,0.32)] px-3 sm:px-5 h-14 sm:h-15 flex items-center justify-between gap-2.5">
        {/* Left: SHINOBI BRAIN Brand */}
        <Link
          to="/"
          className="group inline-flex items-center gap-2.5 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-full"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-slate-950 dark:border-amber-300/75 bg-gradient-to-br from-red-600 to-orange-500 text-white font-black text-xs tracking-tighter shadow-md group-hover:scale-105 transition-transform">
            忍脳
          </span>
          <span className="font-naruto text-2xl sm:text-[1.75rem] tracking-wider text-slate-950 dark:text-white leading-none truncate">
            SHINOBI <span className="text-red-600 dark:text-amber-300">BRAIN</span>
          </span>
        </Link>

        {/* Center: Pill Platform Links */}
        <nav
          aria-label="Platform navigation"
          className="hidden md:flex items-center gap-1 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.05] p-1 border border-slate-900/10 dark:border-white/10"
        >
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
          <NavItem
            to="/shinobi-reflex"
            label="Shinobi Reflex"
            icon={<Crosshair className="h-3.5 w-3.5" />}
          />
        </nav>

        {/* Right: Back-to-Home (on sub-pages) + Audio + Theme + Fighter Medallion */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {!isHome && (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-slate-900/25 dark:border-amber-300/45 bg-amber-100/90 dark:bg-white/10 hover:bg-orange-500 hover:text-white dark:hover:bg-red-600 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-amber-300 transition-colors"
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
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors cursor-pointer ${
              isBgmOn
                ? 'border-slate-950/80 dark:border-amber-300/70 bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-sm'
                : 'border-slate-900/20 dark:border-white/15 bg-white/75 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-900 dark:hover:border-white/40'
            }`}
          >
            {isBgmOn ? <Music className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Konoha Daylight mode' : 'Switch to Mugen Tsukuyomi Night mode'}
            title={isDark ? 'Daylight Mode' : 'Night Mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-slate-900/20 dark:border-white/15 bg-white/75 dark:bg-white/10 text-slate-800 dark:text-amber-300 hover:border-slate-900 dark:hover:border-amber-300/60 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <ShinobiAvatar avatar={avatar} size="sm" className="hidden sm:inline-flex" />
        </div>
      </div>

      {/* Mobile Floating Cloud Nav Strip */}
      <nav
        aria-label="Mobile platform navigation"
        className="pointer-events-auto flex md:hidden items-center justify-center gap-1 max-w-sm mx-auto mt-2 rounded-full border border-slate-900/15 dark:border-white/15 bg-white/80 dark:bg-[#140c20]/82 backdrop-blur-md p-1 shadow-md"
      >
        <NavItem to="/" end label="Home" compact />
        <NavItem to="/shinobimatch" label="Match" compact />
        <NavItem to="/shinobi-typo" label="Typo" compact />
        <NavItem to="/shinobi-reflex" label="Reflex" compact />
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
        `inline-flex items-center gap-1.5 rounded-full font-mono font-bold uppercase tracking-[0.14em] transition-all ${
          compact ? 'px-3 py-1 text-[10px]' : 'px-4 py-1.5 text-xs'
        } ${
          isActive
            ? 'bg-gradient-to-r from-red-600 to-orange-500 text-white shadow-sm'
            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10'
        }`
      }
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  )
}
