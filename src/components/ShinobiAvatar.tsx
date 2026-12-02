import type { ShinobiAvatarId } from '../types/game'

export interface ShinobiAvatarMeta {
  id: ShinobiAvatarId
  label: string
  jp: string
  epithet: string
  accentTextClass: string
  bgClass: string
}

export const SHINOBI_AVATARS: ShinobiAvatarMeta[] = [
  {
    id: 'naruto',
    label: 'Naruto',
    jp: '鳴門',
    epithet: 'Nine-Tails Speedster',
    accentTextClass: 'text-orange-500',
    bgClass: 'from-orange-400 to-amber-500',
  },
  {
    id: 'sasuke',
    label: 'Sasuke',
    jp: '佐助',
    epithet: 'Uchiha Prodigy',
    accentTextClass: 'text-indigo-400',
    bgClass: 'from-indigo-600 to-slate-900',
  },
  {
    id: 'jiraiya',
    label: 'Jiraiya',
    jp: '自来也',
    epithet: 'Toad Sage · Myoboku',
    accentTextClass: 'text-red-500',
    bgClass: 'from-red-500 to-orange-600',
  },
  {
    id: 'kakashi',
    label: 'Kakashi',
    jp: '案山子',
    epithet: 'Copy Ninja · 6th',
    accentTextClass: 'text-emerald-400',
    bgClass: 'from-slate-500 to-emerald-700',
  },
  {
    id: 'itachi',
    label: 'Itachi',
    jp: '鼬',
    epithet: 'Mangekyo Tactician',
    accentTextClass: 'text-red-500',
    bgClass: 'from-zinc-800 to-red-700',
  },
  {
    id: 'sakura',
    label: 'Sakura',
    jp: '桜',
    epithet: 'Hundred Healings',
    accentTextClass: 'text-pink-400',
    bgClass: 'from-pink-400 to-rose-500',
  },
]

export function getAvatarMeta(id: ShinobiAvatarId): ShinobiAvatarMeta {
  return SHINOBI_AVATARS.find((a) => a.id === id) ?? SHINOBI_AVATARS[0]
}

interface ShinobiAvatarProps {
  avatar: ShinobiAvatarId
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  sharp?: boolean
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<ShinobiAvatarProps['size']>, string> = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-20 w-20',
}

