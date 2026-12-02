import type { AnimeArtId } from '../types/game'

interface AnimeCardArtProps {
  artId: AnimeArtId
  className?: string
}

export function AnimeCardArt({ artId, className = 'w-11 h-11' }: AnimeCardArtProps) {
  switch (artId) {
    // 1. Konoha Hidden Leaf Spiral
    case 'sakura':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#dcfce7" stroke="#0f172a" strokeWidth="2.6" />
          <path
            d="M32 32 C32 27 38 26 39 32 C40 39 32 43 26 40 C19 37 18 26 24 20 C31 13 44 15 48 25 L54 20 L48 33"
            fill="none"
            stroke="#0f172a"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M16 42 L24 38" stroke="#0f172a" strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      )

    // 2. Kurama Nine-Tails Fox
    case 'kitsune':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M12 28 L16 8 L28 20 L36 20 L48 8 L52 28 C53 42 43 53 32 55 C21 53 11 42 12 28 Z"
            fill="#fb923c"
            stroke="#0f172a"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M17 15 L20 23 L25 20 Z" fill="#fef08a" />
          <path d="M47 15 L44 23 L39 20 Z" fill="#fef08a" />
          {/* Slanted crimson beast eyes */}
          <path d="M18 32 L29 36 L20 39 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M46 32 L35 36 L44 39 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="23" y1="33" x2="23" y2="38" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="41" y1="33" x2="41" y2="38" stroke="#0f172a" strokeWidth="1.8" />
          {/* Iconic cheek whiskers */}
          <path d="M15 41 L23 42 M16 45 L23 45 M49 41 L41 42 M48 45 L41 45" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )

    // 3. Shinobi Kunai
    case 'katana':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="15" cy="49" r="5" fill="none" stroke="#e2e8f0" strokeWidth="3.2" />
          <circle cx="15" cy="49" r="5" fill="none" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M19 45 L28 36" stroke="#f8fafc" strokeWidth="6" strokeLinecap="round" />
          <path d="M19 45 L28 36" stroke="#dc2626" strokeWidth="2.6" strokeDasharray="3 3" strokeLinecap="round" />
          <path
            d="M24 32 L52 12 L42 40 L28 36 Z"
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="28" y1="36" x2="50" y2="14" stroke="#0f172a" strokeWidth="2" />
        </svg>
      )

    // 4. Gamabunta Toad Sage Frog
    case 'dragon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="38" rx="22" ry="16" fill="#f97316" stroke="#0f172a" strokeWidth="2.6" />
          <circle cx="22" cy="22" r="8" fill="#fb923c" stroke="#0f172a" strokeWidth="2.5" />
          <circle cx="42" cy="22" r="8" fill="#fb923c" stroke="#0f172a" strokeWidth="2.5" />
          <circle cx="22" cy="22" r="4.5" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="42" cy="22" r="4.5" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
          <rect x="19" y="21" width="6" height="2.2" rx="1" fill="#0f172a" />
          <rect x="39" y="21" width="6" height="2.2" rx="1" fill="#0f172a" />
          <path d="M18 41 Q32 47 46 41" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M26 32 L38 32" stroke="#dc2626" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )

    // 5. Steel Shuriken
    case 'shuriken':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 6 L40 24 L58 32 L40 40 L32 58 L24 40 L6 32 L24 24 Z"
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M32 10 L37 25 L32 25 Z" fill="#ffffff" />
          <circle cx="32" cy="32" r="6" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="2.8" fill="#38bdf8" />
        </svg>
      )

    // 6. Ichiraku Ramen Bowl
    case 'ramen':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M22 13 C20 18 25 19 23 24 M32 11 C30 16 35 17 33 22 M42 13 C40 18 45 19 43 24" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="32" cy="31" rx="21" ry="6" fill="#fef08a" stroke="#0f172a" strokeWidth="2.4" />
          {/* Narutomaki pink swirl */}
          <circle cx="24" cy="30" r="5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M22 30 C23 27 27 28 26 31 C25 33 22 32 23 30" fill="none" stroke="#ec4899" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="36" y="25" width="9" height="6" rx="1.5" fill="#15803d" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M11 31 C11 47 21 54 32 54 C43 54 53 47 53 31 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="2.5" />
          <path d="M17 39 L47 39" stroke="#fde047" strokeWidth="2.8" strokeDasharray="4 4" />
        </svg>
      )

    // 7. Rasengan Chakra Orb
    case 'mecha':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.6" />
          <circle cx="32" cy="32" r="14" fill="#bae6fd" opacity="0.9" />
          <path d="M16 26 Q32 14 48 26" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M15 36 Q32 50 49 36" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M22 18 Q36 32 22 46" fill="none" stroke="#e0f2fe" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="32" r="6" fill="#ffffff" />
        </svg>
      )

    // 8. Chidori Lightning Blade
    case 'wand':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="18" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2.4" />
          <path
            d="M35 8 L20 31 L31 31 L24 56 L46 27 L34 27 Z"
            fill="#38bdf8"
            stroke="#0f172a"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M10 22 L18 26 M48 16 L54 12 M48 44 L56 48" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      )

    // 9. Sharingan 3-Tomoe Eye
    case 'slime':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="23" fill="#dc2626" stroke="#0f172a" strokeWidth="3" />
          <circle cx="32" cy="32" r="13.5" fill="none" stroke="#0f172a" strokeWidth="2" />
          <circle cx="32" cy="32" r="4.5" fill="#0f172a" />
          {[0, 120, 240].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 32 32)`}>
              <circle cx="32" cy="18.5" r="3.4" fill="#0f172a" />
              <path d="M34 16 Q38 17 36 21" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      )

    // 10. Hokage Hat
    case 'torii':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 41 L32 14 L56 41 Q32 48 8 41 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M16 42 L16 52 Q32 56 48 52 L48 42" fill="#ffffff" stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="32" cy="31" r="8" fill="#ffffff" stroke="#0f172a" strokeWidth="2.2" />
          <text x="32" y="35.5" textAnchor="middle" fontSize="11" fontWeight="900" fill="#dc2626">
            火
          </text>
        </svg>
      )

    // 11. Jiraiya Giant Summoning Scroll
    case 'bento':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="13" y="18" width="38" height="28" rx="4" fill="#fef3c7" stroke="#0f172a" strokeWidth="2.5" />
          <rect x="9" y="14" width="8" height="36" rx="4" fill="#dc2626" stroke="#0f172a" strokeWidth="2.4" />
          <rect x="47" y="14" width="8" height="36" rx="4" fill="#dc2626" stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="32" cy="32" r="8" fill="#fde047" stroke="#0f172a" strokeWidth="2.2" />
          <text x="32" y="36" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0f172a">
            契
          </text>
        </svg>
      )

    // 12. Akatsuki Crimson Cloud
    case 'onigiri':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M16 44 C9 44 8 34 15 32 C16 22 28 18 35 24 C42 20 53 25 51 34 C57 36 55 45 48 45 Z"
            fill="#dc2626"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M24 34 C24 30 29 30 29 34 M37 32 C37 28 42 29 41 33"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )

    // 13. Flying Raijin 3-Prong Kunai
    case 'kunai':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 54 L32 36" stroke="#facc15" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="32" cy="54" r="4.5" fill="none" stroke="#0f172a" strokeWidth="2.4" />
          <path
            d="M32 8 L41 26 L52 24 L42 36 L22 36 L12 24 L23 26 Z"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="32" y1="10" x2="32" y2="36" stroke="#0f172a" strokeWidth="2" />
        </svg>
      )

    // 14. Byakugan Pearl Eye
    case 'crystal':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M8 32 Q32 10 56 32 Q32 54 8 32 Z"
            fill="#f5f3ff"
            stroke="#0f172a"
            strokeWidth="2.6"
          />
          <circle cx="32" cy="32" r="12" fill="#ddd6fe" stroke="#6d28d9" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="5" fill="#ffffff" stroke="#7c3aed" strokeWidth="1.6" />
        </svg>
      )

    // 15. Rinnegan Ripple Eye
    case 'moon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="23" fill="#c4b5fd" stroke="#0f172a" strokeWidth="2.8" />
          <circle cx="32" cy="32" r="17" fill="none" stroke="#0f172a" strokeWidth="2" />
          <circle cx="32" cy="32" r="11" fill="none" stroke="#0f172a" strokeWidth="2" />
          <circle cx="32" cy="32" r="5.5" fill="none" stroke="#0f172a" strokeWidth="2" />
          <circle cx="32" cy="32" r="2.2" fill="#0f172a" />
        </svg>
      )

    // 16. Susanoo Warrior Crest
    case 'phoenix':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 54 C16 48 11 33 13 17 L24 25 L32 10 L40 25 L51 17 C53 33 48 48 32 54 Z"
            fill="#e879f9"
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M22 33 L29 36 L23 39 Z" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
          <path d="M42 33 L35 36 L41 39 Z" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
        </svg>
      )

    // 17. Shinobi Headband
    case 'scroll':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="23" width="52" height="18" rx="4" fill="#1e3a8a" stroke="#0f172a" strokeWidth="2.4" />
          <rect x="14" y="20" width="36" height="24" rx="4" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="18" cy="25" r="1.5" fill="#0f172a" />
          <circle cx="18" cy="39" r="1.5" fill="#0f172a" />
          <circle cx="46" cy="25" r="1.5" fill="#0f172a" />
          <circle cx="46" cy="39" r="1.5" fill="#0f172a" />
          <path
            d="M32 32 C32 29 36 29 36 32 C36 36 31 37 28 35 C25 33 26 27 30 25 C35 23 40 26 40 31"
            fill="none"
            stroke="#0f172a"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )

    // 18. Jiraiya Toad Sage "油" (Oil) Horned Forehead Protector!
    case 'neko':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M12 22 L16 10 L24 22 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M52 22 L48 10 L40 22 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="12" y="20" width="40" height="30" rx="6" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.6" />
          <rect x="17" y="24" width="30" height="22" rx="3" fill="#fef2f2" stroke="#dc2626" strokeWidth="2" />
          <text x="32" y="40" textAnchor="middle" fontSize="18" fontWeight="900" fill="#0f172a">
            油
          </text>
        </svg>
      )
  }
}
