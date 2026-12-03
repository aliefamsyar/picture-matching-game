import { AnimatePresence, motion } from 'framer-motion'
import { Flame, Heart, Shield, Sparkles, Swords, Wind, Zap } from 'lucide-react'
import { memo, useEffect } from 'react'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import type { ShinobiAvatarId } from '../../../types/game'
import { SAGA_ELEMENTS, SAGA_JUTSU_BY_ID } from '../data/sagaData'
import type { SagaElement, SagaFighter, SagaStatus, SagaTurnEvent } from '../types/saga'

interface SagaBattleStageProps {
  leftFighter: SagaFighter
  rightFighter: SagaFighter
  activePlayerId: string | null
  myPlayerId: string
  turnNumber: number
  arenaTheme?: 'forest' | 'mist' | 'shrine' | 'storm'
  lastEvent: SagaTurnEvent | null
  busy?: boolean
  onSelectMove: (moveId: string) => void
  overlay?: React.ReactNode
}

const AVATAR_PALETTE: Record<ShinobiAvatarId, { hair: string; outfit: string; scarf: string }> = {
  naruto: { hair: '#facc15', outfit: '#f97316', scarf: '#ef4444' },
  sasuke: { hair: '#1e1b4b', outfit: '#312e81', scarf: '#6366f1' },
  jiraiya: { hair: '#f1f5f9', outfit: '#b91c1c', scarf: '#f59e0b' },
  kakashi: { hair: '#cbd5e1', outfit: '#15803d', scarf: '#334155' },
  itachi: { hair: '#0f172a', outfit: '#18181b', scarf: '#dc2626' },
  sakura: { hair: '#f472b6', outfit: '#be123c', scarf: '#fda4af' },
}

const ARENA_BG: Record<NonNullable<SagaBattleStageProps['arenaTheme']>, string> = {
  forest: 'from-[#0b2520] via-[#13382c] to-[#1a1814]',
  mist: 'from-[#0d1f33] via-[#16344a] to-[#141720]',
  shrine: 'from-[#240a16] via-[#3c1120] to-[#140c14]',
  storm: 'from-[#0e1029] via-[#1d1c44] to-[#101018]',
}

function StatusPill({ status }: { status: SagaStatus }) {
  const styles: Record<SagaStatus['type'], { label: string; cls: string }> = {
    burn: { label: `BURN ${status.turns}`, cls: 'bg-orange-600 text-white' },
    bleed: { label: `BLEED ${status.turns}`, cls: 'bg-rose-700 text-white' },
    stun: { label: `STUN ${status.turns}`, cls: 'bg-yellow-400 text-slate-950' },
    shield: { label: `WALL ${status.turns}`, cls: 'bg-amber-500 text-slate-950' },
    dodge: { label: `EVADE`, cls: 'bg-emerald-400 text-slate-950' },
    atkUp: { label: `ATK+ ${status.turns}`, cls: 'bg-cyan-400 text-slate-950' },
    atkDown: { label: `ATK- ${status.turns}`, cls: 'bg-blue-700 text-white' },
  }
  const s = styles[status.type]
  return (
    <span className={`px-1.5 py-0.5 font-mono text-[9px] font-black uppercase ${s.cls}`}>
      {s.label}
    </span>
  )
}

