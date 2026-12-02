import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePlatform } from '../../context/PlatformContext'

interface Cloud {
  x: number
  y: number
  scale: number
  speed: number
  layer: 0 | 1
}

interface LeafSprite {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  angle: number
  spin: number
  tumble: number
  tumbleSpeed: number
  depth: number
  kind: 'leaf' | 'sakura'
}

interface ChakraMote {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  phase: number
  kind: 'chakra' | 'sun'
}

interface SteamWisp {
  x: number
  y: number
  vy: number
  radius: number
  phase: number
}

interface MistPuff {
  x: number
  y: number
  rx: number
  ry: number
  speed: number
  alpha: number
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number, a = 1): string {
  const r = Math.round(lerp(c1[0], c2[0], t))
  const g = Math.round(lerp(c1[1], c2[1], t))
  const b = Math.round(lerp(c1[2], c2[2], t))
  return a < 1 ? `rgba(${r},${g},${b},${a.toFixed(3)})` : `rgb(${r},${g},${b})`
}

function createClouds(): Cloud[] {
  return [
    { x: 0.06, y: 0.12, scale: 1.25, speed: 0.012, layer: 0 },
    { x: 0.34, y: 0.09, scale: 1.45, speed: 0.0095, layer: 0 },
    { x: 0.67, y: 0.14, scale: 1.35, speed: 0.0105, layer: 0 },
    { x: 0.95, y: 0.1, scale: 1.15, speed: 0.0125, layer: 0 },
    { x: 0.2, y: 0.22, scale: 1.0, speed: 0.0185, layer: 1 },
    { x: 0.55, y: 0.19, scale: 1.15, speed: 0.0165, layer: 1 },
    { x: 0.86, y: 0.23, scale: 0.95, speed: 0.02, layer: 1 },
  ]
}

function createLeaves(): LeafSprite[] {
  const items: LeafSprite[] = []
  for (let i = 0; i < 22; i++) {
    const depth = i < 7 ? 0.55 + (i % 3) * 0.12 : i < 15 ? 0.9 + (i % 4) * 0.1 : 1.3 + (i % 3) * 0.14
    items.push({
      x: ((i * 0.183 + 0.05) % 1.2) - 0.1,
      y: ((i * 0.131 + 0.03) % 1.1) - 0.05,
      vx: (0.068 + (i % 5) * 0.016) * depth,
      vy: (0.018 + (i % 4) * 0.008) * depth,
      size: (7.5 + (i % 4) * 2.6) * depth,
      angle: i * 1.1,
      spin: 1.1 + (i % 5) * 0.4,
      tumble: i * 0.8,
      tumbleSpeed: 2.1 + (i % 4) * 0.6,
      depth,
      kind: i % 3 === 0 ? 'sakura' : 'leaf',
    })
  }
  return items
}

function createMotes(): ChakraMote[] {
  const motes: ChakraMote[] = []
  for (let i = 0; i < 26; i++) {
    const isChakra = i % 2 === 0
    motes.push({
      x: (i * 0.157 + 0.09) % 1,
      y: 0.18 + ((i * 0.119) % 0.78),
      vx: isChakra ? 0.024 + (i % 4) * 0.008 : 0.011 + (i % 4) * 0.005,
      vy: isChakra ? -(0.022 + (i % 3) * 0.009) : -(0.008 + (i % 3) * 0.004),
      radius: isChakra ? 3.8 + (i % 3) * 2.4 : 2.2 + (i % 3) * 1.5,
      phase: i * 0.9,
      kind: isChakra ? 'chakra' : 'sun',
    })
  }
  return motes
}

function createSteam(): SteamWisp[] {
  return [
    { x: 0.8, y: 0.72, vy: 0.032, radius: 22, phase: 0.2 },
    { x: 0.84, y: 0.68, vy: 0.028, radius: 26, phase: 1.7 },
    { x: 0.87, y: 0.74, vy: 0.036, radius: 20, phase: 3.1 },
    { x: 0.82, y: 0.64, vy: 0.03, radius: 28, phase: 4.5 },
  ]
}

function createMist(): MistPuff[] {
  return [
    { x: 0.14, y: 0.72, rx: 0.34, ry: 0.1, speed: 0.022, alpha: 0.36 },
    { x: 0.5, y: 0.68, rx: 0.4, ry: 0.12, speed: 0.018, alpha: 0.44 },
    { x: 0.82, y: 0.75, rx: 0.32, ry: 0.1, speed: 0.024, alpha: 0.34 },
    { x: 0.36, y: 0.84, rx: 0.44, ry: 0.13, speed: 0.026, alpha: 0.38 },
  ]
}

/**
 * Real-time 60fps 3D-parallax anime video background inspired by Naruto Ultimate
 * Ninja Storm Konoha title screens: gliding camera dolly/pan, drifting clouds,
 * Hokage mountain & dome tower, wooden village shops with swaying red chochin
 * lanterns, Ichiraku-style ramen stall with wind-rippling blue noren curtains &
 * rising steam, volumetric sunbeams, flying Konoha leaves, and blue chakra wisps.
 */
