import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import {
  ChevronDown,
  CloudFog,
  Flame,
  Keyboard,
  Moon,
  Music,
  Sun,
  Users,
  VolumeX,
} from 'lucide-react'
import { useEffect, useRef } from 'react'

interface TypoScrollHeroProps {
  isDark: boolean
  isBgmOn: boolean
  onToggleTheme: () => void
  onToggleBgm: () => void
  onJumpSolo: () => void
  onJumpMultiplayer: () => void
}

const KANJI_GLYPHS = ['速', '打', '忍', '斬', '煙', '影', '閃', '脳']

export function TypoScrollHero({
  isDark,
  isBgmOn,
  onToggleTheme,
  onToggleBgm,
  onJumpSolo,
  onJumpMultiplayer,
}: TypoScrollHeroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const scrollProgressRef = useRef(0)

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  })

  // Lando Norris-style opposing kinetic headline split & reveal transforms
  const leftWordX = useTransform(smoothProgress, [0, 0.72], ['0%', '-26%'])
  const rightWordX = useTransform(smoothProgress, [0, 0.72], ['0%', '26%'])
  const titleScale = useTransform(smoothProgress, [0, 0.68], [1, 1.15])
  const heroOpacity = useTransform(smoothProgress, [0.72, 0.98], [1, 0])
  const centerStageOpacity = useTransform(smoothProgress, [0.22, 0.52, 0.86], [0, 1, 0.85])
  const centerStageScale = useTransform(smoothProgress, [0.22, 0.62], [0.84, 1.04])

  useEffect(() => {
    const unsub = smoothProgress.on('change', (latest) => {
      scrollProgressRef.current = latest
    })
    return () => unsub()
  }, [smoothProgress])

  // 60fps Scroll-Scrubbed Kinetic Speed-Lines, Katana Trails & Kanji Canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let isVisible = true
    const startTime = performance.now()
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.max(1, Math.floor(rect.width * dpr))
      canvas.height = Math.max(1, Math.floor(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    const streaks = Array.from({ length: 36 }, (_, i) => ({
      yNorm: (i + 0.5) / 36,
      phase: (i * 0.618) % 1,
      speed: 0.35 + ((i * 17) % 10) * 0.09,
      length: 90 + ((i * 43) % 180),
      thick: i % 5 === 0 ? 2.4 : 1.1,
      isGold: i % 3 === 0,
    }))

    const glyphs = Array.from({ length: 14 }, (_, i) => ({
      char: KANJI_GLYPHS[i % KANJI_GLYPHS.length],
      angle: (i / 14) * Math.PI * 2,
      radiusNorm: 0.22 + ((i * 29) % 100) / 320,
      speed: (i % 2 === 0 ? 1 : -1) * (0.12 + (i % 4) * 0.04),
      size: 18 + (i % 4) * 7,
    }))

    const drawFrame = (now: number) => {
      const elapsed = reducedMotion ? 0 : (now - startTime) / 1000
      const p = scrollProgressRef.current
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const cx = w / 2
      const cy = h / 2
      const minDim = Math.min(w, h)

      ctx.clearRect(0, 0, w, h)

      // 1. Deep Atmospheric Radial Core (Mugen Crimson Night / Golden Konoha Day)
      const coreRadius = minDim * (0.48 + p * 0.34)
      const grad = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, coreRadius)
      if (isDark) {
        grad.addColorStop(0, `rgba(220, 38, 38, ${0.32 + p * 0.2})`)
        grad.addColorStop(0.48, `rgba(249, 115, 22, ${0.14 + p * 0.1})`)
        grad.addColorStop(1, 'rgba(14, 9, 20, 0)')
      } else {
        grad.addColorStop(0, `rgba(249, 115, 22, ${0.28 + p * 0.16})`)
        grad.addColorStop(0.5, `rgba(234, 88, 12, ${0.12 + p * 0.08})`)
        grad.addColorStop(1, 'rgba(255, 247, 230, 0)')
      }
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      // 2. Scroll-Accelerated Horizontal Velocity Streaks (Racing Speed Telemetry)
      const velocityBoost = 1 + p * 3.2
      for (const s of streaks) {
        const y = s.yNorm * h
        const travel = (elapsed * s.speed * velocityBoost + s.phase + p * 1.4) % 1.4
        const x = (travel - 0.2) * (w + s.length)
        const strokeGrad = ctx.createLinearGradient(x - s.length, y, x, y)
        const rgb = s.isGold
          ? isDark
            ? '251, 191, 36'
            : '234, 88, 12'
          : isDark
            ? '239, 68, 68'
            : '220, 38, 38'
        strokeGrad.addColorStop(0, `rgba(${rgb}, 0)`)
        strokeGrad.addColorStop(1, `rgba(${rgb}, ${0.22 + p * 0.36})`)

        ctx.strokeStyle = strokeGrad
        ctx.lineWidth = s.thick
        ctx.beginPath()
        ctx.moveTo(x - s.length, y)
        ctx.lineTo(x, y)
        ctx.stroke()
      }

      // 3. Concentric Scroll-Zoomed Shinobi Target Rings + Rotating Tomoe/Ticks
      const baseRing = minDim * (0.2 + p * 0.18)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(elapsed * 0.22 + p * Math.PI * 1.4)

      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const r = baseRing * (0.68 + rIdx * 0.36)
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.strokeStyle =
          rIdx === 1
            ? isDark
              ? `rgba(251, 191, 36, ${0.24 + p * 0.28})`
              : `rgba(220, 38, 38, ${0.22 + p * 0.24})`
            : isDark
              ? `rgba(239, 68, 68, ${0.22 + p * 0.25})`
              : `rgba(15, 23, 42, ${0.12 + p * 0.14})`
        ctx.lineWidth = rIdx === 1 ? 2 : 1.2
        ctx.setLineDash(rIdx === 2 ? [10, 12] : [])
        ctx.stroke()
      }
      ctx.setLineDash([])

      // 6 Radial Speed Ticks (Representing 6 Shinobi Lanes)
      for (let t = 0; t < 6; t++) {
        const a = (t / 6) * Math.PI * 2
        const inner = baseRing * 0.9
        const outer = baseRing * (1.28 + p * 0.25)
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner)
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer)
        ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(220, 38, 38, 0.28)'
        ctx.lineWidth = 2
        ctx.stroke()
      }
      ctx.restore()

      // 4. Orbiting Kinetic Japanese Kanji Glyphs
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const g of glyphs) {
        const a = g.angle + elapsed * g.speed + p * 2.2
        const rad = minDim * (g.radiusNorm + p * 0.16)
        const gx = cx + Math.cos(a) * rad * 1.35
        const gy = cy + Math.sin(a) * rad * 0.85
        ctx.font = `900 ${g.size}px sans-serif`
        ctx.fillStyle = isDark
          ? `rgba(251, 191, 36, ${0.14 + p * 0.18})`
          : `rgba(15, 23, 42, ${0.09 + p * 0.12})`
        ctx.fillText(g.char, gx, gy)
      }

      if (!reducedMotion && isVisible) {
        rafId = window.requestAnimationFrame(drawFrame)
      }
    }

    const observer =
      typeof IntersectionObserver !== 'undefined' && containerRef.current
        ? new IntersectionObserver(
            ([entry]) => {
              const nextVisible = Boolean(entry?.isIntersecting)
              if (nextVisible && !isVisible && !reducedMotion) {
                isVisible = true
                rafId = window.requestAnimationFrame(drawFrame)
              } else if (!nextVisible) {
                isVisible = false
                window.cancelAnimationFrame(rafId)
              }
            },
            { threshold: 0 },
          )
        : null

    if (observer && containerRef.current) {
      observer.observe(containerRef.current)
    }

    rafId = window.requestAnimationFrame(drawFrame)
    return () => {
      window.cancelAnimationFrame(rafId)
      observer?.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [isDark])

  return (
    <div ref={containerRef} className="relative h-[185vh] w-full">
      {/* Sticky Full-Viewport Scroll-Scrubbed Motion Stage (Matches ShinobiMatch 100vh) */}
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between">
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        />

        {/* Editorial Floating Top Header (Same clean full-screen style as ShinobiMatch) */}
        <header className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center border-2 border-slate-950 dark:border-amber-400/70 bg-gradient-to-br from-red-600 to-orange-500 text-white font-black text-sm shadow-[3px_3px_0px_#0f172a] -rotate-3">
              速打
            </span>
            <div>
              <span className="inline-flex items-center gap-1 -skew-x-6 bg-red-600 border border-slate-950 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
                <Flame className="h-3 w-3" />
                速打戦 · LIVE MOTION
              </span>
              <p className="font-naruto text-xl sm:text-2xl text-slate-950 dark:text-white leading-none mt-0.5">
                SHINOBI<span className="text-orange-500 dark:text-amber-400">TYPO</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleBgm}
              aria-label={isBgmOn ? 'Turn theme song off' : 'Turn theme song on'}
              className={`anime-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-black ${
                isBgmOn
                  ? 'bg-emerald-400 text-slate-900'
                  : 'bg-white/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300'
              }`}
            >
              {isBgmOn ? (
                <Music className="h-4 w-4 animate-pulse" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">{isBgmOn ? 'BGM On' : 'BGM Off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to Konoha Daylight' : 'Switch to Mugen Tsukuyomi Night'}
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-amber-300 dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-black text-slate-900 dark:text-amber-300"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="hidden sm:inline">{isDark ? 'Day' : 'Night'}</span>
            </button>
          </div>
        </header>

        {/* Center Scroll-Split Kinetic Display Typography */}
        <motion.div
          style={{ opacity: heroOpacity }}
          className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 text-center"
        >
          <motion.div style={{ scale: titleScale }} className="space-y-1 select-none">
            <motion.h1
              style={{ x: leftWordX }}
              className="font-naruto text-7xl sm:text-8xl md:text-[116px] text-slate-950 dark:text-white leading-[0.86] tracking-wider drop-shadow-[4px_4px_0px_rgba(220,38,38,0.45)]"
            >
              SHINOBI
            </motion.h1>
            <motion.p
              style={{ x: rightWordX }}
              className="font-naruto text-7xl sm:text-8xl md:text-[116px] text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 leading-[0.86] tracking-wider"
            >
              TYPO
            </motion.p>
          </motion.div>

          {/* Minimal Mid-Scroll Badges */}
          <motion.div
            style={{ opacity: centerStageOpacity, scale: centerStageScale }}
            className="mt-5 flex flex-wrap items-center justify-center gap-2"
          >
            <span className="inline-flex items-center gap-1 border border-slate-950/30 dark:border-amber-400/40 bg-white/80 dark:bg-[#140d1c]/85 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-900 dark:text-amber-300">
              <Keyboard className="h-3 w-3 text-orange-500" />
              50 SCROLLS
            </span>
            <span className="inline-flex items-center gap-1 border border-slate-950/30 dark:border-red-400/40 bg-white/80 dark:bg-[#140d1c]/85 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-900 dark:text-red-300">
              <Users className="h-3 w-3 text-red-500" />
              2–6P LIVE
            </span>
            <span className="inline-flex items-center gap-1 border border-slate-950/30 dark:border-amber-400/40 bg-white/80 dark:bg-[#140d1c]/85 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-slate-900 dark:text-white">
              <CloudFog className="h-3 w-3 text-amber-400" />
              4 SKILLS
            </span>
          </motion.div>

          {/* Action Jump Triggers */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onJumpSolo}
              className="border-2 border-slate-950 dark:border-amber-300 bg-orange-500 hover:bg-amber-400 text-slate-950 px-6 py-3 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] transition-colors cursor-pointer"
            >
              SOLO SPRINT ↓
            </button>
            <button
              type="button"
              onClick={onJumpMultiplayer}
              className="border-2 border-slate-950 dark:border-red-400/70 bg-red-600 hover:bg-red-500 text-white px-6 py-3 font-naruto text-2xl tracking-wider shadow-[4px_4px_0px_#0f172a] transition-colors cursor-pointer"
            >
              2–6P RACE ↓
            </button>
          </div>
        </motion.div>

        {/* Bottom Scroll Cue */}
        <div className="relative z-20 pb-5 flex justify-center">
          <ChevronDown className="h-5 w-5 animate-bounce text-orange-500" />
        </div>
      </div>
    </div>
  )
}
