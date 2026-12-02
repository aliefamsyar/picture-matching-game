import { motion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ChevronDown, Flame, Music, Moon, Play, Sun, Swords, Trophy, Volume2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { AnimeCardArt } from './AnimeCardArt'

interface ScrollMotionHeroProps {
  isDark: boolean
  isBgmOn: boolean
  onToggleTheme: () => void
  onToggleBgm: () => void
  onJiraiyaYoow: () => void
  onQuickPlaySolo: () => void
  onQuickPlayOnline: () => void
  onOpenLeaderboard: () => void
  onScrollToArena: () => void
}

export function ScrollMotionHero({
  isDark,
  isBgmOn,
  onToggleTheme,
  onToggleBgm,
  onJiraiyaYoow,
  onQuickPlaySolo,
  onQuickPlayOnline,
  onOpenLeaderboard,
  onScrollToArena,
}: ScrollMotionHeroProps) {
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

  // Lando Norris-style kinetic split headlines & scale transforms
  const leftWordX = useTransform(smoothProgress, [0, 0.75], ['0%', '-28%'])
  const rightWordX = useTransform(smoothProgress, [0, 0.75], ['0%', '28%'])
  const titleScale = useTransform(smoothProgress, [0, 0.7], [1, 1.16])
  const heroOpacity = useTransform(smoothProgress, [0.72, 0.98], [1, 0])
  const badgeY = useTransform(smoothProgress, [0, 0.6], [0, -36])
  const stageOpacity = useTransform(smoothProgress, [0.25, 0.55, 0.85], [0, 1, 0.85])
  const stageScale = useTransform(smoothProgress, [0.25, 0.65], [0.82, 1.05])

  useEffect(() => {
    const unsub = smoothProgress.on('change', (latest) => {
      scrollProgressRef.current = latest
    })
    return () => unsub()
  }, [smoothProgress])

  // 60fps Scroll-Scrubbed + Ambient Live Cinematic Naruto Canvas ("Live Video" Engine)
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

    // Pre-seeded floating embers & speed lines
    const particles = Array.from({ length: 42 }, (_, i) => ({
      angle: (i / 42) * Math.PI * 2,
      radius: 0.14 + ((i * 37) % 100) / 140,
      speed: 0.3 + ((i * 19) % 10) * 0.08,
      size: 2 + (i % 4),
      hue: i % 3 === 0 ? '#f97316' : i % 3 === 1 ? '#38bdf8' : '#ef4444',
    }))

    const drawFrame = (now: number) => {
      const elapsed = reducedMotion ? 0 : (now - startTime) / 1000
      const p = scrollProgressRef.current // 0..1 scroll scrub
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const cx = w / 2
      const cy = h / 2
      const minDim = Math.min(w, h)

      ctx.clearRect(0, 0, w, h)

      // 1. Dynamic Manga Speed-Lines radiating from center (intensify as you scroll!)
      const lineCount = 36
      const speedSpin = elapsed * 0.18 + p * 2.8
      ctx.save()
      ctx.translate(cx, cy)
      for (let i = 0; i < lineCount; i++) {
        const a = (i / lineCount) * Math.PI * 2 + speedSpin * (i % 2 === 0 ? 0.35 : -0.25)
        const innerR = minDim * (0.26 - p * 0.08)
        const outerR = Math.max(w, h) * 0.85
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR)
        ctx.lineTo(Math.cos(a) * outerR, Math.sin(a) * outerR)
        ctx.strokeStyle = isDark
          ? `rgba(249, 115, 22, ${0.06 + p * 0.12})`
          : `rgba(234, 88, 12, ${0.07 + p * 0.1})`
        ctx.lineWidth = i % 3 === 0 ? 2.2 : 1
        ctx.stroke()
      }
      ctx.restore()

      // 2. Scroll-Scrubbed Rasengan / Chakra Energy Vortex Rings
      const vortexScale = 0.72 + p * 0.65
      const ringBase = minDim * 0.24 * vortexScale

      // Soft chakra aura glow
      const glow = ctx.createRadialGradient(cx, cy, ringBase * 0.1, cx, cy, ringBase * 1.9)
      if (p < 0.55) {
        // Konoha Orange -> Rasengan Sky Blue phase
        glow.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.38)' : 'rgba(249, 115, 22, 0.32)')
        glow.addColorStop(0.55, isDark ? 'rgba(249, 115, 22, 0.18)' : 'rgba(56, 189, 248, 0.16)')
        glow.addColorStop(1, 'rgba(0,0,0,0)')
      } else {
        // Crimson Sharingan Awakening phase
        glow.addColorStop(0, 'rgba(220, 38, 38, 0.42)')
        glow.addColorStop(0.55, 'rgba(249, 115, 22, 0.18)')
        glow.addColorStop(1, 'rgba(0,0,0,0)')
      }
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(cx, cy, ringBase * 1.9, 0, Math.PI * 2)
      ctx.fill()

      // Orbiting Rasengan Rings scrubbed by scroll
      for (let r = 0; r < 4; r++) {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(elapsed * (0.6 + r * 0.25) + p * (4 + r * 2))
        ctx.scale(1, 0.45 + r * 0.14)
        ctx.beginPath()
        ctx.arc(0, 0, ringBase * (0.65 + r * 0.26), 0, Math.PI * 1.65)
        ctx.strokeStyle =
          p > 0.58
            ? `rgba(220, 38, 38, ${0.45 - r * 0.08})`
            : r % 2 === 0
              ? `rgba(56, 189, 248, ${0.5 - r * 0.08})`
              : `rgba(249, 115, 22, ${0.5 - r * 0.08})`
        ctx.lineWidth = 3.2 - r * 0.4
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.restore()
      }

      // 3. Mugen Tsukuyomi (9-Tomoe Rinne Sharingan) awakening during deep scroll (p > 0.42)
      if (p > 0.42) {
        const sharinganAlpha = Math.min(0.9, (p - 0.42) * 2.2)
        const eyeRadius = minDim * (0.16 + (p - 0.42) * 0.17)
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(p * 6.2 + elapsed * 0.75)
        ctx.globalAlpha = sharinganAlpha

        const ringRadii = [eyeRadius * 0.34, eyeRadius * 0.64, eyeRadius * 0.94]
        ringRadii.forEach((rr, idx) => {
          ctx.beginPath()
          ctx.arc(0, 0, rr, 0, Math.PI * 2)
          ctx.strokeStyle = idx === 2 ? '#dc2626' : isDark ? '#fca5a5' : '#0f172a'
          ctx.lineWidth = idx === 2 ? 3.5 : 2
          ctx.stroke()

          const angleOffset = (idx * Math.PI) / 3
          for (let t = 0; t < 3; t++) {
            const ang = (t * Math.PI * 2) / 3 + angleOffset
            const tx = Math.cos(ang) * rr
            const ty = Math.sin(ang) * rr
            ctx.beginPath()
            ctx.arc(tx, ty, 4.5 + idx * 1.1, 0, Math.PI * 2)
            ctx.fillStyle = isDark ? '#fee2e2' : '#0f172a'
            ctx.fill()
          }
        })

        // Center pupil
        ctx.beginPath()
        ctx.arc(0, 0, 7, 0, Math.PI * 2)
        ctx.fillStyle = '#09040a'
        ctx.fill()
        ctx.restore()
      }

      // 4. Flying Chakra Sparks & Embers
      for (const pt of particles) {
        const a = pt.angle + elapsed * pt.speed * 0.35 + p * 3.2
        const dist = minDim * pt.radius * (0.7 + p * 0.75)
        const x = cx + Math.cos(a) * dist
        const y = cy + Math.sin(a) * dist
        ctx.beginPath()
        ctx.arc(x, y, pt.size, 0, Math.PI * 2)
        ctx.fillStyle = pt.hue
        ctx.globalAlpha = 0.55
        ctx.fill()
        ctx.globalAlpha = 1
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
      {/* Sticky Full-Viewport Motion Stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between">
        {/* Scroll-Scrubbed Live Canvas Video Layer */}
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        />

        {/* Editorial Floating Top Nav Bar (Lando Norris Style) */}
        <header className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="headband-plate h-11 w-13 rounded-xl flex items-center justify-center relative rotate-[-3deg]">
              <AnimeCardArt artId="sakura" className="w-7 h-7" />
            </div>
            <div>
              <span className="inline-block -skew-x-6 rounded bg-orange-500 border border-slate-900 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white">
                木ノ葉 · LIVE MOTION
              </span>
              <p className="font-naruto text-xl sm:text-2xl text-slate-900 dark:text-white leading-none mt-0.5">
                SHINOBI<span className="text-orange-500">MATCH</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onJiraiyaYoow}
              title="Trigger Jiraiya YYOOWWWW!! voice"
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 via-red-600 to-amber-500 px-3 py-2 text-xs sm:text-sm font-black text-yellow-100"
            >
              <Volume2 className="h-4 w-4" />
              <span>油 YYOOWWWW!!</span>
            </button>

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
              <Music className={`h-4 w-4 ${isBgmOn ? 'animate-pulse' : ''}`} />
              <span className="hidden sm:inline">{isBgmOn ? 'BGM On' : 'BGM Off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to Konoha Day theme' : 'Switch to Akatsuki Night theme'}
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-white/90 dark:bg-slate-800/90 px-3 py-2 text-xs sm:text-sm font-black text-slate-900 dark:text-white"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-orange-600" />}
              <span className="hidden sm:inline">{isDark ? 'Day' : 'Night'}</span>
            </button>

            <button
              type="button"
              onClick={onScrollToArena}
              className="anime-btn inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-orange-500 px-3.5 py-2 text-xs sm:text-sm font-black text-white"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play Now</span>
            </button>
          </div>
        </header>

        {/* Center Kinetic Split-Typography Stage */}
        <motion.div
          style={{ opacity: heroOpacity }}
          className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 text-center"
        >
          <motion.div style={{ y: badgeY }} className="mb-3">
            <span className="inline-flex items-center gap-2 -skew-x-6 rounded-xl bg-amber-300 border-2 border-slate-900 px-4 py-1 text-xs sm:text-sm font-black uppercase tracking-widest text-slate-950 shadow-[3px_3px_0px_#0f172a]">
              <Flame className="h-4 w-4 text-red-600" />
              Scroll-Driven Shinobi Card Duel · 4-Level Exam
            </span>
          </motion.div>

          <motion.div
            style={{ scale: titleScale }}
            className="flex flex-col items-center justify-center leading-[0.88] select-none"
          >
            <motion.h1
              style={{ x: leftWordX }}
              className="font-naruto text-[clamp(4.2rem,14vw,10.5rem)] text-slate-950 dark:text-white drop-shadow-[6px_6px_0px_rgba(249,115,22,0.85)] dark:drop-shadow-[6px_6px_0px_rgba(220,38,38,0.8)]"
            >
              SHINOBI
            </motion.h1>
            <motion.span
              style={{ x: rightWordX }}
              className="font-naruto text-[clamp(4.2rem,14vw,10.5rem)] text-orange-500 dark:text-amber-300 drop-shadow-[6px_6px_0px_#0f172a]"
            >
              MATCH!!
            </motion.span>
          </motion.div>

          {/* Mid-Scroll Reveal Subtitle */}
          <motion.p
            style={{ opacity: stageOpacity, scale: stageScale }}
            className="mt-4 max-w-xl text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100 bg-white/75 dark:bg-slate-950/65 backdrop-blur-md rounded-2xl border-2 border-slate-900/20 dark:border-orange-400/35 px-4 py-2"
          >
            10-Second Sharingan Peek · Live Online 4-Level Race · Jutsu Sabotage · Daily Worldwide Seed
          </motion.p>

          {/* Instant Action Buttons right inside the Hero */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onQuickPlaySolo}
              className="anime-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 via-orange-600 to-red-600 px-6 py-3.5 text-sm sm:text-base font-black text-white uppercase tracking-wider"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Solo Mission</span>
            </button>

            <button
              type="button"
              onClick={onQuickPlayOnline}
              className="anime-btn inline-flex items-center gap-2 rounded-2xl bg-slate-900 dark:bg-amber-300 px-6 py-3.5 text-sm sm:text-base font-black text-white dark:text-slate-950 uppercase tracking-wider"
            >
              <Swords className="h-5 w-5" />
              <span>4-Level Online Duel</span>
            </button>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="anime-btn inline-flex items-center gap-2 rounded-2xl bg-white/90 dark:bg-[#191122]/90 px-5 py-3.5 text-sm sm:text-base font-black text-slate-950 dark:text-amber-300 uppercase tracking-wider"
            >
              <Trophy className="h-5 w-5 text-amber-500" />
              <span>Leaderboard</span>
            </button>
          </div>
        </motion.div>

        {/* Bottom Scroll Cue */}
        <div className="relative z-20 pb-5 flex flex-col items-center justify-center gap-1">
          <button
            type="button"
            onClick={onScrollToArena}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/85 dark:bg-slate-900/85 border-2 border-slate-900/25 dark:border-orange-400/40 px-4 py-1.5 text-xs font-black uppercase tracking-widest text-slate-800 dark:text-amber-200 hover:scale-105 transition-transform cursor-pointer"
          >
            <span>Scroll to Unleash Chakra &amp; Enter Arena</span>
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </button>
        </div>
      </div>
    </div>
  )
}
