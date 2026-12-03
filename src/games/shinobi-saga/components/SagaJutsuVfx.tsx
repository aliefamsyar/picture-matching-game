import { AnimatePresence, motion } from 'framer-motion'
import type { SagaEffectType, SagaTurnEvent } from '../types/saga'

interface SagaJutsuVfxProps {
  event: SagaTurnEvent | null
  casterSide: 'left' | 'right'
}

const STATUS_CALLOUT: Record<SagaEffectType, { label: string; cls: string }> = {
  burn: { label: '🔥 BURN APPLIED (2T)', cls: 'bg-orange-600 text-white border-amber-300' },
  bleed: { label: '🩸 BLEED APPLIED (2T)', cls: 'bg-rose-700 text-white border-rose-300' },
  stun: { label: '⚡ STUNNED (SKIP 1T)', cls: 'bg-yellow-400 text-slate-950 border-white' },
  shield: { label: '🛡️ EARTH WALL (-50% DMG)', cls: 'bg-amber-500 text-slate-950 border-amber-200' },
  dodge: { label: '💨 EVADE + ATK UP!', cls: 'bg-emerald-400 text-slate-950 border-white' },
  atkUp: { label: '⚔️ ATK BOOSTED!', cls: 'bg-cyan-400 text-slate-950 border-white' },
  atkDown: { label: '💧 ENEMY ATK -25%', cls: 'bg-blue-600 text-white border-sky-300' },
}

