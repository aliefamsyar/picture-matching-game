import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { ShinobiAvatar } from '../../../components/ShinobiAvatar'
import type { ShinobiAvatarId } from '../../../types/game'
import { SAGA_ELEMENTS } from '../data/sagaData'
import type { SagaEffectType, SagaTurnEvent } from '../types/saga'

interface SagaJutsuVfxProps {
  event: SagaTurnEvent | null
  casterSide: 'left' | 'right'
  casterAvatar: ShinobiAvatarId
  casterName: string
}

const STATUS_CALLOUT: Record<SagaEffectType, { label: string; cls: string }> = {
  burn: { label: '🔥 BURN APPLIED (2T)', cls: 'bg-orange-600 text-white border-amber-300' },
  bleed: { label: '🩸 BLEED APPLIED (2T)', cls: 'bg-rose-700 text-white border-rose-300' },
  stun: { label: '⚡ STUNNED (SKIP 1T)', cls: 'bg-yellow-400 text-slate-950 border-white' },
  shield: { label: '🛡️ EARTH WALL (-50% DMG)', cls: 'bg-amber-500 text-slate-950 border-amber-200' },
  dodge: { label: '💨 SHUNSHIN EVADE + ATK+', cls: 'bg-emerald-400 text-slate-950 border-white' },
  atkUp: { label: '⚔️ ATK BOOSTED!', cls: 'bg-cyan-400 text-slate-950 border-white' },
  atkDown: { label: '💧 ENEMY ATK -25%', cls: 'bg-blue-600 text-white border-sky-300' },
}

interface BurstParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  life: number
  maxLife: number
  color: string
  stroke?: string
}

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  jitter: number,
  colorOuter: string,
  colorCore: string,
  width: number,
) {
  const segs = 10
  const pts: [number, number][] = [[x1, y1]]
  for (let i = 1; i < segs; i++) {
    const f = i / segs
    const px = x1 + (x2 - x1) * f + (Math.random() - 0.5) * jitter
    const py = y1 + (y2 - y1) * f + (Math.random() - 0.5) * jitter
    pts.push([px, py])
  }
  pts.push([x2, y2])

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.shadowColor = colorOuter
  ctx.shadowBlur = 18
  ctx.strokeStyle = colorOuter
  ctx.lineWidth = width
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  ctx.stroke()

  ctx.shadowBlur = 6
  ctx.strokeStyle = colorCore
  ctx.lineWidth = Math.max(2, width * 0.42)
  ctx.stroke()
  ctx.restore()
}