function NinjaSprite({
  fighter,
  facing,
  isAttacking,
  isHit,
  isCharging,
}: {
  fighter: SagaFighter
  facing: 'right' | 'left'
  isAttacking: boolean
  isHit: boolean
  isCharging: boolean
}) {
  const pal = AVATAR_PALETTE[fighter.avatar]
  const elHex = SAGA_ELEMENTS[fighter.primaryElement].hex
  const isKo = fighter.hp <= 0
  const hasShield = fighter.statuses.some((s) => s.type === 'shield')
  const hasDodge = fighter.statuses.some((s) => s.type === 'dodge')

  const dashX = isAttacking ? (facing === 'right' ? 120 : -120) : isHit ? (facing === 'right' ? -18 : 18) : 0

  return (
    <motion.div
      animate={{
        x: dashX,
        y: isKo ? 28 : [0, -5, 0],
        rotate: isKo ? (facing === 'right' ? -72 : 72) : isHit ? (facing === 'right' ? -10 : 10) : 0,
        opacity: isKo ? 0.5 : hasDodge ? 0.72 : 1,
      }}
      transition={
        isAttacking || isHit
          ? { type: 'spring', stiffness: 420, damping: 20 }
          : { y: { duration: 1.9, repeat: Infinity, ease: 'easeInOut' } }
      }
      className="relative flex flex-col items-center select-none"
    >
      {/* Chakra Charge Pillar */}
      {isCharging && (
        <motion.div
          initial={{ opacity: 0, scaleY: 0.4 }}
          animate={{ opacity: [0.3, 0.9, 0.2], scaleY: [0.8, 1.15, 0.95] }}
          transition={{ duration: 0.55 }}
          className="pointer-events-none absolute -inset-x-6 -top-16 bottom-0 rounded-full bg-gradient-to-t from-cyan-400/60 via-sky-300/35 to-transparent blur-md"
        />
      )}

      {/* Earth Shield Aura */}
      {hasShield && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full border-2 border-amber-400/80 bg-amber-400/15 shadow-[0_0_20px_rgba(251,191,36,0.45)]"
        />
      )}

      {/* Subtle Elemental Ground Chakra Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 h-5 w-24 rounded-full blur-md opacity-60"
        style={{ background: elHex }}
      />

      {/* Stylized 2D Ninja Saga Anime Sprite */}
      <svg
        viewBox="0 0 120 136"
        className={`w-28 h-32 sm:w-36 sm:h-40 drop-shadow-[0_10px_14px_rgba(0,0,0,0.6)] ${
          facing === 'left' ? '-scale-x-100' : ''
        }`}
      >
        {/* Flowing Shinobi Scarf */}
        <path
          d="M46 56 Q22 50 10 66 Q24 72 44 64 Z"
          fill={pal.scarf}
          stroke="#0f172a"
          strokeWidth="2.5"
        />
        {/* Back Leg */}
        <path d="M54 92 L42 126 L53 128 L64 96 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="2.5" />
        {/* Front Leg */}
        <path d="M64 92 L78 124 L89 122 L74 92 Z" fill="#0f172a" stroke="#0f172a" strokeWidth="2.5" />
        {/* Ninja Tunic / Torso */}
        <path
          d="M44 54 L76 54 L80 96 L44 96 Z"
          fill={pal.outfit}
          stroke="#0f172a"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Flak Vest Collar & Sash */}
        <path d="M46 54 L74 54 L68 74 L52 74 Z" fill="#1e293b" opacity="0.55" />
        <rect x="44" y="83" width="36" height="8" fill={pal.scarf} stroke="#0f172a" strokeWidth="2" />
        {/* Katana Blade + Arm */}
        <path
          d="M72 68 L114 42 L117 47 L75 75 Z"
          fill="#e2e8f0"
          stroke="#0f172a"
          strokeWidth="2.2"
        />
        <line x1="74" y1="71" x2="113" y2="45" stroke={elHex} strokeWidth="2" opacity="0.85" />
        <circle cx="72" cy="72" r="7" fill="#fde68a" stroke="#0f172a" strokeWidth="2.4" />
        {/* Head */}
        <circle cx="60" cy="36" r="19" fill="#fde68a" stroke="#0f172a" strokeWidth="2.8" />
        {/* Spiky Anime Hair */}
        <path
          d="M40 32 L36 16 L49 20 L57 6 L66 19 L80 12 L76 26 L86 28 L78 36 C74 25 48 25 40 32 Z"
          fill={pal.hair}
          stroke="#0f172a"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Konoha Forehead Protector */}
        <rect x="42" y="25" width="36" height="7" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
        <rect x="52" y="26" width="18" height="5" rx="1" fill="#cbd5e1" />
        {/* Sharp Anime Eyes */}
        <path d="M56 38 L63 37 L61 41 Z" fill="#0f172a" />
        <path d="M68 37 L75 38 L70 41 Z" fill="#0f172a" />
        {/* Determination Smirk */}
        <path d="M60 47 Q66 49 70 46" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </motion.div>
  )
}