export function SagaJutsuVfx({ event, casterSide }: SagaJutsuVfxProps) {
  const fromLeft = casterSide === 'left'
  // Target X position in % (left fighter ~20%, right fighter ~80%)
  const startX = fromLeft ? '20%' : '80%'
  const targetX = fromLeft ? '78%' : '22%'
  const selfX = startX

  return (
    <AnimatePresence mode="wait">
      {event && (
        <motion.div
          key={event.id}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        >
          {/* 1. FIRE JUTSU: Travelling Blazing Fireball + Scorching Impact Burst */}
          {event.vfx === 'fire' && (
            <>
              <motion.div
                initial={{ left: startX, top: '56%', scale: 0.55, opacity: 1 }}
                animate={{ left: targetX, top: '52%', scale: 1.35, opacity: [1, 1, 0] }}
                transition={{ duration: 0.42, ease: 'easeIn' }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                <svg
                  viewBox="0 0 120 70"
                  className={`w-32 h-20 drop-shadow-[0_0_24px_rgba(249,115,22,0.95)] ${
                    !fromLeft ? '-scale-x-100' : ''
                  }`}
                >
                  <path
                    d="M4 35 Q36 8 76 16 Q116 24 116 35 Q116 46 76 54 Q36 62 4 35 Z"
                    fill="#ea580c"
                  />
                  <path
                    d="M26 35 Q56 16 86 22 Q110 28 110 35 Q110 42 86 48 Q56 54 26 35 Z"
                    fill="#fb923c"
                  />
                  <ellipse cx="86" cy="35" rx="20" ry="12" fill="#fef08a" />
                </svg>
              </motion.div>

              <motion.div
                initial={{ left: targetX, top: '54%', scale: 0.2, opacity: 0 }}
                animate={{ scale: [0.3, 1.85, 2.2], opacity: [0, 0.95, 0] }}
                transition={{ duration: 0.52, delay: 0.28 }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-32 w-32 rounded-full bg-[radial-gradient(circle,#fef08a_0%,#f97316_45%,#dc2626_72%,transparent_100%)] blur-[2px]"
              />
            </>
          )}

          {/* 2. LIGHTNING JUTSU: Sky-to-Target Jagged Thunder Bolt + Flash */}
          {event.vfx === 'lightning' && (
            <>
              <motion.div
                initial={{ opacity: 0.65 }}
                animate={{ opacity: [0.65, 0.1, 0.45, 0] }}
                transition={{ duration: 0.42 }}
                className="absolute inset-0 bg-cyan-300/25"
              />
              <motion.svg
                viewBox="0 0 110 260"
                initial={{ opacity: 0, scaleY: 0.3 }}
                animate={{ opacity: [0, 1, 1, 0], scaleY: [0.3, 1.05, 1, 1] }}
                transition={{ duration: 0.5 }}
                style={{ left: targetX }}
                className="absolute top-0 -translate-x-1/2 h-[82%] w-28 origin-top drop-shadow-[0_0_24px_rgba(56,189,248,1)]"
              >
                <polyline
                  points="58,0 32,72 68,78 24,158 64,162 18,248"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points="58,0 32,72 68,78 24,158 64,162 18,248"
                  fill="none"
                  stroke="#f0f9ff"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.svg>
              <motion.div
                initial={{ left: targetX, top: '62%', scale: 0.2, opacity: 1 }}
                animate={{ scale: 2, opacity: 0 }}
                transition={{ duration: 0.48, delay: 0.08 }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-28 w-28 rounded-full border-4 border-cyan-300 shadow-[0_0_32px_#38bdf8]"
              />
            </>
          )}

          {/* 3. WIND JUTSU: Spinning Rasengan Vortex OR Shunshin Evade Afterimages */}
          {event.vfx === 'wind' &&
            (event.damage > 0 || event.isDodged ? (
              <>
                <motion.div
                  initial={{ left: startX, top: '56%', scale: 0.6, rotate: 0 }}
                  animate={{ left: targetX, top: '54%', scale: 1.4, rotate: 720, opacity: [1, 1, 0] }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 h-24 w-24 rounded-full border-4 border-dashed border-emerald-300 bg-[radial-gradient(circle,#ecfeff_0%,#34d399_48%,transparent_75%)] shadow-[0_0_28px_rgba(52,211,153,0.95)]"
                />
                <motion.svg
                  viewBox="0 0 120 120"
                  initial={{ opacity: 0, scale: 0.4, rotate: -25 }}
                  animate={{ opacity: [0, 1, 0], scale: [0.4, 1.4, 1.6], rotate: 35 }}
                  transition={{ duration: 0.45, delay: 0.25 }}
                  style={{ left: targetX, top: '54%' }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-32 h-32"
                >
                  <path d="M12 28 Q60 44 108 18" stroke="#6ee7b7" strokeWidth="6" fill="none" strokeLinecap="round" />
                  <path d="M16 62 Q64 74 108 52" stroke="#a7f3d0" strokeWidth="5" fill="none" strokeLinecap="round" />
                  <path d="M18 94 Q62 102 104 82" stroke="#34d399" strokeWidth="6" fill="none" strokeLinecap="round" />
                </motion.svg>
              </>
            ) : (
              <motion.div
                initial={{ left: selfX, top: '58%', scale: 0.5, opacity: 0.9 }}
                animate={{ scale: [0.6, 1.7], opacity: [0.95, 0], rotate: 240 }}
                transition={{ duration: 0.6 }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-36 w-36 rounded-full border-4 border-dashed border-emerald-300 bg-emerald-400/20 shadow-[0_0_30px_rgba(52,211,153,0.75)]"
              />
            ))}

          {/* 4. WATER JUTSU: Surging Aqua Tidal Dragon Wave */}
          {event.vfx === 'water' && (
            <motion.div
              initial={{ left: startX, top: '60%', scaleX: 0.4, opacity: 0.95 }}
              animate={{ left: targetX, top: '56%', scaleX: 1.5, opacity: [0.95, 1, 0] }}
              transition={{ duration: 0.48, ease: 'easeOut' }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <svg
                viewBox="0 0 160 90"
                className={`w-44 h-24 drop-shadow-[0_0_24px_rgba(59,130,246,0.95)] ${
                  !fromLeft ? '-scale-x-100' : ''
                }`}
              >
                <path
                  d="M6 74 Q42 20 92 34 Q122 10 152 44 Q120 74 74 74 Q36 84 6 74 Z"
                  fill="#2563eb"
                  opacity="0.9"
                />
                <path
                  d="M24 68 Q62 28 106 40 Q130 22 146 44 Q118 66 76 66 Z"
                  fill="#60a5fa"
                />
                <path
                  d="M64 46 Q104 34 138 44"
                  stroke="#e0f2fe"
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </motion.div>
          )}

          {/* 5. EARTH JUTSU: Erupting Stone Spikes & Shockwave */}
          {event.vfx === 'earth' && (
            <>
              <motion.svg
                viewBox="0 0 140 120"
                initial={{ y: 80, opacity: 0 }}
                animate={{ y: [70, 0, 12], opacity: [0, 1, 0] }}
                transition={{ duration: 0.58 }}
                style={{ left: event.damage > 0 ? targetX : selfX }}
                className="absolute bottom-4 -translate-x-1/2 w-36 h-32 drop-shadow-[0_0_20px_rgba(245,158,11,0.7)]"
              >
                <polygon points="20,120 42,26 64,120" fill="#92400e" stroke="#fbbf24" strokeWidth="2.5" />
                <polygon points="52,120 74,8 96,120" fill="#b45309" stroke="#fde68a" strokeWidth="2.5" />
                <polygon points="84,120 104,34 124,120" fill="#78350f" stroke="#f59e0b" strokeWidth="2.5" />
              </motion.svg>
              <motion.div
                initial={{ left: targetX, bottom: 20, scaleX: 0.3, opacity: 0.9 }}
                animate={{ scaleX: 1.9, opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute -translate-x-1/2 h-8 w-36 rounded-full border-4 border-amber-400/80"
              />
            </>
          )}

          {/* 6. KATANA WEAPON SLASH: Blazing X Cross-Arc Over Target */}
          {event.vfx === 'slash' && (
            <motion.svg
              viewBox="0 0 120 120"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: [0, 1, 0], scale: [0.6, 1.25, 1.35] }}
              transition={{ duration: 0.38 }}
              style={{ left: targetX, top: '54%' }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-32 h-32 drop-shadow-[0_0_18px_rgba(255,255,255,0.9)]"
            >
              <path d="M18 22 Q62 56 104 98" stroke="#fef08a" strokeWidth="9" fill="none" strokeLinecap="round" />
              <path d="M18 22 Q62 56 104 98" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d="M102 22 Q60 58 20 98" stroke="#fb923c" strokeWidth="7" fill="none" strokeLinecap="round" />
            </motion.svg>
          )}

          {/* 7. HEAL / MIST RENEWAL: Rising Emerald Healing Aura + Sparkles */}
          {event.vfx === 'heal' && (
            <motion.div
              initial={{ left: selfX, bottom: 24, opacity: 0, scaleY: 0.5 }}
              animate={{ opacity: [0, 1, 0], scaleY: [0.6, 1.25, 1.35] }}
              transition={{ duration: 0.65 }}
              className="absolute -translate-x-1/2 w-32 h-44 origin-bottom flex items-center justify-center"
            >
              <div className="absolute inset-0 rounded-full bg-gradient-to-t from-emerald-500/55 via-emerald-300/30 to-transparent blur-md" />
              <span className="font-naruto text-4xl text-emerald-300 drop-shadow-[0_0_12px_#34d399]">
                + + +
              </span>
            </motion.div>
          )}

          {/* 8. CHARGE CHAKRA: Expanding Blue-Gold Chakra Pillar */}
          {event.vfx === 'charge' && (
            <motion.div
              initial={{ left: selfX, bottom: 20, opacity: 0.2, scaleY: 0.4 }}
              animate={{ opacity: [0.2, 0.95, 0], scaleY: [0.5, 1.3, 1.4] }}
              transition={{ duration: 0.6 }}
              className="absolute -translate-x-1/2 w-32 h-48 origin-bottom rounded-full bg-gradient-to-t from-cyan-400/70 via-sky-300/35 to-transparent blur-md"
            />
          )}

          {/* CENTER FLOATING ANIME CALLOUT (Move Name + Damage / Heal / Status Effect!) */}
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.78 }}
            animate={{ opacity: 1, y: -4, scale: 1 }}
            transition={{ duration: 0.24 }}
            className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
          >
            <span className="bg-black/82 border border-amber-400/65 px-3 py-0.5 font-mono text-[11px] font-black uppercase tracking-widest text-amber-300 shadow-lg">
              {event.moveName}
            </span>

            <div className="mt-1 flex items-center gap-2">
              {event.wasStunned && (
                <span className="font-naruto text-4xl sm:text-5xl text-yellow-300 drop-shadow-[0_3px_0_#000]">
                  STUNNED!!
                </span>
              )}
              {event.isDodged && (
                <span className="font-naruto text-4xl sm:text-5xl text-emerald-300 drop-shadow-[0_3px_0_#000]">
                  DODGE!!
                </span>
              )}
              {event.damage > 0 && (
                <span
                  className={`font-naruto drop-shadow-[0_4px_0_#000] ${
                    event.isCrit ? 'text-6xl text-amber-300' : 'text-5xl text-red-400'
                  }`}
                >
                  -{event.damage}
                  {event.isCrit ? ' CRIT!!' : ''}
                </span>
              )}
              {event.healedHp > 0 && (
                <span className="font-naruto text-4xl text-emerald-400 drop-shadow-[0_3px_0_#000]">
                  +{event.healedHp} HP
                </span>
              )}
              {event.restoredCp > 0 && event.damage === 0 && (
                <span className="font-naruto text-4xl text-cyan-300 drop-shadow-[0_3px_0_#000]">
                  +{event.restoredCp} CP
                </span>
              )}
            </div>

            {event.statusApplied && (
              <span
                className={`mt-1.5 border px-2.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-md ${
                  STATUS_CALLOUT[event.statusApplied].cls
                }`}
              >
                {STATUS_CALLOUT[event.statusApplied].label}
              </span>
            )}

            {event.dotDamage > 0 && (
              <span className="mt-1 font-mono text-[10px] font-black text-orange-300 bg-black/75 border border-orange-500/40 px-2 py-0.5">
                BURN/BLEED -{event.dotDamage} HP
              </span>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
