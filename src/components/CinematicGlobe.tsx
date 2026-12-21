import { useEffect, useRef } from 'react'
import borderData from '../data/globe/borders.json'

type BorderLine = number[][][]
type City = { name: string; lng: number; lat: number; color: string }
type Vec3 = { x: number; y: number; z: number }

const CITIES: City[] = [
  { name: 'Dubai', lng: 55.27, lat: 25.2, color: '#f0ce93' },
  { name: 'London', lng: -0.12, lat: 51.5, color: '#b8f1df' },
  { name: 'Toronto', lng: -79.38, lat: 43.65, color: '#d9e9df' },
]
const ROUTES = [[0, 1], [1, 2], [0, 2]]
const TAU = Math.PI * 2
let cachedRotation = Number.NaN
let cachedCos = 1
let cachedSin = 0

function randomSource(seed: number) {
  let value = seed >>> 0
  return () => {
    value += 0x6D2B79F5
    let t = value
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function vector(lng: number, lat: number): Vec3 {
  const lambda = lng * Math.PI / 180
  const phi = lat * Math.PI / 180
  return { x: Math.cos(phi) * Math.sin(lambda), y: Math.sin(phi), z: Math.cos(phi) * Math.cos(lambda) }
}

function rotated(point: Vec3, rotation: number): Vec3 {
  if (rotation !== cachedRotation) {
    const angle = rotation * Math.PI / 180
    cachedRotation = rotation
    cachedCos = Math.cos(angle)
    cachedSin = Math.sin(angle)
  }
  return { x: point.x * cachedCos + point.z * cachedSin, y: point.y, z: point.z * cachedCos - point.x * cachedSin }
}

const ROUTE_DATA = ROUTES.map(([fromIndex, toIndex]) => {
  const from = vector(CITIES[fromIndex].lng, CITIES[fromIndex].lat)
  const to = vector(CITIES[toIndex].lng, CITIES[toIndex].lat)
  const dot = Math.max(-1, Math.min(1, from.x * to.x + from.y * to.y + from.z * to.z))
  const angle = Math.acos(dot)
  return { from, to, angle, sin: Math.sin(angle) }
})

function arcPoint(routeIndex: number, progress: number, rotation: number) {
  const { from, to, angle, sin } = ROUTE_DATA[routeIndex]
  const left = Math.sin((1 - progress) * angle) / sin
  const right = Math.sin(progress * angle) / sin
  return rotated({
    x: from.x * left + to.x * right,
    y: from.y * left + to.y * right,
    z: from.z * left + to.z * right,
  }, rotation)
}

export default function CinematicGlobe() {
  const holderRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const holder = holderRef.current
    if (!holder) return
    const borders = borderData as BorderLine
    const borderVectors = borders.map((line) => line.map(([lng, lat]) => vector(lng, lat)))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const capture = new URLSearchParams(window.location.search).has('capture')
    const composed = reduced || capture
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
    const random = randomSource(731)
    const stars = Array.from({ length: holder.clientWidth < 600 ? 42 : 72 }, () => ({ x: random(), y: random(), r: 0.35 + random() * 0.65, a: 0.08 + random() * 0.2 }))
    let disposed = false
    let raf = 0
    let rotation = 0
    let velocity = 0.16
    let dragging = false
    let lastX = 0
    let lastInteraction = 0
    let time = 0.72
    let previousFrame = 0
    let visible = true
    const pointer = { x: 0.32, y: 0.28 }
    canvas.style.cursor = 'grab'
    canvas.style.touchAction = 'pan-y'
    canvas.dataset.cinematicGlobe = 'true'
    canvas.setAttribute('aria-label', 'Interactive globe showing Dubai, London and Toronto investment corridors')
    ;(window as unknown as { __GLOBE_REVIEW__?: () => object }).__GLOBE_REVIEW__ = () => ({ rotation, velocity, dragging, time, composed })

    const fit = () => {
      const width = holder.clientWidth || 300
      const height = holder.clientHeight || 420
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }

    const project = (point: Vec3, radius: number, cx: number, cy: number, altitude = 1) => ({
      x: cx + radius * point.x * altitude,
      y: cy - radius * point.y * altitude,
      z: point.z,
    })

    const drawRoute = (routeIndex: number, radius: number, cx: number, cy: number) => {
      const color = routeIndex === 1 ? '#e8c88f' : '#9ee8d2'
      const altitude = 1 + routeIndex * 0.035
      const segments = radius < 100 ? 52 : 80
      const points = Array.from({ length: segments + 1 }, (_, step) => {
        const progress = step / segments
        const lift = 1 + Math.sin(progress * Math.PI) * (0.16 + routeIndex * 0.025) * altitude
        return project(arcPoint(routeIndex, progress, rotation), radius, cx, cy, lift)
      })
      for (const pass of [0, 1]) {
        ctx.beginPath()
        let drawing = false
        for (const point of points) {
          if (point.z > 0.015) {
            if (!drawing) ctx.moveTo(point.x, point.y)
            else ctx.lineTo(point.x, point.y)
            drawing = true
          } else drawing = false
        }
        ctx.strokeStyle = pass === 0 ? 'rgba(121,200,181,0.2)' : color
        ctx.lineWidth = (pass === 0 ? 5.4 : 1.55) * dpr
        ctx.shadowColor = color
        ctx.shadowBlur = (pass === 0 ? 14 : 5) * dpr
        ctx.stroke()
      }
      ctx.shadowBlur = 0
      const progress = composed ? 0.46 + routeIndex * 0.13 : (time * 0.18 + routeIndex * 0.29) % 1
      const lift = 1 + Math.sin(progress * Math.PI) * (0.16 + routeIndex * 0.025) * altitude
      const packet = project(arcPoint(routeIndex, progress, rotation), radius, cx, cy, lift)
      if (packet.z <= 0.015) return
      const packetGlow = Math.max(7 * dpr, radius * 0.09)
      const glow = ctx.createRadialGradient(packet.x, packet.y, 0, packet.x, packet.y, packetGlow)
      glow.addColorStop(0, color)
      glow.addColorStop(0.18, color)
      glow.addColorStop(1, 'rgba(121,200,181,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(packet.x, packet.y, packetGlow, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#f7f0df'
      ctx.beginPath()
      ctx.arc(packet.x, packet.y, 2.1 * dpr, 0, TAU)
      ctx.fill()
    }

    const draw = (now: number) => {
      if (disposed) return
      raf = requestAnimationFrame(draw)
      if (!visible) {
        previousFrame = 0
        return
      }
      const delta = previousFrame ? Math.min(0.05, (now - previousFrame) / 1000) : 0
      previousFrame = now
      if (!composed) time += delta
      if (!dragging && !composed) {
        if (Date.now() - lastInteraction > 1800) velocity += (0.16 - velocity) * 0.02
        rotation += velocity
      }
      const width = canvas.width
      const height = canvas.height
      const cx = width / 2
      const cy = height / 2
      const radius = Math.min(width, height) * 0.36
      ctx.clearRect(0, 0, width, height)

      for (const star of stars) {
        ctx.fillStyle = `rgba(194,216,205,${star.a})`
        ctx.beginPath()
        ctx.arc(star.x * width, star.y * height, star.r * dpr, 0, TAU)
        ctx.fill()
      }

      const atmosphere = ctx.createRadialGradient(cx, cy, radius * 0.82, cx, cy, radius * 1.27)
      atmosphere.addColorStop(0, 'rgba(87,169,159,0)')
      atmosphere.addColorStop(0.55, 'rgba(87,169,159,0.24)')
      atmosphere.addColorStop(0.78, 'rgba(87,169,159,0.1)')
      atmosphere.addColorStop(1, 'rgba(87,169,159,0)')
      ctx.fillStyle = atmosphere
      ctx.beginPath()
      ctx.arc(cx, cy, radius * 1.28, 0, TAU)
      ctx.fill()

      const sphere = ctx.createRadialGradient(cx - radius * 0.42, cy - radius * 0.45, radius * 0.05, cx, cy, radius)
      sphere.addColorStop(0, '#244b3d')
      sphere.addColorStop(0.5, '#10291f')
      sphere.addColorStop(1, '#030a08')
      ctx.fillStyle = sphere
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, TAU)
      ctx.fill()

      const projectedBorders = borderVectors.map((line) =>
        line.map((point) => project(rotated(point, rotation), radius, cx, cy)))
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, TAU)
      ctx.clip()
      for (const points of projectedBorders) {
        if (points.length < 4) continue
        if (!points.every((point) => point.z > 0)) continue
        ctx.beginPath()
        points.forEach((point, index) => index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y))
        ctx.closePath()
        ctx.fillStyle = 'rgba(105,171,142,0.12)'
        ctx.fill()
      }
      const night = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius * 0.5)
      night.addColorStop(0, 'rgba(2,8,6,0)')
      night.addColorStop(0.43, 'rgba(2,8,6,0.06)')
      night.addColorStop(0.62, 'rgba(2,8,6,0.48)')
      night.addColorStop(1, 'rgba(2,8,6,0.88)')
      ctx.fillStyle = night
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
      const pointerGlow = ctx.createRadialGradient(cx + (pointer.x - 0.5) * radius, cy + (pointer.y - 0.5) * radius, 0, cx, cy, radius)
      pointerGlow.addColorStop(0, 'rgba(194,225,207,0.1)')
      pointerGlow.addColorStop(1, 'rgba(194,225,207,0)')
      ctx.fillStyle = pointerGlow
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)

      ctx.beginPath()
      for (const line of projectedBorders) {
        for (let index = 0; index < line.length - 1; index += 1) {
          const a = line[index]
          const b = line[index + 1]
          if (a.z > 0 && b.z > 0) {
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
          }
        }
      }
      ctx.strokeStyle = 'rgba(158,226,204,0.82)'
      ctx.lineWidth = 0.9 * dpr
      ctx.shadowColor = '#79c8b5'
      ctx.shadowBlur = 2.2 * dpr
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.restore()

      ctx.strokeStyle = 'rgba(158,226,204,0.52)'
      ctx.lineWidth = 1.2 * dpr
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, TAU)
      ctx.stroke()
      ROUTES.forEach((_, index) => drawRoute(index, radius, cx, cy))

      CITIES.forEach((city, index) => {
        const point = project(rotated(vector(city.lng, city.lat), rotation), radius, cx, cy)
        if (point.z <= 0) return
        const cityGlow = Math.max(10 * dpr, radius * 0.16)
        const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, cityGlow)
        glow.addColorStop(0, city.color)
        glow.addColorStop(0.14, city.color)
        glow.addColorStop(1, 'rgba(121,200,181,0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(point.x, point.y, cityGlow, 0, TAU)
        ctx.fill()
        ctx.fillStyle = city.color
        ctx.beginPath()
        ctx.arc(point.x, point.y, 2.7 * dpr, 0, TAU)
        ctx.fill()
        ctx.strokeStyle = city.color
        ctx.lineWidth = dpr
        ctx.beginPath()
        ctx.arc(point.x, point.y, (5.5 + (composed ? 0 : Math.sin(time * 2 + index) * 0.8)) * dpr, 0, TAU)
        ctx.stroke()
      })
    }

    const onDown = (event: PointerEvent) => {
      dragging = true
      lastX = event.clientX
      canvas.style.cursor = 'grabbing'
    }
    const onMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect()
      pointer.x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / Math.max(1, bounds.width)))
      pointer.y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / Math.max(1, bounds.height)))
      if (!dragging) return
      const delta = event.clientX - lastX
      lastX = event.clientX
      rotation += delta * 0.4
      velocity = delta * 0.12
      lastInteraction = Date.now()
    }
    const onUp = () => {
      dragging = false
      lastInteraction = Date.now()
      canvas.style.cursor = 'grab'
    }

    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(holder)
    const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    visibilityObserver.observe(holder)
    holder.innerHTML = ''
    holder.appendChild(canvas)
    draw(0)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      observer.disconnect()
      visibilityObserver.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      delete (window as unknown as { __GLOBE_REVIEW__?: () => object }).__GLOBE_REVIEW__
      if (canvas.parentNode === holder) holder.removeChild(canvas)
    }
  }, [])

  return <div ref={holderRef} style={{ width: '100%', height: 'clamp(350px, 50vh, 480px)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }} />
}