export function SagaJutsuVfx({
  event,
  casterSide,
  casterAvatar,
  casterName,
}: SagaJutsuVfxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Dedicated 60fps Naruto Shippuden Canvas Particle & Beam VFX (runs ONLY during burst, 0% idle CPU)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !event) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const W = Math.max(320, Math.round(rect.width || 720))
    const H = Math.max(240, Math.round(rect.height || 340))
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)

    const fromLeft = casterSide === 'left'
    const sx = W * (fromLeft ? 0.22 : 0.78)
    const sy = H * 0.58
    const tx = W * (fromLeft ? 0.78 : 0.22)
    const ty = H * 0.56
    const dir = fromLeft ? 1 : -1

    const mode = event.vfx === 'ultimate' ? event.element : event.vfx
    const isUlt = event.isUltimate
    const durationMs = isUlt ? 1120 : 840
    const startTs = performance.now()
    const particles: BurstParticle[] = []
    let impactSpawned = false

    const spawnBurst = (
      cx: number,
      cy: number,
      count: number,
      colors: string[],
      speedMax: number,
      upBias = 0,
    ) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 50 + Math.random() * speedMax
        particles.push({
          x: cx + (Math.random() - 0.5) * 18,
          y: cy + (Math.random() - 0.5) * 18,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - upBias,
          size: 3 + Math.random() * (isUlt ? 10 : 7),
          life: 0,
          maxLife: 0.35 + Math.random() * 0.45,
          color: colors[i % colors.length],
        })
      }
    }

    // Immediate cast particles
    if (mode === 'charge') {
      spawnBurst(sx, sy + 24, 38, ['#38bdf8', '#7dd3fc', '#fde047', '#ffffff'], 120, 180)
    } else if (mode === 'heal') {
      spawnBurst(sx, sy + 20, 32, ['#34d399', '#6ee7b7', '#a7f3d0', '#fef08a'], 95, 160)
    } else if (mode === 'slash') {
      spawnBurst(tx, ty, 28, ['#ffffff', '#fef08a', '#fb923c'], 260, 40)
    }

    let rafId = 0
    let lastTs = startTs

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000))
      lastTs = now
      const elapsed = now - startTs
      const p = Math.min(1, elapsed / durationMs)

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, W, H)

      // Dramatic Shippuden dark-cinema flash + radial anime speedlines on Ultimate
      if (isUlt && p < 0.78) {
        ctx.fillStyle = `rgba(6, 4, 14, ${(0.55 * (1 - p / 0.85)).toFixed(3)})`
        ctx.fillRect(0, 0, W, H)

        ctx.save()
        ctx.translate(W * 0.5, H * 0.5)
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.16)'
        ctx.lineWidth = 2
        for (let i = 0; i < 24; i++) {
          const ang = (i / 24) * Math.PI * 2 + p * 0.6
          ctx.beginPath()
          ctx.moveTo(Math.cos(ang) * 90, Math.sin(ang) * 90)
          ctx.lineTo(Math.cos(ang) * W * 0.65, Math.sin(ang) * W * 0.65)
          ctx.stroke()
        }
        ctx.restore()
      }

      // ── 1. KATON FIREBALL / AMATERASU BLACK FLAME ──
      if (mode === 'fire') {
        const travel = Math.min(1, p / 0.44)
        const fx = sx + (tx - sx) * travel
        const fy = sy + (ty - sy) * travel - Math.sin(travel * Math.PI) * 18

        if (travel < 1) {
          // Roaring flame trail particles
          for (let i = 0; i < 3; i++) {
            particles.push({
              x: fx - dir * 16 + (Math.random() - 0.5) * 20,
              y: fy + (Math.random() - 0.5) * 24,
              vx: -dir * (80 + Math.random() * 90),
              vy: (Math.random() - 0.5) * 60 - 25,
              size: 8 + Math.random() * 14,
              life: 0,
              maxLife: 0.35,
              color: isUlt ? (i === 0 ? '#18181b' : '#dc2626') : i === 0 ? '#fef08a' : '#f97316',
            })
          }

          // Multi-core roaring Fireball orb
          const r = (isUlt ? 54 : 38) * (0.7 + travel * 0.55)
          const g = ctx.createRadialGradient(fx, fy, 4, fx, fy, r * 1.45)
          if (isUlt) {
            g.addColorStop(0, '#09090b')
            g.addColorStop(0.45, '#7f1d1d')
            g.addColorStop(0.75, '#ef4444')
            g.addColorStop(1, 'rgba(239,68,68,0)')
          } else {
            g.addColorStop(0, '#ffffff')
            g.addColorStop(0.3, '#fef08a')
            g.addColorStop(0.62, '#f97316')
            g.addColorStop(1, 'rgba(220,38,38,0)')
          }
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(fx, fy, r * 1.45, 0, Math.PI * 2)
          ctx.fill()
        } else {
          if (!impactSpawned) {
            impactSpawned = true
            spawnBurst(
              tx,
              ty,
              isUlt ? 64 : 42,
              isUlt ? ['#09090b', '#dc2626', '#f97316', '#c026d3'] : ['#fef08a', '#fb923c', '#ef4444', '#ffffff'],
              isUlt ? 340 : 250,
              75,
            )
          }
          const blast = (p - 0.44) / 0.56
          const br = (isUlt ? 155 : 105) * (0.4 + blast * 1.1)
          const bg = ctx.createRadialGradient(tx, ty, 6, tx, ty, br)
          bg.addColorStop(0, `rgba(254,240,138,${(0.9 * (1 - blast)).toFixed(3)})`)
          bg.addColorStop(0.45, `rgba(249,115,22,${(0.75 * (1 - blast)).toFixed(3)})`)
          bg.addColorStop(1, 'rgba(220,38,38,0)')
          ctx.fillStyle = bg
          ctx.beginPath()
          ctx.arc(tx, ty, br, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // ── 2. RAITON CHIDORI / KIRIN SKY THUNDERBOLT ──
      if (mode === 'lightning') {
        if (p < 0.72) {
          const alpha = 1 - p / 0.72
          ctx.fillStyle = `rgba(56, 189, 248, ${(0.22 * alpha).toFixed(3)})`
          ctx.fillRect(0, 0, W, H)

          if (isUlt || event.moveId === 'lightning_kirin') {
            // Massive Kirin thunderbolts crashing from sky
            drawLightningBolt(ctx, tx - 26, 0, tx - 8, ty + 35, 36, '#38bdf8', '#ffffff', 9)
            drawLightningBolt(ctx, tx + 24, 0, tx + 10, ty + 32, 34, '#fbbf24', '#ffffff', 7)
            drawLightningBolt(ctx, tx, 0, tx, ty + 40, 26, '#0ea5e9', '#e0f2fe', 11)
          } else {
            // Chidori horizontal plasma spear + arcs
            drawLightningBolt(ctx, sx + dir * 24, sy, tx, ty, 28, '#38bdf8', '#ffffff', 8)
            drawLightningBolt(ctx, sx + dir * 20, sy - 10, tx, ty + 8, 36, '#0284c7', '#e0f2fe', 4)
          }
          if (!impactSpawned) {
            impactSpawned = true
            spawnBurst(tx, ty, isUlt ? 55 : 36, ['#e0f2fe', '#38bdf8', '#fde047', '#ffffff'], 310, 60)
          }
        }
      }

      // ── 3. FUTON RASENSHURIKEN VORTEX / SHUNSHIN WIND ──
      if (mode === 'wind') {
        if (event.damage > 0 || event.isDodged || isUlt) {
          const travel = Math.min(1, p / 0.42)
          const rx = sx + (tx - sx) * travel
          const ry = sy + (ty - sy) * travel

          if (travel < 1) {
            // Spinning 4-blade Rasenshuriken!
            ctx.save()
            ctx.translate(rx, ry)
            ctx.rotate(p * 28)
            const bladeR = isUlt ? 56 : 36
            ctx.fillStyle = 'rgba(167, 243, 208, 0.85)'
            ctx.shadowColor = '#38bdf8'
            ctx.shadowBlur = 22
            for (let b = 0; b < 4; b++) {
              ctx.rotate(Math.PI / 2)
              ctx.beginPath()
              ctx.moveTo(0, -6)
              ctx.quadraticCurveTo(bladeR * 0.65, -bladeR * 0.38, bladeR, 0)
              ctx.quadraticCurveTo(bladeR * 0.65, bladeR * 0.25, 0, 6)
              ctx.closePath()
              ctx.fill()
            }
            const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 18)
            core.addColorStop(0, '#ffffff')
            core.addColorStop(0.6, '#38bdf8')
            core.addColorStop(1, 'rgba(52,211,153,0)')
            ctx.fillStyle = core
            ctx.beginPath()
            ctx.arc(0, 0, 18, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          } else {
            // Iconic Expanding Rasenshuriken Wind Dome!
            if (!impactSpawned) {
              impactSpawned = true
              spawnBurst(tx, ty, isUlt ? 60 : 38, ['#ecfeff', '#34d399', '#38bdf8', '#ffffff'], 290, 50)
            }
            const boom = (p - 0.42) / 0.58
            const domeR = (isUlt ? 160 : 105) * (0.35 + boom * 0.95)
            ctx.save()
            ctx.globalAlpha = Math.max(0, 1 - boom)
            const dg = ctx.createRadialGradient(tx, ty, domeR * 0.2, tx, ty, domeR)
            dg.addColorStop(0, 'rgba(236, 254, 255, 0.72)')
            dg.addColorStop(0.55, 'rgba(56, 189, 248, 0.45)')
            dg.addColorStop(0.88, 'rgba(52, 211, 153, 0.78)')
            dg.addColorStop(1, 'rgba(52, 211, 153, 0)')
            ctx.fillStyle = dg
            ctx.beginPath()
            ctx.arc(tx, ty, domeR, 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = '#ffffff'
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.arc(tx, ty, domeR * 0.86, p * 8, p * 8 + Math.PI * 1.4)
            ctx.stroke()
            ctx.restore()
          }
        } else {
          // Shunshin Step Swirling Wind Tornado around Caster
          const fade = 1 - p
          ctx.save()
          ctx.globalAlpha = fade
          ctx.strokeStyle = '#6ee7b7'
          ctx.lineWidth = 4
          for (let ring = 0; ring < 4; ring++) {
            const ry = sy + 36 - ring * 26 - p * 30
            ctx.beginPath()
            ctx.ellipse(sx, ry, 28 + ring * 10 + p * 16, 9, 0, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.restore()
        }
      }

      // ── 4. SUITON WATER DRAGON WAVE ──
      if (mode === 'water') {
        const travel = Math.min(1, p / 0.5)
        const headX = sx + (tx - sx) * travel
        ctx.save()
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, p - 0.55) / 0.45)
        ctx.strokeStyle = '#2563eb'
        ctx.lineWidth = isUlt ? 34 : 24
        ctx.lineCap = 'round'
        ctx.shadowColor = '#38bdf8'
        ctx.shadowBlur = 20
        ctx.beginPath()
        const steps = 22
        for (let i = 0; i <= steps; i++) {
          const f = i / steps
          const wx = sx + (headX - sx) * f
          const wy = sy + Math.sin(f * Math.PI * 3 - p * 14) * 26 - f * 10
          if (i === 0) ctx.moveTo(wx, wy)
          else ctx.lineTo(wx, wy)
        }
        ctx.stroke()
        ctx.strokeStyle = '#bae6fd'
        ctx.lineWidth = isUlt ? 10 : 7
        ctx.stroke()
        ctx.restore()

        if (travel >= 1 && !impactSpawned) {
          impactSpawned = true
          spawnBurst(tx, ty, isUlt ? 54 : 36, ['#e0f2fe', '#60a5fa', '#2563eb', '#ffffff'], 270, 90)
        }
      }

      // ── 5. DOTON EARTH PILLARS / CHIBAKU METEOR ──
      if (mode === 'earth') {
        if (isUlt) {
          const fall = Math.min(1, p / 0.45)
          const mx = tx - dir * (1 - fall) * 90
          const my = -40 + (ty + 40) * fall
          if (fall < 1) {
            ctx.save()
            const mg = ctx.createRadialGradient(mx - 12, my - 12, 8, mx, my, 52)
            mg.addColorStop(0, '#fde68a')
            mg.addColorStop(0.55, '#92400e')
            mg.addColorStop(1, '#292524')
            ctx.fillStyle = mg
            ctx.shadowColor = '#f59e0b'
            ctx.shadowBlur = 24
            ctx.beginPath()
            ctx.arc(mx, my, 50, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }
          if (fall >= 1 && !impactSpawned) {
            impactSpawned = true
            spawnBurst(tx, ty, 60, ['#fbbf24', '#b45309', '#78350f', '#fef08a'], 340, 120)
          }
        }
        const ex = event.damage > 0 ? tx : sx + dir * 48
        const rise = Math.sin(Math.min(1, p / 0.75) * Math.PI)
        if (rise > 0) {
          ctx.save()
          ctx.fillStyle = '#78350f'
          ctx.strokeStyle = '#fbbf24'
          ctx.lineWidth = 2.5
          for (const [ox, h] of [
            [-36, 78],
            [-8, 118],
            [24, 92],
          ]) {
            const ph = h * rise
            ctx.beginPath()
            ctx.moveTo(ex + ox - 16, H - 18)
            ctx.lineTo(ex + ox, H - 18 - ph)
            ctx.lineTo(ex + ox + 16, H - 18)
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
          }
          ctx.restore()
          if (!impactSpawned && !isUlt) {
            impactSpawned = true
            spawnBurst(ex, ty + 18, 28, ['#fbbf24', '#92400e', '#d6d3d1'], 220, 110)
          }
        }
      }

      // ── 6. KATANA CROSS-SLASH ──
      if (mode === 'slash' && p < 0.55) {
        const a = 1 - p / 0.55
        ctx.save()
        ctx.globalAlpha = a
        ctx.translate(tx, ty)
        ctx.shadowColor = '#fb923c'
        ctx.shadowBlur = 18
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 7
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(-48, -42)
        ctx.quadraticCurveTo(4, -6, 52, 46)
        ctx.stroke()
        ctx.strokeStyle = '#fef08a'
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.moveTo(46, -42)
        ctx.quadraticCurveTo(-4, 4, -50, 46)
        ctx.stroke()
        ctx.restore()
      }

      // ── 7. CHARGE CHAKRA / MEDICAL HEAL RISING PILLAR ──
      if (mode === 'charge' || mode === 'heal') {
        const a = Math.sin(p * Math.PI)
        const pg = ctx.createLinearGradient(sx, H - 16, sx, H - 230)
        if (mode === 'heal') {
          pg.addColorStop(0, `rgba(16, 185, 129, ${(0.65 * a).toFixed(3)})`)
          pg.addColorStop(0.6, `rgba(110, 231, 183, ${(0.3 * a).toFixed(3)})`)
          pg.addColorStop(1, 'rgba(16, 185, 129, 0)')
        } else {
          pg.addColorStop(0, `rgba(56, 189, 248, ${(0.72 * a).toFixed(3)})`)
          pg.addColorStop(0.55, `rgba(250, 204, 21, ${(0.34 * a).toFixed(3)})`)
          pg.addColorStop(1, 'rgba(56, 189, 248, 0)')
        }
        ctx.fillStyle = pg
        ctx.fillRect(sx - 54, H - 230, 108, 214)
      }

      // Update & draw all burst particles
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i]
        pt.life += dt
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1)
          continue
        }
        pt.x += pt.vx * dt
        pt.y += pt.vy * dt
        pt.vy += 120 * dt
        const alpha = 1 - pt.life / pt.maxLife
        ctx.globalAlpha = alpha
        ctx.fillStyle = pt.color
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, Math.max(1, pt.size * alpha), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      ctx.restore()

      if (p < 1) {
        rafId = window.requestAnimationFrame(frame)
      }
    }

    rafId = window.requestAnimationFrame(frame)
    return () => {
      window.cancelAnimationFrame(rafId)
    }
  }, [event, casterSide])

  const showCutIn = Boolean(
    event && event.vfx !== 'slash' && event.vfx !== 'stun' && event.vfx !== 'charge',
  )
  const elMeta = event ? SAGA_ELEMENTS[event.element] : SAGA_ELEMENTS.fire

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* 60fps Elemental Particle & Beam Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Naruto Shippuden Diagonal Anime Eye Cut-In Strip (Jutsu & Secret Ougi!) */}
      <AnimatePresence mode="wait">
        {event && showCutIn && (
          <motion.div
            key={`cutin-${event.id}`}
            initial={{ x: casterSide === 'left' ? '-110%' : '110%', opacity: 0 }}
            animate={{ x: '0%', opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: event.isUltimate ? 1.05 : 0.72, times: [0, 0.16, 0.75, 1] }}
            className={`absolute inset-x-0 ${
              event.isUltimate ? 'top-10 py-2.5' : 'top-8 py-1.5'
            } -skew-y-2 border-y-2 shadow-2xl flex items-center justify-center gap-3 px-4 ${
              event.isUltimate
                ? 'border-amber-300 bg-gradient-to-r from-red-950/95 via-slate-950/95 to-amber-950/95'
                : 'border-white/40 bg-slate-950/88'
            }`}
          >
            <div className="shrink-0 ring-2 ring-amber-400">
              <ShinobiAvatar avatar={casterAvatar} size={event.isUltimate ? 'md' : 'sm'} sharp />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2">
                <span
                  className="font-mono text-[10px] font-black uppercase tracking-[0.22em] px-1.5 py-0.5 text-slate-950"
                  style={{ background: event.isUltimate ? '#facc15' : elMeta.hex }}
                >
                  {event.isUltimate ? '秘奥義 · SECRET OUGI' : `${elMeta.jp} ${casterName}`}
                </span>
              </div>
              <p
                className={`font-naruto leading-none tracking-wider text-white mt-0.5 ${
                  event.isUltimate ? 'text-3xl sm:text-4xl text-amber-300' : 'text-2xl sm:text-3xl'
                }`}
              >
                {event.jpCallout}{' '}
                <span className="text-amber-300 text-xl sm:text-2xl">{event.moveName}</span>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Manga Damage & Applied Status Effect Banner */}
      <AnimatePresence mode="wait">
        {event && (
          <motion.div
            key={`dmg-${event.id}`}
            initial={{ opacity: 0, y: 18, scale: 0.7 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-x-0 bottom-22 flex flex-col items-center justify-center px-4 text-center"
          >
            {!showCutIn && (
              <span className="bg-black/82 border border-amber-400/60 px-3 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-amber-300">
                {event.jpCallout} · {event.moveName}
              </span>
            )}

            <div className="mt-1 flex items-center gap-2">
              {event.wasStunned && (
                <span className="font-naruto text-4xl sm:text-5xl text-yellow-300 drop-shadow-[0_4px_0_#000]">
                  STUNNED!!
                </span>
              )}
              {event.isDodged && (
                <span className="font-naruto text-4xl sm:text-5xl text-emerald-300 drop-shadow-[0_4px_0_#000]">
                  SHUNSHIN DODGE!!
                </span>
              )}
              {event.damage > 0 && (
                <span
                  className={`font-naruto drop-shadow-[0_4px_0_#000] ${
                    event.isUltimate
                      ? 'text-7xl text-amber-300'
                      : event.isCrit
                        ? 'text-6xl text-amber-300'
                        : 'text-5xl text-red-400'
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
                className={`mt-1.5 border px-2.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider shadow-lg ${
                  STATUS_CALLOUT[event.statusApplied].cls
                }`}
              >
                {STATUS_CALLOUT[event.statusApplied].label}
              </span>
            )}

            {event.dotDamage > 0 && (
              <span className="mt-1 font-mono text-[10px] font-black text-orange-300 bg-black/80 border border-orange-500/45 px-2 py-0.5">
                BURN/BLEED -{event.dotDamage} HP
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