export function KonohaVideoBackground() {
  const { isDark } = usePlatform()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDarkRef = useRef(isDark)
  const isPausedRef = useRef(false)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    isDarkRef.current = isDark
  }, [isDark])

  useEffect(() => {
    isPausedRef.current = isPaused
  }, [isPaused])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const clouds = createClouds()
    const leaves = createLeaves()
    const motes = createMotes()
    const steam = createSteam()
    const mist = createMist()

    let width = 1280
    let height = 720
    let dpr = 1
    let rafId = 0
    let simTime = 1.8
    let lastStamp = performance.now()
    let nightMix = isDarkRef.current ? 1 : 0
    let targetPtrX = 0
    let targetPtrY = 0
    let ptrX = 0
    let ptrY = 0
    let isDocHidden = document.hidden

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(320, Math.round(rect.width || window.innerWidth))
      height = Math.max(320, Math.round(rect.height || window.innerHeight))
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    const onPointerMove = (e: PointerEvent) => {
      targetPtrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2
      targetPtrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const drawCloud = (cx: number, cy: number, s: number, nm: number, layer: 0 | 1) => {
      const puffs = [
        { ox: -62, oy: 10, r: 28 },
        { ox: -30, oy: -8, r: 40 },
        { ox: 12, oy: -14, r: 46 },
        { ox: 52, oy: -3, r: 34 },
        { ox: 82, oy: 12, r: 24 },
        { ox: 4, oy: 16, r: 36 },
      ]

      ctx.save()
      ctx.translate(cx, cy)
      ctx.scale(s, s * 0.68)

      // Cool underside shadow
      ctx.fillStyle =
        layer === 0
          ? lerpRgb([164, 218, 232], [86, 46, 88], nm, 0.58)
          : lerpRgb([196, 234, 238], [148, 62, 82], nm, 0.72)
      ctx.beginPath()
      for (const p of puffs) {
        ctx.moveTo(p.ox + p.r, p.oy + 8)
        ctx.arc(p.ox, p.oy + 8, p.r, 0, Math.PI * 2)
      }
      ctx.fill()

      // Bright sunlit anime cloud top
      ctx.fillStyle =
        layer === 0
          ? lerpRgb([248, 254, 250], [192, 98, 114], nm, 0.78)
          : lerpRgb([255, 254, 246], [244, 148, 108], nm, 0.86)
      ctx.beginPath()
      for (const p of puffs) {
        ctx.moveTo(p.ox + p.r * 0.88, p.oy - 2)
        ctx.arc(p.ox, p.oy - 2, p.r * 0.88, 0, Math.PI * 2)
      }
      ctx.fill()
      ctx.restore()
    }

    const drawChochinLantern = (
      anchorX: number,
      anchorY: number,
      cordLen: number,
      rx: number,
      ry: number,
      swingAngle: number,
      nm: number,
      t: number,
      seed: number,
      kanji?: string,
    ) => {
      const flicker = 0.88 + 0.12 * Math.sin(t * 4.4 + seed)
      ctx.save()
      ctx.translate(anchorX, anchorY)
      ctx.rotate(swingAngle)

      // Hanging rope
      ctx.strokeStyle = '#1e1410'
      ctx.lineWidth = Math.max(1.8, rx * 0.08)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(0, cordLen)
      ctx.stroke()

      const cy = cordLen + ry

      // Warm pulsing radial lantern light halo
      const glowRadius = ry * (2.6 + nm * 2.2) * flicker
      const glow = ctx.createRadialGradient(0, cy, rx * 0.2, 0, cy, glowRadius)
      glow.addColorStop(0, `rgba(255, 148, 66, ${(0.34 + nm * 0.5) * flicker})`)
      glow.addColorStop(0.42, `rgba(239, 68, 36, ${(0.16 + nm * 0.28) * flicker})`)
      glow.addColorStop(1, 'rgba(239, 68, 36, 0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(0, cy, glowRadius, 0, Math.PI * 2)
      ctx.fill()

      // Vermilion cel-shaded body
      const bodyGrad = ctx.createRadialGradient(-rx * 0.22, cy - ry * 0.16, rx * 0.1, 0, cy, ry * 1.15)
      bodyGrad.addColorStop(0, lerpRgb([255, 162, 92], [255, 214, 120], nm))
      bodyGrad.addColorStop(0.48, lerpRgb([224, 58, 36], [244, 82, 38], nm))
      bodyGrad.addColorStop(1, lerpRgb([128, 22, 18], [156, 26, 22], nm))

      ctx.fillStyle = bodyGrad
      ctx.strokeStyle = '#1f120d'
      ctx.lineWidth = Math.max(1.6, rx * 0.075)
      ctx.beginPath()
      ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Curved bamboo ribs
      ctx.strokeStyle = 'rgba(42, 12, 10, 0.42)'
      ctx.lineWidth = Math.max(1.1, rx * 0.045)
      for (const frac of [-0.52, -0.22, 0.08, 0.38, 0.64]) {
        const y = cy + ry * frac
        const halfW = rx * Math.sqrt(Math.max(0.05, 1 - frac * frac))
        ctx.beginPath()
        ctx.moveTo(-halfW * 0.96, y)
        ctx.quadraticCurveTo(0, y + ry * 0.08, halfW * 0.96, y)
        ctx.stroke()
      }

      // Traditional calligraphy brush character on large lanterns
      if (kanji && rx >= 18) {
        ctx.fillStyle = 'rgba(28, 10, 8, 0.72)'
        ctx.font = `900 ${Math.round(rx * 1.05)}px serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(kanji, 0, cy + 2)
      }

      // Black wooden collar caps
      const capW = rx * 0.56
      const capH = ry * 0.15
      ctx.fillStyle = '#1a1210'
      ctx.fillRect(-capW, cordLen - capH * 0.3, capW * 2, capH)
      ctx.fillRect(-capW * 0.9, cy + ry - capH * 0.65, capW * 1.8, capH)

      // Tassel
      ctx.strokeStyle = '#7c2d12'
      ctx.lineWidth = Math.max(1.4, rx * 0.07)
      ctx.beginPath()
      ctx.moveTo(0, cy + ry + capH * 0.3)
      ctx.lineTo(0, cy + ry + ry * 0.36)
      ctx.stroke()
      ctx.restore()
    }

    const drawRoofTiles = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      x3: number,
      y3: number,
      x4: number,
      y4: number,
      ribs: number,
      topColor: string,
      shadowColor: string,
      ribColor: string,
    ) => {
      const grad = ctx.createLinearGradient(x1, y1, x4, y4)
      grad.addColorStop(0, topColor)
      grad.addColorStop(1, shadowColor)
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.lineTo(x3, y3)
      ctx.lineTo(x4, y4)
      ctx.closePath()
      ctx.fill()

      ctx.strokeStyle = ribColor
      ctx.lineWidth = 1.7
      for (let i = 1; i < ribs; i++) {
        const f = i / ribs
        ctx.beginPath()
        ctx.moveTo(lerp(x1, x2, f), lerp(y1, y2, f))
        ctx.lineTo(lerp(x4, x3, f), lerp(y4, y3, f))
        ctx.stroke()
      }

      // Sunlit roof trim rim
      ctx.strokeStyle = 'rgba(255, 245, 214, 0.25)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x1, y1 + 1.5)
      ctx.lineTo(x2, y2 + 1.5)
      ctx.stroke()

      // Cel-shaded dark ink outline
      ctx.strokeStyle = '#221712'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.lineTo(x3, y3)
      ctx.lineTo(x4, y4)
      ctx.closePath()
      ctx.stroke()
    }

    const drawScene = (now: number, advance: boolean) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastStamp) / 1000))
      lastStamp = now

      const animate = advance && !reducedMotion && !isPausedRef.current && !isDocHidden
      if (animate) {
        simTime += dt
      }

      const targetNight = isDarkRef.current ? 1 : 0
      if (advance) {
        nightMix += (targetNight - nightMix) * Math.min(1, dt * 4.5)
        if (Math.abs(targetNight - nightMix) < 0.002) nightMix = targetNight
      } else {
        nightMix = targetNight
      }

      ptrX += (targetPtrX - ptrX) * Math.min(1, dt * 3.4)
      ptrY += (targetPtrY - ptrY) * Math.min(1, dt * 3.4)

      const t = simTime
      const nm = nightMix

      // Lively continuous 3D camera glide (push-in down street + horizontal weave)
      const camPanX =
        (Math.sin(t * 0.34) * 0.68 + Math.sin(t * 0.16 + 1.1) * 0.32) * width * 0.038 +
        ptrX * width * 0.018
      const camPanY = Math.cos(t * 0.26) * height * 0.017 + ptrY * height * 0.011
      const camDolly = Math.sin(t * 0.42) * 0.5 + 0.5 // smooth forward/back dolly loop
      const camRoll = Math.sin(t * 0.25 + 0.4) * 0.007

      const W = width
      const H = height
      const horizonY = H * 0.58

      ctx.save()
      ctx.scale(dpr, dpr)

      // ────────────────────────────────────────────────────────────────────────
      // LAYER 1: VIBRANT KONOHA SKY + SUN / CRIMSON TSUKUYOMI MOON (Depth 0.1)
      // ────────────────────────────────────────────────────────────────────────
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY * 1.16)
      skyGrad.addColorStop(0, lerpRgb([34, 166, 208], [20, 14, 48], nm))
      skyGrad.addColorStop(0.36, lerpRgb([98, 214, 234], [58, 26, 78], nm))
      skyGrad.addColorStop(0.74, lerpRgb([194, 240, 228], [164, 52, 72], nm))
      skyGrad.addColorStop(1, lerpRgb([248, 238, 198], [238, 128, 68], nm))
      ctx.fillStyle = skyGrad
      ctx.fillRect(0, 0, W, H)

      const orbX = W * 0.77 - camPanX * 0.12
      const orbY = H * 0.17 - camPanY * 0.12

      if (nm < 0.98) {
        const sunAlpha = 1 - nm
        const sunGlow = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, W * 0.4)
        sunGlow.addColorStop(0, `rgba(255, 254, 236, ${(0.96 * sunAlpha).toFixed(3)})`)
        sunGlow.addColorStop(0.18, `rgba(255, 242, 184, ${(0.58 * sunAlpha).toFixed(3)})`)
        sunGlow.addColorStop(0.55, `rgba(255, 226, 144, ${(0.2 * sunAlpha).toFixed(3)})`)
        sunGlow.addColorStop(1, 'rgba(255, 226, 144, 0)')
        ctx.fillStyle = sunGlow
        ctx.fillRect(0, 0, W, H * 0.78)
      }

      if (nm > 0.02) {
        const moonR = Math.min(W, H) * 0.066
        const moonAura = ctx.createRadialGradient(orbX, orbY, moonR * 0.4, orbX, orbY, moonR * 4.5)
        moonAura.addColorStop(0, `rgba(239, 68, 68, ${(0.58 * nm).toFixed(3)})`)
        moonAura.addColorStop(0.45, `rgba(185, 28, 28, ${(0.24 * nm).toFixed(3)})`)
        moonAura.addColorStop(1, 'rgba(127, 29, 29, 0)')
        ctx.fillStyle = moonAura
        ctx.beginPath()
        ctx.arc(orbX, orbY, moonR * 4.5, 0, Math.PI * 2)
        ctx.fill()

        ctx.save()
        ctx.globalAlpha = nm
        const discGrad = ctx.createRadialGradient(
          orbX - moonR * 0.2,
          orbY - moonR * 0.2,
          moonR * 0.1,
          orbX,
          orbY,
          moonR,
        )
        discGrad.addColorStop(0, '#ff7373')
        discGrad.addColorStop(0.55, '#dc2626')
        discGrad.addColorStop(1, '#7f1d1d')
        ctx.fillStyle = discGrad
        ctx.beginPath()
        ctx.arc(orbX, orbY, moonR, 0, Math.PI * 2)
        ctx.fill()

        ctx.translate(orbX, orbY)
        ctx.rotate(t * 0.14)
        ctx.strokeStyle = 'rgba(18, 4, 10, 0.58)'
        ctx.lineWidth = 1.5
        for (const rFrac of [0.32, 0.56, 0.78]) {
          ctx.beginPath()
          ctx.arc(0, 0, moonR * rFrac, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.fillStyle = 'rgba(18, 4, 10, 0.68)'
        ctx.beginPath()
        ctx.arc(0, 0, moonR * 0.1, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // ────────────────────────────────────────────────────────────────────────
      // LAYER 2: CONTINUOUS DRIFTING CLOUDS (Depth 0.18)
      // ────────────────────────────────────────────────────────────────────────
      for (const c of clouds) {
        if (animate) {
          c.x += c.speed * dt
          if (c.x > 1.24) c.x = -0.24
        }
        const depth = c.layer === 0 ? 0.14 : 0.24
        drawCloud(
          c.x * W - camPanX * depth,
          c.y * H - camPanY * depth,
          c.scale * (W / 1280) * (1 + camDolly * 0.03),
          nm,
          c.layer,
        )
      }

      // ────────────────────────────────────────────────────────────────────────
      // LAYER 3: HOKAGE MOUNTAIN RIDGE + ICONIC KONOHA DOME TOWER (Depth 0.28)
      // ────────────────────────────────────────────────────────────────────────
      ctx.save()
      const farScale = 1 + camDolly * 0.045
      ctx.translate(W * 0.5 - camPanX * 0.28, horizonY - camPanY * 0.26)
      ctx.scale(farScale, farScale)
      ctx.translate(-W * 0.5, -horizonY)

      // Distant forested Konoha mountain ridge
      ctx.fillStyle = lerpRgb([112, 162, 146], [68, 40, 68], nm)
      ctx.beginPath()
      ctx.moveTo(-W * 0.12, horizonY + H * 0.08)
      ctx.lineTo(W * 0.05, horizonY - H * 0.16)
      ctx.quadraticCurveTo(W * 0.18, horizonY - H * 0.24, W * 0.31, horizonY - H * 0.14)
      ctx.quadraticCurveTo(W * 0.46, horizonY - H * 0.22, W * 0.62, horizonY - H * 0.14)
      ctx.quadraticCurveTo(W * 0.78, horizonY - H * 0.22, W * 0.92, horizonY - H * 0.15)
      ctx.lineTo(W * 1.12, horizonY - H * 0.11)
      ctx.lineTo(W * 1.12, horizonY + H * 0.1)
      ctx.closePath()
      ctx.fill()

      // Iconic Konoha Hokage Mansion Dome Tower (framed visibly in upper-right sky!)
      const domeX = W * 0.69
      const domeBaseY = horizonY - H * 0.04
      const domeR = Math.min(W, H) * 0.125

      const towerGrad = ctx.createLinearGradient(domeX - domeR, domeBaseY, domeX + domeR, domeBaseY)
      towerGrad.addColorStop(0, lerpRgb([172, 174, 152], [74, 48, 74], nm))
      towerGrad.addColorStop(0.55, lerpRgb([214, 210, 184], [116, 62, 82], nm))
      towerGrad.addColorStop(1, lerpRgb([238, 232, 204], [164, 82, 82], nm))
      ctx.fillStyle = towerGrad
      ctx.fillRect(domeX - domeR * 0.88, domeBaseY - domeR * 0.85, domeR * 1.76, domeR * 1.1)

      // Curved Hokage Mansion Dome
      ctx.fillStyle = lerpRgb([144, 134, 110], [92, 46, 64], nm)
      ctx.strokeStyle = 'rgba(28, 16, 24, 0.55)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.arc(domeX, domeBaseY - domeR * 0.82, domeR * 0.94, Math.PI, 0)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      // Signature Crimson Band on Hokage Dome
      ctx.fillStyle = lerpRgb([186, 66, 52], [218, 48, 52], nm)
      ctx.fillRect(domeX - domeR * 0.94, domeBaseY - domeR * 0.9, domeR * 1.88, domeR * 0.15)

      // Golden rooftop finial & spire seated directly on top of the dome
      const domeTopY = domeBaseY - domeR * 1.76
      ctx.fillStyle = lerpRgb([232, 204, 138], [250, 168, 86], nm)
      ctx.fillRect(domeX - domeR * 0.04, domeTopY - domeR * 0.24, domeR * 0.08, domeR * 0.26)
      ctx.beginPath()
      ctx.arc(domeX, domeTopY - domeR * 0.06, domeR * 0.11, 0, Math.PI * 2)
      ctx.fill()

      // Distant village rooftops along sunlit horizon
      ctx.fillStyle = lerpRgb([132, 156, 140], [56, 36, 62], nm)
      for (const [sx, sw, sh] of [
        [0.29, 0.09, 0.075],
        [0.39, 0.11, 0.06],
        [0.51, 0.1, 0.055],
        [0.6, 0.12, 0.07],
      ]) {
        const bx = W * sx
        const bw = W * sw
        const bh = H * sh
        ctx.fillRect(bx, horizonY - bh, bw, bh + H * 0.05)
        ctx.beginPath()
        ctx.moveTo(bx - bw * 0.12, horizonY - bh + 2)
        ctx.lineTo(bx + bw * 0.5, horizonY - bh - bh * 0.44)
        ctx.lineTo(bx + bw * 1.12, horizonY - bh + 2)
        ctx.closePath()
        ctx.fill()
      }

      // Iconic cylindrical Konoha water tower (left-center skyline like Image 1!)
      const wtX = W * 0.35
      const wtY = horizonY - H * 0.05
      const wtW = W * 0.045
      const wtH = H * 0.155
      ctx.fillStyle = lerpRgb([144, 180, 178], [72, 48, 82], nm)
      ctx.fillRect(wtX - wtW * 0.5, wtY - wtH * 0.4, wtW, wtH)
      ctx.fillStyle = lerpRgb([172, 206, 198], [108, 68, 98], nm)
      ctx.beginPath()
      ctx.ellipse(wtX, wtY - wtH * 0.4, wtW * 0.54, wtW * 0.24, 0, Math.PI, 0)
      ctx.fill()
      ctx.restore()

      // ────────────────────────────────────────────────────────────────────────
      // LAYER 4: SUNLIT SANDY KONOHA STREET + MIDGROUND SHOPS (Depth 0.56)
      // ────────────────────────────────────────────────────────────────────────
      ctx.save()
      const midScale = 1 + camDolly * 0.08
      ctx.translate(W * 0.5 - camPanX * 0.56, horizonY - camPanY * 0.48)
      ctx.rotate(camRoll * 0.45)
      ctx.scale(midScale, midScale)
      ctx.translate(-W * 0.5, -horizonY)

      // Sunlit sandy village avenue
      const roadGrad = ctx.createLinearGradient(0, horizonY - H * 0.03, 0, H * 1.12)
      roadGrad.addColorStop(0, lerpRgb([244, 228, 186], [156, 82, 74], nm))
      roadGrad.addColorStop(0.32, lerpRgb([216, 190, 144], [94, 54, 62], nm))
      roadGrad.addColorStop(0.72, lerpRgb([180, 148, 104], [54, 34, 48], nm))
      roadGrad.addColorStop(1, lerpRgb([138, 110, 76], [30, 18, 32], nm))
      ctx.fillStyle = roadGrad
      ctx.fillRect(-W * 0.15, horizonY - H * 0.02, W * 1.3, H * 0.58)

      // Perspective curb shadows
      ctx.fillStyle = lerpRgb([106, 84, 58], [20, 12, 28], nm, 0.34)
      ctx.beginPath()
      ctx.moveTo(-W * 0.1, H * 1.05)
      ctx.lineTo(W * 0.38, horizonY + H * 0.02)
      ctx.lineTo(W * 0.24, horizonY + H * 0.02)
      ctx.lineTo(-W * 0.1, H * 0.72)
      ctx.closePath()
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(W * 1.1, H * 1.05)
      ctx.lineTo(W * 0.64, horizonY + H * 0.02)
      ctx.lineTo(W * 0.78, horizonY + H * 0.02)
      ctx.lineTo(W * 1.1, H * 0.74)
      ctx.closePath()
      ctx.fill()

      // Left Midground Wooden Townhouse
      ctx.fillStyle = lerpRgb([152, 138, 110], [64, 40, 56], nm)
      ctx.strokeStyle = '#281e16'
      ctx.lineWidth = 1.8
      ctx.beginPath()
      ctx.moveTo(W * 0.19, H * 0.32)
      ctx.lineTo(W * 0.34, H * 0.42)
      ctx.lineTo(W * 0.34, H * 0.7)
      ctx.lineTo(W * 0.19, H * 0.77)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      // Warm shoji window
      ctx.fillStyle = lerpRgb([228, 228, 202], [255, 192, 92], nm, 0.92)
      ctx.beginPath()
      ctx.moveTo(W * 0.22, H * 0.41)
      ctx.lineTo(W * 0.31, H * 0.46)
      ctx.lineTo(W * 0.31, H * 0.56)
      ctx.lineTo(W * 0.22, H * 0.54)
      ctx.closePath()
      ctx.fill()

      drawRoofTiles(
        W * 0.17,
        H * 0.31,
        W * 0.355,
        H * 0.415,
        W * 0.365,
        H * 0.45,
        W * 0.18,
        H * 0.36,
        8,
        lerpRgb([98, 114, 84], [54, 40, 56], nm),
        lerpRgb([58, 70, 50], [30, 22, 36], nm),
        'rgba(24,18,14,0.38)',
      )

      // Midground swinging red lantern (clearly visible in left midground!)
      drawChochinLantern(
        W * 0.245,
        H * 0.375,
        H * 0.025,
        W * 0.013,
        H * 0.03,
        Math.sin(t * 2.0 + 1.4) * 0.1,
        nm,
        t,
        2.1,
      )

      // Right Midground Shop
      ctx.fillStyle = lerpRgb([152, 134, 104], [64, 40, 56], nm)
      ctx.beginPath()
      ctx.moveTo(W * 0.65, H * 0.43)
      ctx.lineTo(W * 0.79, H * 0.34)
      ctx.lineTo(W * 0.79, H * 0.73)
      ctx.lineTo(W * 0.65, H * 0.69)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      drawRoofTiles(
        W * 0.635,
        H * 0.425,
        W * 0.805,
        H * 0.325,
        W * 0.81,
        H * 0.365,
        W * 0.642,
        H * 0.455,
        8,
        lerpRgb([112, 102, 78], [58, 40, 56], nm),
        lerpRgb([66, 60, 44], [32, 22, 36], nm),
        'rgba(24,18,14,0.38)',
      )

      // Glowing golden atmospheric haze down center of street
      const centerGlow = ctx.createRadialGradient(
        W * 0.5,
        horizonY + H * 0.01,
        W * 0.02,
        W * 0.5,
        horizonY + H * 0.01,
        W * 0.42,
      )
      centerGlow.addColorStop(0, lerpRgb([255, 252, 226], [248, 142, 78], nm, 0.76))
      centerGlow.addColorStop(0.52, lerpRgb([246, 238, 206], [164, 62, 76], nm, 0.34))
      centerGlow.addColorStop(1, 'rgba(255, 245, 210, 0)')
      ctx.fillStyle = centerGlow
      ctx.fillRect(-W * 0.1, horizonY - H * 0.24, W * 1.2, H * 0.54)
      ctx.restore()

      // ────────────────────────────────────────────────────────────────────────
      // LAYER 5: FOREGROUND KONOHA SHOPS + LANTERNS + ICHIRAKU RAMEN (Depth 1.0)
      // Framed cleanly along left & right edges so all signature details stay visible!
      // ────────────────────────────────────────────────────────────────────────
      ctx.save()
      const fgScale = 1.02 + camDolly * 0.1
      ctx.translate(W * 0.5 - camPanX * 0.95, H * 0.5 - camPanY * 0.82)
      ctx.rotate(camRoll)
      ctx.scale(fgScale, fgScale)
      ctx.translate(-W * 0.5, -H * 0.5)

      // ── LEFT FOREGROUND TWO-STORY KONOHA TOWNHOUSE ──
      const leftWallGrad = ctx.createLinearGradient(-W * 0.04, 0, W * 0.22, 0)
      leftWallGrad.addColorStop(0, lerpRgb([104, 88, 62], [40, 26, 36], nm))
      leftWallGrad.addColorStop(0.65, lerpRgb([152, 134, 100], [64, 40, 52], nm))
      leftWallGrad.addColorStop(1, lerpRgb([124, 110, 82], [50, 32, 44], nm))
      ctx.fillStyle = leftWallGrad
      ctx.strokeStyle = '#221710'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(-W * 0.05, H * 0.02)
      ctx.lineTo(W * 0.22, H * 0.32)
      ctx.lineTo(W * 0.22, H * 0.85)
      ctx.lineTo(-W * 0.05, H * 1.04)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      // Wainscoting lower timber boards
      ctx.fillStyle = lerpRgb([112, 88, 56], [46, 28, 36], nm)
      ctx.beginPath()
      ctx.moveTo(-W * 0.05, H * 0.7)
      ctx.lineTo(W * 0.22, H * 0.69)
      ctx.lineTo(W * 0.22, H * 0.85)
      ctx.lineTo(-W * 0.05, H * 1.04)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      // Glowing shoji balcony window
      ctx.fillStyle = lerpRgb([204, 214, 188], [255, 186, 86], nm, 0.94)
      ctx.beginPath()
      ctx.moveTo(W * 0.075, H * 0.33)
      ctx.lineTo(W * 0.195, H * 0.41)
      ctx.lineTo(W * 0.195, H * 0.57)
      ctx.lineTo(W * 0.075, H * 0.55)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      ctx.strokeStyle = lerpRgb([62, 50, 36], [46, 26, 24], nm)
      ctx.lineWidth = 1.6
      for (const f of [0.33, 0.66]) {
        const mx = lerp(W * 0.075, W * 0.195, f)
        ctx.beginPath()
        ctx.moveTo(mx, lerp(H * 0.33, H * 0.41, f))
        ctx.lineTo(mx, lerp(H * 0.55, H * 0.57, f))
        ctx.stroke()
      }

      // Balcony railing
      ctx.strokeStyle = lerpRgb([68, 82, 58], [38, 30, 38], nm)
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(W * 0.068, H * 0.49)
      ctx.lineTo(W * 0.202, H * 0.53)
      ctx.stroke()

      // Teal-green tiled lower shop awning
      drawRoofTiles(
        W * 0.075,
        H * 0.59,
        W * 0.245,
        H * 0.615,
        W * 0.232,
        H * 0.655,
        W * 0.058,
        H * 0.645,
        9,
        lerpRgb([98, 156, 134], [54, 72, 78], nm),
        lerpRgb([54, 92, 78], [28, 40, 48], nm),
        'rgba(18,26,22,0.45)',
      )

      // Grand Upper Slanted Tiled Roof Overhang (Left)
      drawRoofTiles(
        -W * 0.05,
        -H * 0.03,
        W * 0.238,
        H * 0.31,
        W * 0.208,
        H * 0.38,
        -W * 0.06,
        H * 0.13,
        14,
        lerpRgb([128, 122, 82], [66, 46, 56], nm),
        lerpRgb([72, 68, 46], [34, 24, 34], nm),
        'rgba(24,18,12,0.46)',
      )

      // Iconic Big Red Chochin Lantern hanging clearly visible on Upper-Left Eaves!
      drawChochinLantern(
        W * 0.105,
        H * 0.145,
        H * 0.04,
        W * 0.025,
        H * 0.072,
        Math.sin(t * 1.65) * 0.095,
        nm,
        t,
        0.5,
        '忍',
      )

      // ── RIGHT FOREGROUND ICHIRAKU-STYLE RAMEN STALL ──
      const ramenInterior = ctx.createLinearGradient(W * 0.72, H * 0.52, W * 0.96, H * 0.86)
      ramenInterior.addColorStop(0, lerpRgb([52, 42, 32], [86, 44, 24], nm))
      ramenInterior.addColorStop(0.5, lerpRgb([78, 58, 40], [156, 82, 38], nm))
      ramenInterior.addColorStop(1, lerpRgb([36, 28, 22], [50, 28, 22], nm))
      ctx.fillStyle = ramenInterior
      ctx.strokeStyle = '#201610'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(W * 0.72, H * 0.51)
      ctx.lineTo(W * 1.05, H * 0.37)
      ctx.lineTo(W * 1.05, H * 1.0)
      ctx.lineTo(W * 0.72, H * 0.84)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      // Warm golden interior ramen stall light
      const ramenGlow = ctx.createRadialGradient(
        W * 0.83,
        H * 0.69,
        W * 0.01,
        W * 0.83,
        H * 0.71,
        W * 0.2,
      )
      ramenGlow.addColorStop(0, `rgba(255, 206, 114, ${(0.38 + nm * 0.52).toFixed(3)})`)
      ramenGlow.addColorStop(0.58, `rgba(249, 115, 22, ${(0.14 + nm * 0.28).toFixed(3)})`)
      ramenGlow.addColorStop(1, 'rgba(249, 115, 22, 0)')
      ctx.fillStyle = ramenGlow
      ctx.fillRect(W * 0.66, H * 0.52, W * 0.36, H * 0.42)

      // Rising warm ramen steam curling under the awning
      for (const st of steam) {
        if (animate) {
          st.y -= st.vy * dt
          if (st.y < 0.52) st.y = 0.76
        }
        const sx = (st.x + Math.sin(t * 1.8 + st.phase) * 0.012) * W
        const sy = st.y * H
        const fade = Math.max(0, 1 - Math.abs(st.y - 0.64) / 0.14)
        const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, st.radius)
        sg.addColorStop(0, `rgba(255, 248, 232, ${(0.22 * fade).toFixed(3)})`)
        sg.addColorStop(1, 'rgba(255, 248, 232, 0)')
        ctx.fillStyle = sg
        ctx.beginPath()
        ctx.arc(sx, sy, st.radius, 0, Math.PI * 2)
        ctx.fill()
      }

      // Wooden counter stools tucked underneath
      ctx.fillStyle = lerpRgb([88, 68, 48], [52, 36, 30], nm)
      ctx.strokeStyle = '#1e140e'
      ctx.lineWidth = 1.6
      for (const sx of [0.765, 0.82]) {
        const x = W * sx
        const y = H * 0.79
        ctx.fillRect(x - W * 0.012, y, W * 0.024, H * 0.016)
        ctx.fillRect(x - W * 0.005, y + H * 0.016, W * 0.01, H * 0.058)
        ctx.strokeRect(x - W * 0.012, y, W * 0.024, H * 0.016)
      }

      // Lattice sliding door & warm window on right
      ctx.fillStyle = lerpRgb([154, 134, 100], [92, 58, 46], nm)
      ctx.beginPath()
      ctx.moveTo(W * 0.875, H * 0.56)
      ctx.lineTo(W * 0.99, H * 0.54)
      ctx.lineTo(W * 0.99, H * 0.94)
      ctx.lineTo(W * 0.875, H * 0.88)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = lerpRgb([230, 220, 190], [255, 198, 102], nm)
      ctx.beginPath()
      ctx.moveTo(W * 0.888, H * 0.66)
      ctx.lineTo(W * 0.968, H * 0.65)
      ctx.lineTo(W * 0.968, H * 0.78)
      ctx.lineTo(W * 0.888, H * 0.76)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#2c2016'
      ctx.lineWidth = 1.4
      for (let i = 1; i <= 5; i++) {
        const lx = lerp(W * 0.888, W * 0.968, i / 6)
        ctx.beginPath()
        ctx.moveTo(lx, H * 0.655)
        ctx.lineTo(lx, H * 0.775)
        ctx.stroke()
      }

      // 4 Wind-Rippling Navy-Blue Noren Curtains
      const norenStartX = W * 0.725
      const norenEndX = W * 0.925
      const norenTopY1 = H * 0.565
      const norenTopY2 = H * 0.54
      const norenCount = 4
      const norenGap = W * 0.004
      const panelW = (norenEndX - norenStartX - norenGap * (norenCount - 1)) / norenCount

      for (let i = 0; i < norenCount; i++) {
        const px1 = norenStartX + i * (panelW + norenGap)
        const px2 = px1 + panelW
        const f1 = (px1 - norenStartX) / (norenEndX - norenStartX)
        const f2 = (px2 - norenStartX) / (norenEndX - norenStartX)
        const topY1 = lerp(norenTopY1, norenTopY2, f1)
        const topY2 = lerp(norenTopY1, norenTopY2, f2)
        const clothH = H * (0.145 + f1 * 0.018)

        const flutter =
          Math.sin(t * 3.1 + i * 0.88) * W * 0.01 + Math.cos(t * 1.7 + i) * W * 0.0035
        const lift = Math.abs(flutter) * 0.35

        const clothGrad = ctx.createLinearGradient(px1, topY1, px2, topY1 + clothH)
        clothGrad.addColorStop(0, lerpRgb([32, 88, 164], [24, 62, 128], nm))
        clothGrad.addColorStop(0.55, lerpRgb([22, 66, 134], [18, 46, 98], nm))
        clothGrad.addColorStop(1, lerpRgb([42, 102, 178], [34, 76, 146], nm))

        ctx.fillStyle = clothGrad
        ctx.strokeStyle = '#141e33'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.moveTo(px1, topY1)
        ctx.lineTo(px2, topY2)
        ctx.quadraticCurveTo(
          px2 + flutter * 0.5,
          topY2 + clothH * 0.55,
          px2 + flutter,
          topY2 + clothH - lift,
        )
        ctx.lineTo(px1 + flutter * 0.92, topY1 + clothH - lift)
        ctx.quadraticCurveTo(px1 + flutter * 0.45, topY1 + clothH * 0.55, px1, topY1)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Stylized shinobi swirl crest on noren cloth
        const cx = (px1 + px2) * 0.5 + flutter * 0.48
        const cy = (topY1 + topY2) * 0.5 + clothH * 0.52
        const er = Math.min(panelW, clothH) * 0.25
        ctx.strokeStyle = lerpRgb([238, 220, 162], [252, 224, 142], nm, 0.88)
        ctx.lineWidth = 1.7
        ctx.beginPath()
        ctx.arc(cx, cy, er, 0.2, Math.PI * 1.65)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(cx, cy, er * 0.48, 0.8, Math.PI * 2.1)
        ctx.stroke()
      }

      // Slanted Ribbed Wooden Ramen Stall Awning
      drawRoofTiles(
        W * 0.682,
        H * 0.53,
        W * 1.06,
        H * 0.31,
        W * 1.07,
        H * 0.43,
        W * 0.672,
        H * 0.582,
        15,
        lerpRgb([184, 158, 112], [96, 62, 58], nm),
        lerpRgb([112, 94, 68], [48, 30, 38], nm),
        'rgba(32, 22, 14, 0.52)',
      )

      // Ramen corner pillar + iconic swinging red lantern hanging visibly beside blue curtains!
      ctx.fillStyle = lerpRgb([90, 70, 48], [40, 26, 30], nm)
      ctx.fillRect(W * 0.71, H * 0.56, W * 0.016, H * 0.28)

      drawChochinLantern(
        W * 0.895,
        H * 0.425,
        H * 0.032,
        W * 0.021,
        H * 0.06,
        Math.sin(t * 1.9 + 2.3) * 0.1,
        nm,
        t,
        3.4,
        '楽',
      )
      ctx.restore()

      // ────────────────────────────────────────────────────────────────────────
      // LAYER 6: VOLUMETRIC GOD-RAYS + STREET MIST + CHAKRA WISPS + 3D LEAVES
      // ────────────────────────────────────────────────────────────────────────
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (let i = 0; i < 4; i++) {
        const beamPhase = Math.sin(t * 0.55 + i * 1.6)
        const bx = W * (0.4 + i * 0.16) + beamPhase * W * 0.045 - camPanX * 0.35
        const beamW = W * (0.095 + (i % 2) * 0.05)
        const alpha = (0.12 + 0.06 * (beamPhase * 0.5 + 0.5)) * lerp(1, 0.52, nm)

        const rayGrad = ctx.createLinearGradient(bx + W * 0.18, 0, bx - W * 0.14, H * 0.92)
        rayGrad.addColorStop(0, lerpRgb([255, 252, 214], [251, 146, 60], nm, alpha * 1.4))
        rayGrad.addColorStop(0.55, lerpRgb([255, 238, 174], [239, 68, 68], nm, alpha * 0.58))
        rayGrad.addColorStop(1, 'rgba(255, 240, 190, 0)')

        ctx.fillStyle = rayGrad
        ctx.beginPath()
        ctx.moveTo(bx + W * 0.14, -H * 0.05)
        ctx.lineTo(bx + W * 0.14 + beamW, -H * 0.05)
        ctx.lineTo(bx - W * 0.22 + beamW * 1.6, H * 1.02)
        ctx.lineTo(bx - W * 0.22, H * 1.02)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()

      // Rolling sunlit street mist
      for (const m of mist) {
        if (animate) {
          m.x += m.speed * dt
          if (m.x > 1.35) m.x = -0.35
        }
        const mx = m.x * W - camPanX * 0.72
        const my = m.y * H - camPanY * 0.55
        const rad = m.rx * W
        const mg = ctx.createRadialGradient(mx, my, rad * 0.08, mx, my, rad)
        mg.addColorStop(0, lerpRgb([255, 248, 218], [214, 102, 74], nm, m.alpha * 0.58))
        mg.addColorStop(1, 'rgba(255, 244, 210, 0)')
        ctx.fillStyle = mg
        ctx.save()
        ctx.translate(mx, my)
        ctx.scale(1, m.ry / m.rx)
        ctx.beginPath()
        ctx.arc(0, 0, rad, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Luminous Cyan Rasengan Chakra Wisps & Golden Sun Dust Motes
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (const p of motes) {
        if (animate) {
          p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 0.01) * dt
          p.y += (p.vy + Math.cos(t * 1.6 + p.phase) * 0.006) * dt
          if (p.x > 1.08) p.x = -0.06
          if (p.y < 0.08) {
            p.y = 0.96
            p.x = (p.x + 0.37) % 1
          }
        }
        const px = p.x * W - camPanX * 1.15
        const py = p.y * H - camPanY * 0.95
        const pulse = 0.65 + 0.35 * Math.sin(t * 3.4 + p.phase)
        const r = p.radius * (p.kind === 'chakra' ? 4.2 : 2.8) * pulse

        const g = ctx.createRadialGradient(px, py, 0.5, px, py, r)
        if (p.kind === 'chakra') {
          g.addColorStop(0, `rgba(232, 252, 255, ${(0.92 * pulse).toFixed(3)})`)
          g.addColorStop(0.35, `rgba(56, 189, 248, ${(0.62 * pulse).toFixed(3)})`)
          g.addColorStop(1, 'rgba(14, 165, 233, 0)')
        } else {
          g.addColorStop(0, `rgba(255, 250, 206, ${(0.76 * pulse).toFixed(3)})`)
          g.addColorStop(0.45, `rgba(251, 191, 36, ${(0.36 * pulse).toFixed(3)})`)
          g.addColorStop(1, 'rgba(251, 191, 36, 0)')
        }
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(px, py, r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      // Wind-swept 3D Konoha Leaves & Sakura Petals
      for (const lf of leaves) {
        if (animate) {
          lf.x += (lf.vx + Math.sin(t * 1.5 + lf.tumble) * 0.015) * dt
          lf.y += (lf.vy + Math.cos(t * 1.8 + lf.tumble) * 0.012) * dt
          lf.angle += lf.spin * dt
          lf.tumble += lf.tumbleSpeed * dt
          if (lf.x > 1.14) {
            lf.x = -0.08
            lf.y = (lf.y + 0.29) % 0.95
          }
          if (lf.y > 1.08) {
            lf.y = -0.06
            lf.x = (lf.x + 0.21) % 0.9
          }
        }

        const lx = lf.x * W - camPanX * lf.depth
        const ly = lf.y * H - camPanY * lf.depth
        const flipY = Math.max(0.22, Math.abs(Math.cos(lf.tumble)))

        ctx.save()
        ctx.translate(lx, ly)
        ctx.rotate(lf.angle)
        ctx.scale(1, flipY)
        ctx.globalAlpha = lf.depth > 1.2 ? 0.74 : 0.88

        const s = lf.size
        if (lf.kind === 'leaf') {
          ctx.fillStyle = lerpRgb([74, 174, 94], [244, 128, 56], nm)
          ctx.strokeStyle = 'rgba(20, 28, 18, 0.72)'
          ctx.lineWidth = 1.15
          ctx.beginPath()
          ctx.moveTo(-s, 0)
          ctx.quadraticCurveTo(0, -s * 0.72, s, 0)
          ctx.quadraticCurveTo(0, s * 0.72, -s, 0)
          ctx.fill()
          ctx.stroke()

          ctx.strokeStyle = 'rgba(240, 253, 224, 0.65)'
          ctx.lineWidth = 0.9
          ctx.beginPath()
          ctx.moveTo(-s * 0.8, 0)
          ctx.lineTo(s * 0.75, 0)
          ctx.stroke()
        } else {
          ctx.fillStyle = lerpRgb([255, 188, 210], [251, 113, 133], nm)
          ctx.beginPath()
          ctx.moveTo(0, -s * 0.7)
          ctx.quadraticCurveTo(s * 0.85, 0, 0, s * 0.75)
          ctx.quadraticCurveTo(-s * 0.85, 0, 0, -s * 0.7)
          ctx.fill()
        }
        ctx.restore()
      }

      // Soft cinematic framing vignette
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.44, W * 0.24, W * 0.5, H * 0.5, W * 0.78)
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)')
      vig.addColorStop(1, lerpRgb([18, 24, 32], [8, 4, 16], nm, 0.28 + nm * 0.16))
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, W, H)

      ctx.restore()
    }

    // Immediate synchronous first paint — zero blank/grey flash on load!
    drawScene(performance.now(), false)

    const tick = (now: number) => {
      drawScene(now, true)
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const onVisibilityChange = () => {
      isDocHidden = document.hidden
      if (!isDocHidden) {
        lastStamp = performance.now()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick)
    }

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
        <canvas ref={canvasRef} className="block h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/15 via-transparent to-slate-950/35 dark:from-[#090512]/30 dark:via-transparent dark:to-[#090512]/50" />
      </div>

      {/* Minimal Floating Cloud Play/Pause Motion Control */}
      <button
        type="button"
        onClick={() => setIsPaused((prev) => !prev)}
        aria-label={isPaused ? 'Resume live village background' : 'Pause live village background'}
        title={isPaused ? 'Resume live background' : 'Pause live background'}
        className="fixed bottom-4 right-4 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-950/30 dark:border-amber-300/45 bg-white/85 dark:bg-[#160e24]/84 backdrop-blur-md text-slate-900 dark:text-amber-300 shadow-[0_8px_22px_rgba(15,23,42,0.45)] hover:bg-orange-500 hover:text-white hover:scale-105 transition-all cursor-pointer"
      >
        {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
      </button>
    </>
  )
}