export const SagaBattleStage = memo(function SagaBattleStage({
  leftFighter,
  rightFighter,
  activePlayerId,
  myPlayerId,
  turnNumber,
  arenaTheme = 'forest',
  lastEvent,
  busy = false,
  onSelectMove,
  overlay,
}: SagaBattleStageProps) {
  const isMyTurn = activePlayerId === myPlayerId && !busy && leftFighter.hp > 0 && rightFighter.hp > 0
  const myFighter = leftFighter.id === myPlayerId ? leftFighter : rightFighter

  const actorIsLeft = lastEvent?.actorId === leftFighter.id
  const actorIsRight = lastEvent?.actorId === rightFighter.id
  const targetIsLeft = lastEvent?.targetId === leftFighter.id && (lastEvent?.damage ?? 0) > 0
  const targetIsRight = lastEvent?.targetId === rightFighter.id && (lastEvent?.damage ?? 0) > 0

  // Keyboard shortcuts: Q = Attack, W = Charge, E = Heal, 1-4 = Equipped Jutsu
  useEffect(() => {
    if (!isMyTurn) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const k = e.key.toLowerCase()
      if (k === 'q') onSelectMove('attack')
      else if (k === 'w') onSelectMove('charge')
      else if (k === 'e' && myFighter.healScrolls > 0) onSelectMove('heal')
      else if (k >= '1' && k <= '4') {
        const skillId = myFighter.skills[Number(k) - 1]
        if (skillId) {
          const jutsu = SAGA_JUTSU_BY_ID[skillId]
          const cd = myFighter.cooldowns[skillId] ?? 0
          if (jutsu && myFighter.cp >= jutsu.cpCost && cd <= 0) {
            onSelectMove(skillId)
          }
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isMyTurn, myFighter, onSelectMove])

  return (
    <div className="space-y-3">
      {/* Classic Ninja Saga Top Fighter HUD */}
      <div className="grid grid-cols-11 gap-2 items-center border-2 border-slate-950 dark:border-amber-400/35 bg-white/92 dark:bg-[#130d1e]/92 backdrop-blur-md p-3">
        <div className="col-span-5">
          <FighterBar fighter={leftFighter} align="left" active={activePlayerId === leftFighter.id} />
        </div>

        <div className="col-span-1 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-[9px] font-black text-slate-400">T{turnNumber}</span>
          <span
            className={`mt-0.5 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase ${
              isMyTurn ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {activePlayerId === myPlayerId ? 'YOU' : 'VS'}
          </span>
        </div>

        <div className="col-span-5">
          <FighterBar fighter={rightFighter} align="right" active={activePlayerId === rightFighter.id} />
        </div>
      </div>

      {/* Side-View 2D Anime Battle Stage */}
      <div
        className={`relative w-full h-[310px] sm:h-[360px] overflow-hidden border-2 border-slate-950 dark:border-amber-400/35 bg-gradient-to-b ${ARENA_BG[arenaTheme]} select-none`}
      >
        {/* Moon & Japanese Torii Silhouette */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-6 left-1/2 -translate-x-1/2 h-24 w-24 rounded-full blur-[1px] ${
            arenaTheme === 'shrine'
              ? 'bg-gradient-to-br from-red-400 to-red-700 shadow-[0_0_50px_rgba(239,68,68,0.6)]'
              : 'bg-gradient-to-br from-amber-100 to-amber-300/75 shadow-[0_0_45px_rgba(253,230,138,0.45)]'
          }`}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 900 180"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-16 left-0 w-full h-32 text-black/35"
        >
          <path d="M0 180 L0 110 L90 70 L180 120 L290 60 L410 115 L520 55 L640 110 L760 65 L900 115 L900 180 Z" fill="currentColor" />
          {/* Center Torii Gate */}
          <path d="M395 62 Q450 52 505 62 L500 72 Q450 64 400 72 Z" fill="currentColor" />
          <rect x="415" y="72" width="10" height="70" fill="currentColor" />
          <rect x="475" y="72" width="10" height="70" fill="currentColor" />
          <rect x="408" y="84" width="84" height="7" fill="currentColor" />
        </svg>

        {/* Battle Arena Ground Plane */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-black/75 via-black/45 to-transparent border-t border-white/10"
        />

        {/* Turn Status Banner */}
        <div className="pointer-events-none absolute top-3 inset-x-0 flex justify-center z-10">
          <span
            className={`px-3 py-0.5 font-mono text-[10px] font-black uppercase tracking-[0.2em] border ${
              isMyTurn
                ? 'border-amber-300 bg-amber-400/90 text-slate-950'
                : 'border-white/20 bg-black/65 text-slate-200'
            }`}
          >
            {isMyTurn ? 'YOUR TURN — PICK JUTSU' : `${activePlayerId === rightFighter.id ? rightFighter.name : leftFighter.name}'S TURN`}
          </span>
        </div>

        {/* Fighters Row */}
        <div className="relative z-10 h-full flex items-end justify-between px-6 sm:px-20 pb-8">
          <NinjaSprite
            key={`L-${leftFighter.id}-${lastEvent?.id ?? '0'}`}
            fighter={leftFighter}
            facing="right"
            isAttacking={actorIsLeft && (lastEvent?.damage ?? 0) > 0}
            isHit={targetIsLeft}
            isCharging={actorIsLeft && (lastEvent?.vfx === 'charge' || lastEvent?.vfx === 'heal')}
          />

          <NinjaSprite
            key={`R-${rightFighter.id}-${lastEvent?.id ?? '0'}`}
            fighter={rightFighter}
            facing="left"
            isAttacking={actorIsRight && (lastEvent?.damage ?? 0) > 0}
            isHit={targetIsRight}
            isCharging={actorIsRight && (lastEvent?.vfx === 'charge' || lastEvent?.vfx === 'heal')}
          />
        </div>

        {/* Elemental Jutsu VFX & Floating Comic Damage Callout */}
        <AnimatePresence mode="wait">
          {lastEvent && (
            <motion.div
              key={lastEvent.id}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center"
            >
              {/* Elemental Impact Ring */}
              {lastEvent.vfx !== 'charge' && lastEvent.vfx !== 'stun' && (
                <motion.div
                  initial={{ scale: 0.3, opacity: 0.95 }}
                  animate={{ scale: 2.1, opacity: 0 }}
                  transition={{ duration: 0.55 }}
                  className={`absolute h-28 w-28 rounded-full border-4 ${
                    lastEvent.vfx === 'fire'
                      ? 'border-orange-500 bg-orange-500/30'
                      : lastEvent.vfx === 'lightning'
                        ? 'border-cyan-300 bg-cyan-400/30'
                        : lastEvent.vfx === 'wind'
                          ? 'border-emerald-300 bg-emerald-400/25'
                          : lastEvent.vfx === 'water'
                            ? 'border-blue-400 bg-blue-500/25'
                            : lastEvent.vfx === 'heal'
                              ? 'border-emerald-400 bg-emerald-400/30'
                              : 'border-amber-300 bg-amber-400/25'
                  }`}
                />
              )}

              {/* Move Name Ribbon */}
              <span className="bg-black/80 border border-amber-400/60 px-3 py-0.5 font-mono text-[11px] font-black uppercase tracking-widest text-amber-300">
                {lastEvent.moveName}
              </span>

              {/* Floating Damage / Effect Value */}
              <div className="mt-1 flex items-center gap-2">
                {lastEvent.wasStunned && (
                  <span className="font-naruto text-4xl text-yellow-300 drop-shadow-[0_3px_0_#000]">
                    STUNNED!!
                  </span>
                )}
                {lastEvent.isDodged && (
                  <span className="font-naruto text-4xl text-emerald-300 drop-shadow-[0_3px_0_#000]">
                    DODGE!!
                  </span>
                )}
                {lastEvent.damage > 0 && (
                  <span
                    className={`font-naruto drop-shadow-[0_4px_0_#000] ${
                      lastEvent.isCrit ? 'text-6xl text-amber-300' : 'text-5xl text-red-400'
                    }`}
                  >
                    -{lastEvent.damage}
                    {lastEvent.isCrit ? ' CRIT!!' : ''}
                  </span>
                )}
                {lastEvent.healedHp > 0 && (
                  <span className="font-naruto text-4xl text-emerald-400 drop-shadow-[0_3px_0_#000]">
                    +{lastEvent.healedHp} HP
                  </span>
                )}
                {lastEvent.restoredCp > 0 && lastEvent.damage === 0 && (
                  <span className="font-naruto text-4xl text-cyan-300 drop-shadow-[0_3px_0_#000]">
                    +{lastEvent.restoredCp} CP
                  </span>
                )}
              </div>

              {lastEvent.dotDamage > 0 && (
                <span className="mt-1 font-mono text-[11px] font-black text-orange-400 bg-black/70 px-2 py-0.5">
                  BURN/BLEED -{lastEvent.dotDamage}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Victory / Waiting Overlay */}
        {overlay}
      </div>

      {/* Classic Ninja Saga Bottom Action & Jutsu Bar */}
      <div className="border-2 border-slate-950 dark:border-amber-400/35 bg-white/92 dark:bg-[#130d1e]/92 backdrop-blur-md p-3 space-y-2.5">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={!isMyTurn}
            onClick={() => onSelectMove('attack')}
            className="flex items-center justify-center gap-2 border-2 border-slate-950 dark:border-orange-400/60 bg-gradient-to-r from-orange-500 to-red-600 hover:brightness-110 text-white py-2.5 px-3 font-naruto text-xl tracking-wider cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Swords className="h-4 w-4" />
            <span>STRIKE [Q]</span>
          </button>

          <button
            type="button"
            disabled={!isMyTurn}
            onClick={() => onSelectMove('charge')}
            className="flex items-center justify-center gap-2 border-2 border-slate-950 dark:border-cyan-400/60 bg-gradient-to-r from-sky-500 to-cyan-400 hover:brightness-105 text-slate-950 py-2.5 px-3 font-naruto text-xl tracking-wider cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Zap className="h-4 w-4" />
            <span>CHARGE [W]</span>
          </button>

          <button
            type="button"
            disabled={!isMyTurn || myFighter.healScrolls <= 0}
            onClick={() => onSelectMove('heal')}
            className="flex items-center justify-center gap-2 border-2 border-slate-950 dark:border-emerald-400/60 bg-emerald-500 hover:brightness-105 text-slate-950 py-2.5 px-3 font-naruto text-xl tracking-wider cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Heart className="h-4 w-4" />
            <span>SCROLL ({myFighter.healScrolls}) [E]</span>
          </button>
        </div>

        {/* 4 Equipped Elemental Jutsu Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {myFighter.skills.map((skillId, idx) => {
            const jutsu = SAGA_JUTSU_BY_ID[skillId]
            if (!jutsu) return null
            const cd = myFighter.cooldowns[skillId] ?? 0
            const hasCp = myFighter.cp >= jutsu.cpCost
            const ready = isMyTurn && hasCp && cd <= 0
            const el = SAGA_ELEMENTS[jutsu.element]

            return (
              <button
                key={skillId}
                type="button"
                disabled={!ready}
                onClick={() => onSelectMove(skillId)}
                className={`relative text-left border-2 p-2.5 transition-all cursor-pointer disabled:cursor-not-allowed ${
                  ready
                    ? 'border-slate-950 dark:border-white/25 bg-slate-900/[0.04] dark:bg-white/[0.06] hover:border-amber-400 hover:-translate-y-0.5'
                    : 'border-slate-900/15 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.02] opacity-45'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`font-mono text-[10px] font-black px-1.5 py-0.5 border ${el.badgeClass}`}>
                    [{idx + 1}] {el.jp}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-black ${
                      cd > 0 ? 'text-red-500' : hasCp ? 'text-cyan-600 dark:text-cyan-300' : 'text-red-400'
                    }`}
                  >
                    {cd > 0 ? `CD ${cd}` : `${jutsu.cpCost} CP`}
                  </span>
                </div>
                <p className="font-naruto text-xl text-slate-950 dark:text-white leading-tight mt-1.5 truncate">
                  {jutsu.name}
                </p>
                <div className="flex items-center gap-1 mt-0.5 font-mono text-[9px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  <ElementIcon element={jutsu.element} />
                  <span>
                    {jutsu.powerMultiplier > 0 ? `${Math.round(jutsu.powerMultiplier * 100)}%` : ''}
                    {jutsu.applyEnemy ? ` · ${jutsu.applyEnemy.type}` : ''}
                    {jutsu.applySelf ? ` · ${jutsu.applySelf.type}` : ''}
                    {jutsu.healPct ? ` +${Math.round(jutsu.healPct * 100)}% HP` : ''}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
})

function ElementIcon({ element }: { element: SagaElement }) {
  if (element === 'fire') return <Flame className="h-3 w-3 text-orange-500" />
  if (element === 'lightning') return <Zap className="h-3 w-3 text-cyan-400" />
  if (element === 'wind') return <Wind className="h-3 w-3 text-emerald-400" />
  if (element === 'earth') return <Shield className="h-3 w-3 text-amber-500" />
  return <Sparkles className="h-3 w-3 text-blue-400" />
}

function FighterBar({
  fighter,
  align,
  active,
}: {
  fighter: SagaFighter
  align: 'left' | 'right'
  active: boolean
}) {
  const hpPct = Math.max(0, Math.min(100, (fighter.hp / Math.max(1, fighter.maxHp)) * 100))
  const cpPct = Math.max(0, Math.min(100, (fighter.cp / Math.max(1, fighter.maxCp)) * 100))
  const el = SAGA_ELEMENTS[fighter.primaryElement]
  const isRight = align === 'right'

  return (
    <div className={`space-y-1.5 ${isRight ? 'text-right' : 'text-left'}`}>
      <div className={`flex items-center gap-2 ${isRight ? 'flex-row-reverse' : ''}`}>
        <div
          className={`shrink-0 ${active ? 'ring-2 ring-amber-400' : ''}`}
        >
          <ShinobiAvatar avatar={fighter.avatar} size="sm" sharp />
        </div>
        <div className="min-w-0 flex-1">
          <div className={`flex items-center gap-1.5 ${isRight ? 'justify-end' : ''}`}>
            <span className="font-naruto text-xl text-slate-950 dark:text-white leading-none truncate">
              {fighter.name}
            </span>
            <span className="font-mono text-[10px] font-black text-amber-600 dark:text-amber-300">
              LV.{fighter.level}
            </span>
            <span className={`hidden sm:inline font-mono text-[9px] font-black px-1 border ${el.badgeClass}`}>
              {el.jp}
            </span>
          </div>
          {fighter.statuses.length > 0 && (
            <div className={`flex flex-wrap gap-1 mt-1 ${isRight ? 'justify-end' : ''}`}>
              {fighter.statuses.map((s) => (
                <StatusPill key={s.type} status={s} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* HP Bar */}
      <div className="space-y-0.5">
        <div className="h-3 w-full bg-slate-900/15 dark:bg-white/10 overflow-hidden border border-slate-950/30 dark:border-white/15">
          <div
            className={`h-full transition-all duration-300 ${
              hpPct > 45 ? 'bg-gradient-to-r from-emerald-500 to-green-400' : hpPct > 22 ? 'bg-amber-400' : 'bg-red-600'
            }`}
            style={{ width: `${hpPct}%`, marginLeft: isRight ? 'auto' : undefined }}
          />
        </div>
        <div className="flex justify-between font-mono text-[9px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
          <span>HP {fighter.hp}/{fighter.maxHp}</span>
          <span className="text-sky-600 dark:text-cyan-300">CP {fighter.cp}/{fighter.maxCp}</span>
        </div>
        {/* CP Bar */}
        <div className="h-1.5 w-full bg-slate-900/15 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-300"
            style={{ width: `${cpPct}%`, marginLeft: isRight ? 'auto' : undefined }}
          />
        </div>
      </div>
    </div>
  )
}
