import { motion } from 'framer-motion'
import { Flame, Heart, Shield, Sparkles, Swords, Wind, Zap } from 'lucide-react'
import { memo, useEffect } from 'react'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import type { ShinobiAvatarId } from '../../../types/game'
import { SAGA_ELEMENTS, SAGA_JUTSU_BY_ID, SAGA_ULTIMATES } from '../data/sagaData'
import type { SagaElement, SagaFighter, SagaStatus, SagaTurnEvent } from '../types/saga'
import { SagaJutsuVfx } from './SagaJutsuVfx'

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

const AVATAR_PALETTE: Record<
  ShinobiAvatarId,
  { hair: string; outfit: string; accent: string; scarf: string; eye: string }
> = {
  naruto: { hair: '#facc15', outfit: '#f97316', accent: '#111827', scarf: '#dc2626', eye: '#0284c7' },
  sasuke: { hair: '#0f172a', outfit: '#e2e8f0', accent: '#4c1d95', scarf: '#7c3aed', eye: '#dc2626' },
  jiraiya: { hair: '#f8fafc', outfit: '#991b1b', accent: '#166534', scarf: '#f59e0b', eye: '#0f172a' },
  kakashi: { hair: '#e2e8f0', outfit: '#15803d', accent: '#1e293b', scarf: '#334155', eye: '#dc2626' },
  itachi: { hair: '#09090b', outfit: '#18181b', accent: '#dc2626', scarf: '#b91c1c', eye: '#ef4444' },
  sakura: { hair: '#f472b6', outfit: '#be123c', accent: '#1e1b4b', scarf: '#fda4af', eye: '#10b981' },
}

const ARENA_BG: Record<NonNullable<SagaBattleStageProps['arenaTheme']>, string> = {
  forest: 'from-[#092420] via-[#133b2e] to-[#171612]',
  mist: 'from-[#0b1c30] via-[#15354e] to-[#121620]',
  shrine: 'from-[#230815] via-[#401020] to-[#130a14]',
  storm: 'from-[#0c0e28] via-[#1d1c48] to-[#0e0f18]',
}

