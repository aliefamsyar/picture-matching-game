import type { AnimeArtId } from '../types/game'

interface AnimeCardArtProps {
  artId: AnimeArtId
  className?: string
}

export function AnimeCardArt({ artId, className = 'w-11 h-11' }: AnimeCardArtProps) {
  switch (artId) {
    case 'sakura':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 32 32)`}>
              <path
                d="M32 30 C23 19 25 8 32 10 C39 8 41 19 32 30 Z"
                fill="#ffe4ef"
                stroke="#1e1b4b"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path d="M32 10 L32 16" stroke="#ec4899" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          ))}
          <circle cx="32" cy="32" r="6" fill="#fde047" stroke="#1e1b4b" strokeWidth="2.2" />
          <circle cx="30" cy="30" r="1.8" fill="#ffffff" />
        </svg>
      )

    case 'kitsune':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M14 26 L18 10 L28 20 L36 20 L46 10 L50 26 C52 40 42 52 32 54 C22 52 12 40 14 26 Z"
            fill="#fff7ed"
            stroke="#1e1b4b"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M18 15 L20 23 L25 20 Z" fill="#fb7185" />
          <path d="M46 15 L44 23 L39 20 Z" fill="#fb7185" />
          <path d="M20 33 L28 36 L22 39 Z" fill="#ef4444" stroke="#1e1b4b" strokeWidth="1.6" />
          <path d="M44 33 L36 36 L42 39 Z" fill="#ef4444" stroke="#1e1b4b" strokeWidth="1.6" />
          <path d="M27 25 L32 29 L37 25" fill="none" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="45" r="2.6" fill="#1e1b4b" />
        </svg>
      )

    case 'katana':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M13 51 L23 41"
            stroke="#1e1b4b"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M13 51 L23 41"
            stroke="#f43f5e"
            strokeWidth="3.2"
            strokeDasharray="3 3"
            strokeLinecap="round"
          />
          <path
            d="M19 36 L28 45"
            stroke="#facc15"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M25 39 L49 12 L53 13 L48 22 L28 42 Z"
            fill="#e0f2fe"
            stroke="#1e1b4b"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M30 36 L48 16" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <path d="M46 28 L52 24 M42 14 L46 10" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )

    case 'dragon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M14 40 C14 22 28 14 42 18 L50 12 L47 22 L54 26 L46 31 C45 43 34 50 22 48 Z"
            fill="#a7f3d0"
            stroke="#1e1b4b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M22 22 L16 14 L26 18" fill="#fde047" stroke="#1e1b4b" strokeWidth="2" />
          <circle cx="38" cy="27" r="3.5" fill="#fef08a" stroke="#1e1b4b" strokeWidth="1.8" />
          <circle cx="39" cy="27" r="1.4" fill="#1e1b4b" />
          <path d="M24 44 C30 46 38 42 42 36" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )

    case 'shuriken':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 6 L39 24 L58 32 L39 40 L32 58 L25 40 L6 32 L25 24 Z"
            fill="#e2e8f0"
            stroke="#1e1b4b"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M32 10 L36 25 L32 25 Z" fill="#ffffff" />
          <circle cx="32" cy="32" r="6" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="2.4" />
        </svg>
      )

    case 'ramen':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M22 14 C20 19 25 20 23 25 M32 12 C30 17 35 18 33 23 M42 14 C40 19 45 20 43 25" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="32" cy="31" rx="21" ry="6" fill="#fef08a" stroke="#1e1b4b" strokeWidth="2.4" />
          <circle cx="24" cy="30" r="4.5" fill="#fff1f2" stroke="#1e1b4b" strokeWidth="1.8" />
          <path d="M22 30 C23 28 26 28 26 30 C26 32 23 32 23 31" fill="none" stroke="#f43f5e" strokeWidth="1.6" />
          <path d="M11 31 C11 47 21 53 32 53 C43 53 53 47 53 31 Z" fill="#ef4444" stroke="#1e1b4b" strokeWidth="2.5" />
          <path d="M18 39 L46 39" stroke="#fde047" strokeWidth="2.8" strokeDasharray="4 4" />
        </svg>
      )

    case 'mecha':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 10 L18 22 L24 22 L32 16 L40 22 L46 22 Z" fill="#fde047" stroke="#1e1b4b" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M16 24 L48 24 L45 48 L32 54 L19 48 Z" fill="#f8fafc" stroke="#1e1b4b" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M21 32 L43 32 L40 38 L24 38 Z" fill="#22d3ee" stroke="#1e1b4b" strokeWidth="2.2" />
          <rect x="27" y="42" width="10" height="5" rx="2" fill="#f43f5e" stroke="#1e1b4b" strokeWidth="1.8" />
        </svg>
      )

    case 'wand':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M14 52 L36 30" stroke="#fce7f3" strokeWidth="6" strokeLinecap="round" />
          <path d="M14 52 L36 30" stroke="#1e1b4b" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M40 10 L43 20 L54 22 L45 28 L48 38 L39 32 L30 37 L33 27 L25 21 L36 20 Z"
            fill="#fde047"
            stroke="#1e1b4b"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="24" r="3" fill="#ffffff" />
        </svg>
      )

    case 'slime':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M12 44 C12 27 24 14 32 14 C40 14 52 27 52 44 C52 51 44 54 32 54 C20 54 12 51 12 44 Z"
            fill="#e0f2fe"
            stroke="#1e1b4b"
            strokeWidth="2.6"
          />
          <ellipse cx="23" cy="26" rx="4" ry="2.2" transform="rotate(-28 23 26)" fill="#ffffff" />
          <circle cx="25" cy="38" r="3" fill="#1e1b4b" />
          <circle cx="39" cy="38" r="3" fill="#1e1b4b" />
          <circle cx="24" cy="37" r="1" fill="#ffffff" />
          <circle cx="38" cy="37" r="1" fill="#ffffff" />
          <path d="M29 43 Q32 46 35 43" fill="none" stroke="#1e1b4b" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="19" cy="42" rx="3" ry="1.6" fill="#fb7185" opacity="0.7" />
          <ellipse cx="45" cy="42" rx="3" ry="1.6" fill="#fb7185" opacity="0.7" />
        </svg>
      )

    case 'torii':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 17 Q32 22 54 17 L52 23 Q32 27 12 23 Z" fill="#fef2f2" stroke="#1e1b4b" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="15" y="29" width="34" height="5" rx="2" fill="#fee2e2" stroke="#1e1b4b" strokeWidth="2.2" />
          <rect x="20" y="23" width="6" height="30" rx="2" fill="#fecaca" stroke="#1e1b4b" strokeWidth="2.3" />
          <rect x="38" y="23" width="6" height="30" rx="2" fill="#fecaca" stroke="#1e1b4b" strokeWidth="2.3" />
          <rect x="29" y="24" width="6" height="9" rx="1.5" fill="#fde047" stroke="#1e1b4b" strokeWidth="2" />
        </svg>
      )

    case 'bento':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="16" width="44" height="34" rx="7" fill="#fefce8" stroke="#1e1b4b" strokeWidth="2.6" />
          <line x1="33" y1="16" x2="33" y2="50" stroke="#1e1b4b" strokeWidth="2.4" />
          <circle cx="21" cy="33" r="8" fill="#ffffff" stroke="#1e1b4b" strokeWidth="2" />
          <circle cx="21" cy="33" r="3.2" fill="#ef4444" />
          <circle cx="43" cy="26" r="5" fill="#fb923c" stroke="#1e1b4b" strokeWidth="1.8" />
          <circle cx="43" cy="40" r="5" fill="#4ade80" stroke="#1e1b4b" strokeWidth="1.8" />
        </svg>
      )

    case 'onigiri':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 11 C40 11 53 35 53 45 C53 51 45 53 32 53 C19 53 11 51 11 45 C11 35 24 11 32 11 Z"
            fill="#ffffff"
            stroke="#1e1b4b"
            strokeWidth="2.6"
          />
          <path d="M21 40 L43 40 L45 53 L19 53 Z" fill="#1e293b" stroke="#1e1b4b" strokeWidth="2" />
          <circle cx="26" cy="31" r="2.3" fill="#1e1b4b" />
          <circle cx="38" cy="31" r="2.3" fill="#1e1b4b" />
          <path d="M30 34 Q32 36 34 34" fill="none" stroke="#1e1b4b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )

    case 'kunai':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M36 8 L17 34 L30 34 L25 56 L47 28 L33 28 Z"
            fill="#fef08a"
            stroke="#1e1b4b"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M34 15 L25 29" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )

    case 'crystal':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 8 L48 24 L32 56 L16 24 Z"
            fill="#f5d0fe"
            stroke="#1e1b4b"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M32 8 L32 56 M16 24 L48 24" stroke="#a855f7" strokeWidth="2" />
          <path d="M24 22 L32 12 L34 22 Z" fill="#ffffff" opacity="0.8" />
        </svg>
      )

    case 'moon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M40 12 C25 13 15 24 16 38 C17 49 28 56 41 53 C32 50 27 42 28 32 C29 22 34 16 40 12 Z"
            fill="#fef08a"
            stroke="#1e1b4b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M46 20 L48 25 L53 27 L48 29 L46 34 L44 29 L39 27 L44 25 Z" fill="#ffffff" stroke="#1e1b4b" strokeWidth="1.5" />
        </svg>
      )

    case 'phoenix':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 52 C18 48 12 34 14 20 C21 25 26 24 32 12 C38 24 43 25 50 20 C52 34 46 48 32 52 Z"
            fill="#fed7aa"
            stroke="#1e1b4b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M32 46 C25 42 23 34 25 27 C29 30 32 24 32 20 C32 24 35 30 39 27 C41 34 39 42 32 46 Z" fill="#fde047" />
        </svg>
      )

    case 'scroll':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="14" y="18" width="36" height="28" rx="4" fill="#fef3c7" stroke="#1e1b4b" strokeWidth="2.5" />
          <rect x="10" y="14" width="8" height="36" rx="4" fill="#fb7185" stroke="#1e1b4b" strokeWidth="2.4" />
          <rect x="46" y="14" width="8" height="36" rx="4" fill="#fb7185" stroke="#1e1b4b" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="7" fill="#fde047" stroke="#1e1b4b" strokeWidth="2.2" />
          <path d="M29 32 L35 32 M32 29 L32 35" stroke="#1e1b4b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )

    case 'neko':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M15 28 L17 12 L27 20 L37 20 L47 12 L49 28 C52 41 44 52 32 52 C20 52 12 41 15 28 Z"
            fill="#ffffff"
            stroke="#1e1b4b"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M18 16 L20 23 L25 21 Z" fill="#f472b6" />
          <path d="M46 16 L44 23 L39 21 Z" fill="#f472b6" />
          <path d="M22 33 Q25 30 28 33 M36 33 Q39 30 42 33" fill="none" stroke="#1e1b4b" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M29 39 Q32 42 35 39" fill="none" stroke="#1e1b4b" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="32" cy="48" rx="6" ry="3.5" fill="#fde047" stroke="#1e1b4b" strokeWidth="2" />
        </svg>
      )
  }
}
