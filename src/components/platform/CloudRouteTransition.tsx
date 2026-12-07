import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

const SPARK_COLORS = ['#fbbf24', '#f97316', '#38bdf8', '#ef4444', '#fde68a']

/**
 * Global SHINOBI BRAIN GUI Layer:
 * 1. Smooth 60fps billowing anime cloud-wipe when switching routes (`/` <-> games).
 * 2. Zero-idle-CPU Chakra Click Sparks on pointerdown (canvas sleeps when no sparks active).
 */
export function CloudRouteTransition() {
  const { pathname } = useLocation()
  const prevPathRef = useRef(pathname)
  const [wipeId, setWipeId] = useState<number | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sparksRef = useRef<Spark[]>([])
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname
      const id = Date.now()
      setWipeId(id)
      const timer = window.setTimeout(() => {
        setWipeId((curr) => (curr === id ? null : curr))
      }, 480)
      return () => window.clearTimeout(timer)
    }
  }, [pathname])

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const drawLoop = () => {
      const canvas = canvasRef.current
      if (!canvas) {
        rafRef.current = null
        return
      }
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        rafRef.current = null
        return
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const list = sparksRef.current
      for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i]
        s.x += s.vx
        s.y += s.vy
        s.vy += 0.14
        s.life -= 1
        if (s.life <= 0) {
          list.splice(i, 1)
          continue
        }
        const alpha = s.life / s.maxLife
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.translate(s.x, s.y)
        ctx.rotate(Math.atan2(s.vy, s.vx))
        ctx.fillStyle = s.color
        // Tiny kunai-diamond spark
        ctx.beginPath()
        ctx.moveTo(s.size * 1.9, 0)
        ctx.lineTo(0, s.size * 0.7)
        ctx.lineTo(-s.size * 1.2, 0)
        ctx.lineTo(0, -s.size * 0.7)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }

      if (list.length > 0) {
        rafRef.current = window.requestAnimationFrame(drawLoop)
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        rafRef.current = null
      }
    }

    const syncSize = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    syncSize()

    const onPointerDown = (e: PointerEvent) => {
      if (sparksRef.current.length > 36) return
      for (let i = 0; i < 7; i++) {
        const angle = (Math.PI * 2 * i) / 7 + (Math.random() - 0.5) * 0.45
        const speed = 1.8 + Math.random() * 2.8
        sparksRef.current.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          life: 18,
          maxLife: 18,
          size: 2.6 + Math.random() * 1.8,
          color: SPARK_COLORS[i % SPARK_COLORS.length],
        })
      }
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(drawLoop)
      }
    }

    window.addEventListener('resize', syncSize)
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    return () => {
      window.removeEventListener('resize', syncSize)
      window.removeEventListener('pointerdown', onPointerDown)
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[65]"
      />

      <AnimatePresence>
        {wipeId !== null && (
          <motion.div
            key={wipeId}
            aria-hidden="true"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.44, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
          >
            {/* Left Parting Anime Cloud Bank */}
            <motion.div
              initial={{ x: '0%' }}
              animate={{ x: '-105%' }}
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-[58%] bg-gradient-to-r from-[#140c22] via-[#1e1230] to-amber-200/90 rounded-r-[5rem] shadow-[18px_0_45px_rgba(251,191,36,0.35)]"
            />
            {/* Right Parting Anime Cloud Bank */}
            <motion.div
              initial={{ x: '0%' }}
              animate={{ x: '105%' }}
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 w-[58%] bg-gradient-to-l from-[#140c22] via-[#1e1230] to-orange-400/90 rounded-l-[5rem] shadow-[-18px_0_45px_rgba(249,115,22,0.35)]"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