function StatusPill({ status }: { status: SagaStatus }) {
  const styles: Record<SagaStatus['type'], { label: string; cls: string }> = {
    burn: { label: `🔥 BURN ${status.turns}`, cls: 'bg-orange-600 text-white' },
    bleed: { label: `🩸 BLEED ${status.turns}`, cls: 'bg-rose-700 text-white' },
    stun: { label: `⚡ STUN ${status.turns}`, cls: 'bg-yellow-400 text-slate-950' },
    shield: { label: `🛡️ WALL ${status.turns}`, cls: 'bg-amber-500 text-slate-950' },
    dodge: { label: `💨 EVADE`, cls: 'bg-emerald-400 text-slate-950' },
    atkUp: { label: `⚔️ ATK+ ${status.turns}`, cls: 'bg-cyan-400 text-slate-950' },
    atkDown: { label: `💧 ATK- ${status.turns}`, cls: 'bg-blue-700 text-white' },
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
  const hasBurn = fighter.statuses.some((s) => s.type === 'burn' || s.type === 'bleed')
  const hasStun = fighter.statuses.some((s) => s.type === 'stun')
  const ougiReady = fighter.ougi >= 100 && !isKo

  const dashX = isAttacking ? (facing === 'right' ? 130 : -130) : isHit ? (facing === 'right' ? -22 : 22) : 0

  return (
    <motion.div
      animate={{
        x: dashX,
        y: isKo ? 30 : [0, -5, 0],
        rotate: isKo ? (facing === 'right' ? -72 : 72) : isHit ? (facing === 'right' ? -12 : 12) : 0,
        opacity: isKo ? 0.45 : hasDodge ? 0.68 : 1,
      }}
      transition={
        isAttacking || isHit
          ? { type: 'spring', stiffness: 430, damping: 18 }
          : { y: { duration: 1.85, repeat: Infinity, ease: 'easeInOut' } }
      }
      className="relative flex flex-col items-center select-none"
    >
      {/* Shippuden Awakening 100% Ougi Golden-Crimson Aura */}
      {ougiReady && (
        <motion.div
          animate={{ scale: [0.95, 1.12, 0.95], opacity: [0.55, 0.9, 0.55] }}
          transition={{ duration: 1.1, repeat: Infinity }}
          className="pointer-events-none absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.45),rgba(239,68,68,0.22),transparent_72%)] blur-md"
        />
      )}

      {/* Persistent Burn / Bleed Ember Flicker */}
      {hasBurn && !isKo && (
        <motion.div
          animate={{ y: [0, -14, 0], opacity: [0.4, 0.85, 0.4] }}
          transition={{ duration: 0.75, repeat: Infinity }}
          className="pointer-events-none absolute -inset-1 rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.4),transparent_70%)] blur-sm"
        />
      )}

      {/* Persistent Stun Electric Ring */}
      {hasStun && !isKo && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute -top-2 inset-x-4 h-7 rounded-full border-2 border-dashed border-yellow-300 shadow-[0_0_12px_#fde047]"
        />
      )}

      {/* Earth Wall Shield Aura */}
      {hasShield && !isKo && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full border-2 border-amber-400/85 bg-amber-400/15 shadow-[0_0_22px_rgba(251,191,36,0.5)]"
        />
      )}

      {/* Chakra Charge Glow */}
      {isCharging && (
        <div className="pointer-events-none absolute -inset-x-5 -top-12 bottom-0 rounded-full bg-gradient-to-t from-cyan-400/50 via-amber-300/25 to-transparent blur-md" />
      )}

      {/* Elemental Ground Chakra Shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 h-5 w-26 rounded-full blur-md opacity-65"
        style={{ background: ougiReady ? '#facc15' : elHex }}
      />

      {/* Character-Accurate Naruto Shippuden Anime Sprite */}
      <svg
        viewBox="0 0 130 144"
        className={`w-30 h-34 sm:w-40 sm:h-44 drop-shadow-[0_12px_16px_rgba(0,0,0,0.65)] ${
          facing === 'left' ? '-scale-x-100' : ''
        }`}
      >
        {/* Flowing Shinobi Scarf / Akatsuki High Collar */}
        <path
          d="M48 60 Q20 52 8 70 Q24 78 46 68 Z"
          fill={pal.scarf}
          stroke="#0f172a"
          strokeWidth="2.6"
        />
        {/* Legs */}
        <path d="M56 96 L42 132 L54 134 L66 100 Z" fill="#111827" stroke="#0f172a" strokeWidth="2.6" />
        <path d="M68 96 L84 130 L96 128 L78 96 Z" fill="#0f172a" stroke="#0f172a" strokeWidth="2.6" />

        {/* Torso / Shippuden Jacket or Akatsuki Cloak */}
        {fighter.avatar === 'itachi' ? (
          <>
            <path
              d="M42 54 L84 54 L92 122 L38 122 Z"
              fill="#111827"
              stroke="#0f172a"
              strokeWidth="2.8"
            />
            {/* Iconic Red Akatsuki Clouds on Cloak */}
            <ellipse cx="56" cy="84" rx="9" ry="5" fill="#dc2626" stroke="#f8fafc" strokeWidth="1" />
            <ellipse cx="75" cy="104" rx="8" ry="4.5" fill="#dc2626" stroke="#f8fafc" strokeWidth="1" />
          </>
        ) : (
          <>
            <path
              d="M46 56 L80 56 L84 100 L46 100 Z"
              fill={pal.outfit}
              stroke="#0f172a"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Shippuden Shoulder Yoke / Jacket Trim */}
            <path d="M46 56 L80 56 L74 74 L52 74 Z" fill={pal.accent} />
            {/* Waist Obi / Rope Sash (Sasuke purple rope!) */}
            <rect
              x="44"
              y="86"
              width="42"
              height="9"
              rx="3"
              fill={pal.scarf}
              stroke="#0f172a"
              strokeWidth="2.2"
            />
          </>
        )}

        {/* Elemental Chakra-Infused Chokuto / Katana */}
        <path
          d="M76 72 L124 40 L127 46 L79 79 Z"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="2.2"
        />
        <line
          x1="78"
          y1="75"
          x2="123"
          y2="43"
          stroke={ougiReady ? '#facc15' : elHex}
          strokeWidth="3.2"
          opacity="0.92"
        />
        <circle cx="75" cy="75" r="7.2" fill="#fde68a" stroke="#0f172a" strokeWidth="2.4" />

        {/* Head */}
        <circle cx="63" cy="38" r="20" fill="#fde68a" stroke="#0f172a" strokeWidth="2.8" />

        {/* Spiky Shippuden Hair */}
        <path
          d="M42 33 L36 14 L51 20 L60 4 L70 19 L86 10 L81 26 L92 29 L82 38 C78 26 50 26 42 33 Z"
          fill={pal.hair}
          stroke="#0f172a"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Konoha Forehead Protector Plate */}
        <rect x="44" y="25" width="38" height="7.5" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
        <rect x="54" y="26.5" width="19" height="5" rx="1" fill="#e2e8f0" />

        {/* Character-Specific Facial Markings */}
        {fighter.avatar === 'naruto' && (
          <g stroke="#92400e" strokeWidth="1.4" opacity="0.8">
            <line x1="52" y1="44" x2="57" y2="44" />
            <line x1="52" y1="47" x2="57" y2="47" />
            <line x1="72" y1="44" x2="77" y2="44" />
            <line x1="72" y1="47" x2="77" y2="47" />
          </g>
        )}
        {fighter.avatar === 'sakura' && (
          <polygon points="64,29 67,33 64,37 61,33" fill="#7c3aed" />
        )}
        {fighter.avatar === 'kakashi' && (
          <path d="M44 42 Q63 40 82 42 L80 56 Q63 60 46 56 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
        )}

        {/* Sharp Anime Eyes (Sharingan crimson on Sasuke/Itachi/Kakashi!) */}
        <ellipse cx="60" cy="40" rx="3.4" ry="2.2" fill={pal.eye} stroke="#0f172a" strokeWidth="1.2" />
        <ellipse cx="73" cy="40" rx="3.4" ry="2.2" fill={pal.eye} stroke="#0f172a" strokeWidth="1.2" />
        {fighter.avatar !== 'kakashi' && (
          <path d="M62 50 Q68 52 73 49" fill="none" stroke="#0f172a" strokeWidth="2.1" strokeLinecap="round" />
        )}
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
  const myUlt = SAGA_ULTIMATES[myFighter.primaryElement]
  const canCastUltimate = isMyTurn && myFighter.ougi >= 100

  const actorIsLeft = lastEvent?.actorId === leftFighter.id
  const actorIsRight = lastEvent?.actorId === rightFighter.id
  const targetIsLeft = lastEvent?.targetId === leftFighter.id && (lastEvent?.damage ?? 0) > 0
  const targetIsRight = lastEvent?.targetId === rightFighter.id && (lastEvent?.damage ?? 0) > 0
  const casterFighter = actorIsLeft ? leftFighter : rightFighter
  const shouldShake = Boolean(lastEvent && (lastEvent.isCrit || lastEvent.isUltimate || lastEvent.damage >= 55))

  // Keyboard shortcuts: Q=Strike, W=Charge, E=Scroll, R=Secret Ougi, 1-4=Jutsu
  useEffect(() => {
    if (!isMyTurn) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const k = e.key.toLowerCase()
      if (k === 'q') onSelectMove('attack')
      else if (k === 'w') onSelectMove('charge')
      else if (k === 'e' && myFighter.healScrolls > 0) onSelectMove('heal')
      else if (k === 'r' && myFighter.ougi >= 100) onSelectMove('ultimate')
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
      {/* Shippuden Top Fighter HUD (HP + CP + OUGI Gauge) */}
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

      {/* Naruto Shippuden Animated 2D Battle Stage with Impact Screen Shake */}
      <motion.div
        key={shouldShake ? `shake-${lastEvent?.id}` : 'stage-idle'}
        animate={shouldShake ? { x: [0, -8, 8, -5, 5, 0], y: [0, 3, -3, 2, 0] } : { x: 0, y: 0 }}
        transition={{ duration: 0.32 }}
        className={`relative w-full h-[330px] sm:h-[380px] overflow-hidden border-2 border-slate-950 dark:border-amber-400/40 bg-gradient-to-b ${ARENA_BG[arenaTheme]} select-none`}
      >
        {/* Crimson Mugen Tsukuyomi Moon / Golden Sun */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 h-26 w-26 rounded-full ${
            arenaTheme === 'shrine' || arenaTheme === 'storm'
              ? 'bg-gradient-to-br from-red-400 via-red-600 to-red-900 shadow-[0_0_60px_rgba(239,68,68,0.65)]'
              : 'bg-gradient-to-br from-amber-100 to-amber-300/80 shadow-[0_0_50px_rgba(253,230,138,0.5)]'
          }`}
        />

        {/* Valley of the End / Konoha Cliff & Torii Silhouette */}
        <svg
          aria-hidden="true"
          viewBox="0 0 900 200"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-16 left-0 w-full h-36 text-black/40"
        >
          {/* Twin Valley Cliffs */}
          <path d="M0 200 L0 65 L140 80 L210 140 L310 140 L310 200 Z" fill="currentColor" />
          <path d="M900 200 L900 65 L760 80 L690 140 L590 140 L590 200 Z" fill="currentColor" />
          {/* Waterfall Mist Center */}
          <rect x="370" y="100" width="160" height="100" fill="rgba(186,230,253,0.08)" />
          {/* Iconic Torii Gate */}
          <path d="M395 62 Q450 50 505 62 L500 72 Q450 64 400 72 Z" fill="currentColor" />
          <rect x="415" y="72" width="10" height="72" fill="currentColor" />
          <rect x="475" y="72" width="10" height="72" fill="currentColor" />
          <rect x="408" y="85" width="84" height="7" fill="currentColor" />
        </svg>

        {/* Battle Arena Ground Plane */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-black/80 via-black/45 to-transparent border-t border-white/15"
        />

        {/* Turn Status Banner */}
        <div className="pointer-events-none absolute top-2.5 inset-x-0 flex justify-center z-10">
          <span
            className={`px-3 py-0.5 font-mono text-[10px] font-black uppercase tracking-[0.2em] border ${
              isMyTurn
                ? 'border-amber-300 bg-amber-400/95 text-slate-950'
                : 'border-white/20 bg-black/70 text-slate-200'
            }`}
          >
            {isMyTurn
              ? canCastUltimate
                ? '⚡ SECRET OUGI READY — PRESS [R]!!'
                : 'YOUR TURN — PICK JUTSU'
              : `${activePlayerId === rightFighter.id ? rightFighter.name : leftFighter.name}'S TURN`}
          </span>
        </div>

        {/* Fighters Row */}
        <div className="relative z-10 h-full flex items-end justify-between px-5 sm:px-20 pb-8">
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

        {/* 60fps Canvas Elemental Jutsu VFX + Diagonal Shippuden Anime Cut-In */}
        <SagaJutsuVfx
          event={lastEvent}
          casterSide={actorIsLeft ? 'left' : 'right'}
          casterAvatar={casterFighter.avatar}
          casterName={casterFighter.name}
        />

        {/* Victory / Waiting Overlay */}
        {overlay}
      </motion.div>

      {/* Shippuden Action & Secret Ougi Bar */}
      <div className="border-2 border-slate-950 dark:border-amber-400/35 bg-white/92 dark:bg-[#130d1e]/92 backdrop-blur-md p-3 space-y-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            disabled={!isMyTurn}
            onClick={() => onSelectMove('attack')}
            className="flex items-center justify-center gap-1.5 border-2 border-slate-950 dark:border-orange-400/60 bg-gradient-to-r from-orange-500 to-red-600 hover:brightness-110 text-white py-2.5 px-2.5 font-naruto text-xl tracking-wider cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Swords className="h-4 w-4" />
            <span>STRIKE [Q]</span>
          </button>

          <button
            type="button"
            disabled={!isMyTurn}
            onClick={() => onSelectMove('charge')}
            className="flex items-center justify-center gap-1.5 border-2 border-slate-950 dark:border-cyan-400/60 bg-gradient-to-r from-sky-500 to-cyan-400 hover:brightness-105 text-slate-950 py-2.5 px-2.5 font-naruto text-xl tracking-wider cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Zap className="h-4 w-4" />
            <span>CHARGE [W]</span>
          </button>

          <button
            type="button"
            disabled={!isMyTurn || myFighter.healScrolls <= 0}
            onClick={() => onSelectMove('heal')}
            className="flex items-center justify-center gap-1.5 border-2 border-slate-950 dark:border-emerald-400/60 bg-emerald-500 hover:brightness-105 text-slate-950 py-2.5 px-2.5 font-naruto text-xl tracking-wider cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Heart className="h-4 w-4" />
            <span>SCROLL ({myFighter.healScrolls}) [E]</span>
          </button>

          <button
            type="button"
            disabled={!canCastUltimate}
            onClick={() => onSelectMove('ultimate')}
            title={myUlt.effectLabel}
            className={`flex items-center justify-center gap-1.5 border-2 py-2.5 px-2.5 font-naruto text-xl tracking-wider transition-all cursor-pointer disabled:cursor-not-allowed ${
              canCastUltimate
                ? 'border-amber-200 bg-gradient-to-r from-red-600 via-amber-400 to-orange-500 text-slate-950 shadow-[0_0_22px_rgba(251,191,36,0.8)] animate-pulse'
                : 'border-slate-900/20 dark:border-white/15 bg-slate-900/10 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400 opacity-60'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>{canCastUltimate ? `OUGI: ${myUlt.name.split(' ')[0]} [R]` : `OUGI ${myFighter.ougi}%`}</span>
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
                <div className="flex items-center gap-1 mt-1 font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300 leading-tight">
                  <ElementIcon element={jutsu.element} />
                  <span className="truncate">{jutsu.effectLabel}</span>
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
  const ougiPct = Math.max(0, Math.min(100, fighter.ougi ?? 0))
  const el = SAGA_ELEMENTS[fighter.primaryElement]
  const isRight = align === 'right'

  return (
    <div className={`space-y-1.5 ${isRight ? 'text-right' : 'text-left'}`}>
      <div className={`flex items-center gap-2 ${isRight ? 'flex-row-reverse' : ''}`}>
        <div className={`shrink-0 ${active ? 'ring-2 ring-amber-400' : ''}`}>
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

      {/* HP + CP + Secret Ougi Bars */}
      <div className="space-y-1">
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
          <span className={ougiPct >= 100 ? 'text-amber-400 font-black' : 'text-orange-500/80'}>
            秘 {ougiPct}%
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <div className="h-1.5 bg-slate-900/15 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-300"
              style={{ width: `${cpPct}%`, marginLeft: isRight ? 'auto' : undefined }}
            />
          </div>
          <div className="h-1.5 bg-slate-900/15 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                ougiPct >= 100
                  ? 'bg-gradient-to-r from-red-500 via-amber-300 to-orange-500'
                  : 'bg-gradient-to-r from-orange-500 to-amber-400'
              }`}
              style={{ width: `${ougiPct}%`, marginLeft: isRight ? 'auto' : undefined }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