export function ShinobiAvatar({
  avatar,
  size = 'md',
  sharp = false,
  className = '',
}: ShinobiAvatarProps) {
  const meta = getAvatarMeta(avatar)

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${sharp ? 'rounded-sm' : 'rounded-xl'} bg-gradient-to-br ${meta.bgClass} border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] overflow-hidden ${SIZE_CLASSES[size]} ${className}`}
      title={meta.label}
    >
      <AvatarSvg avatar={avatar} />
    </span>
  )
}

function AvatarSvg({ avatar }: { avatar: ShinobiAvatarId }) {
  switch (avatar) {
    case 'naruto':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          {/* Spiky blond hair */}
          <path d="M8 22 L12 8 L19 15 L24 6 L29 15 L36 8 L40 22 Z" fill="#fde047" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
          {/* Headband */}
          <rect x="9" y="18" width="30" height="7" rx="2" fill="#1e3a8a" stroke="#0f172a" strokeWidth="1.6" />
          <rect x="16" y="18.5" width="16" height="6" rx="1.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
          {/* Face + whiskers */}
          <circle cx="24" cy="33" r="11" fill="#fed7aa" stroke="#0f172a" strokeWidth="2" />
          <circle cx="20" cy="31" r="1.8" fill="#0284c7" />
          <circle cx="28" cy="31" r="1.8" fill="#0284c7" />
          <path d="M13 33 L17 34 M13 36 L17 36 M35 33 L31 34 M35 36 L31 36" stroke="#0f172a" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M21 37 Q24 40 27 37" fill="none" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )

    case 'sasuke':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M7 24 L11 8 L19 14 L24 7 L30 14 L38 9 L41 25 L36 22 L12 22 Z" fill="#1e1b4b" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="31" r="11" fill="#fde6d2" stroke="#0f172a" strokeWidth="2" />
          {/* Sharingan eyes */}
          <circle cx="20" cy="30" r="2.2" fill="#dc2626" stroke="#0f172a" strokeWidth="1" />
          <circle cx="28" cy="30" r="2.2" fill="#dc2626" stroke="#0f172a" strokeWidth="1" />
          <line x1="21" y1="37" x2="27" y2="36.5" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )

    case 'jiraiya':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          {/* Wild white hair */}
          <path d="M6 28 L10 8 L18 14 L24 5 L30 14 L38 8 L42 28 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
          {/* Oil headband */}
          <rect x="13" y="13" width="22" height="10" rx="2" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.6" />
          <text x="24" y="21" textAnchor="middle" fontSize="8" fontWeight="900" fill="#dc2626">油</text>
          <circle cx="24" cy="33" r="10.5" fill="#fed7aa" stroke="#0f172a" strokeWidth="2" />
          {/* Red kabuki face lines */}
          <path d="M19 32 L18 39 M29 32 L30 39" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="31" r="1.6" fill="#0f172a" />
          <circle cx="28" cy="31" r="1.6" fill="#0f172a" />
          <path d="M20 37 Q24 41 28 37" fill="none" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )

    case 'kakashi':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M9 22 L15 7 L23 13 L33 6 L39 20 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="31" r="11" fill="#fde6d2" stroke="#0f172a" strokeWidth="2" />
          {/* Tilted headband covering left eye */}
          <path d="M11 19 L36 25 L35 30 L10 24 Z" fill="#1e3a8a" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="20" cy="29.5" r="1.7" fill="#0f172a" />
          {/* Ninja mask */}
          <path d="M13 33 L35 33 C34 40 29 42 24 42 C19 42 14 40 13 33 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.6" />
        </svg>
      )

    case 'itachi':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M10 38 L10 16 C10 9 38 9 38 16 L38 38 Z" fill="#18181b" stroke="#0f172a" strokeWidth="2" />
          <circle cx="24" cy="29" r="10.5" fill="#fde6d2" stroke="#0f172a" strokeWidth="2" />
          <rect x="13" y="16" width="22" height="6" rx="1.5" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="16" y1="19" x2="32" y2="19" stroke="#dc2626" strokeWidth="1.8" />
          <circle cx="20" cy="28" r="2.2" fill="#dc2626" stroke="#0f172a" strokeWidth="1" />
          <circle cx="28" cy="28" r="2.2" fill="#dc2626" stroke="#0f172a" strokeWidth="1" />
          <path d="M19 31 L18 35 M29 31 L30 35" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )

    case 'sakura':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M9 34 C9 13 16 8 24 8 C32 8 39 13 39 34 Z" fill="#f472b6" stroke="#0f172a" strokeWidth="2" />
          <rect x="12" y="15" width="24" height="5.5" rx="2" fill="#dc2626" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="24" cy="31" r="10.5" fill="#fde6d2" stroke="#0f172a" strokeWidth="2" />
          <circle cx="20" cy="30" r="2" fill="#16a34a" />
          <circle cx="28" cy="30" r="2" fill="#16a34a" />
          <path d="M21 36 Q24 39 27 36" fill="none" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
  }
}

interface AvatarPickerProps {
  selected: ShinobiAvatarId
  onSelect: (avatar: ShinobiAvatarId) => void
  label?: string
}

export function AvatarPicker({ selected, onSelect, label }: AvatarPickerProps) {
  return (
    <div className="space-y-2">
      {label && (
        <span className="block text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
          {label}
        </span>
      )}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {SHINOBI_AVATARS.map((item) => {
          const active = selected === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`rounded-2xl border-2 p-2 flex flex-col items-center gap-1 transition-all cursor-pointer ${
                active
                  ? 'border-slate-900 dark:border-orange-400 bg-orange-100 dark:bg-orange-950/60 shadow-[3px_3px_0px_#0f172a] -translate-y-0.5'
                  : 'border-slate-900/15 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 hover:border-slate-900'
              }`}
            >
              <ShinobiAvatar avatar={item.id} size="sm" />
              <span className="text-[11px] font-black text-slate-900 dark:text-white leading-none">
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
