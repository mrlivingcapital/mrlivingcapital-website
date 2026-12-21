import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import LivingDistrict, { type MetropolisVariant } from './LivingDistrict'
import { adaptRenderDpr, initialRenderDpr } from './render-quality'

export type { MetropolisVariant } from './LivingDistrict'

const TOWER_HEIGHT = 33
const CAPTURE = new URLSearchParams(window.location.search).has('capture')
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const RENDER_METRICS = { dpr: 1.25, fps: 60, quality: 'adaptive' }

type PointerInput = { current: { x: number; y: number } }

function seededRandom(seed: number) {
  let value = seed >>> 0
  return () => {
    value += 0x6D2B79F5
    let t = value
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function signedPow(value: number, power: number) {
  return Math.sign(value) * Math.pow(Math.abs(value), power)
}

type TowerPoint = (t: number, theta: number, offset?: number) => THREE.Vector3

function towerPoint(t: number, theta: number, offset = 0) {
  const width = 5.2 * (1 - 0.5 * t) + Math.sin(t * Math.PI) * 0.34
  const depth = 3.7 * (1 - 0.4 * t)
  const exponent = 2 / 3.5
  const flute = 1 + Math.cos(theta * 8) * 0.026
  const localX = signedPow(Math.cos(theta), exponent) * (width * 0.5 + offset) * flute
  const localZ = signedPow(Math.sin(theta), exponent) * (depth * 0.5 + offset) * flute
  const twist = -0.16 + t * 0.54
  const cos = Math.cos(twist)
  const sin = Math.sin(twist)
  return new THREE.Vector3(
    localX * cos - localZ * sin + Math.sin(t * Math.PI * 0.85) * 0.72,
    t * TOWER_HEIGHT,
    localX * sin + localZ * cos + Math.sin(t * Math.PI * 1.3) * 0.18,
  )
}

function auroraTowerPoint(t: number, theta: number, offset = 0) {
  const setback = t > 0.9 ? 0.74 : t > 0.72 ? 0.86 : t > 0.48 ? 0.95 : 1
  const width = 5.5 * (1 - 0.16 * t) * setback
  const depth = 4.1 * (1 - 0.12 * t) * setback
  const exponent = 0.3
  return new THREE.Vector3(
    signedPow(Math.cos(theta), exponent) * (width * 0.5 + offset),
    t * TOWER_HEIGHT,
    signedPow(Math.sin(theta), exponent) * (depth * 0.5 + offset),
  )
}

function createTowerGeometry(pointAt: TowerPoint = towerPoint) {
  const radial = 72
  const levels = 108
  const positions: number[] = []
  const indices: number[] = []
  for (let level = 0; level <= levels; level += 1) {
    for (let segment = 0; segment < radial; segment += 1) {
      const point = pointAt(level / levels, (segment / radial) * Math.PI * 2)
      positions.push(point.x, point.y, point.z)
    }
  }
  for (let level = 0; level < levels; level += 1) {
    for (let segment = 0; segment < radial; segment += 1) {
      const next = (segment + 1) % radial
      const a = level * radial + segment
      const b = level * radial + next
      const c = (level + 1) * radial + next
      const d = (level + 1) * radial + segment
      indices.push(a, b, d, b, c, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createFacadeBands(pointAt: TowerPoint = towerPoint) {
  const positions: number[] = []
  const radial = 72
  for (let floor = 1; floor < 61; floor += 1) {
    const t = floor / 62
    for (let segment = 0; segment < radial; segment += 1) {
      const a = pointAt(t, (segment / radial) * Math.PI * 2, 0.018)
      const b = pointAt(t, ((segment + 1) / radial) * Math.PI * 2, 0.018)
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return geometry
}

function createFin(theta: number, crown = false, sweep = 0, pointAt: TowerPoint = towerPoint) {
  const points = Array.from({ length: 42 }, (_, index) => {
    const t = index / 41
    return pointAt(t, theta + Math.sin(t * Math.PI) * 0.025 + sweep * t, 0.07)
  })
  if (crown) {
    const last = points[points.length - 1]
    points.push(last.clone().add(new THREE.Vector3(Math.cos(theta) * 0.32, 2.4, Math.sin(theta) * 0.32)))
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 96, crown ? 0.055 : 0.036, 5, false)
}

function createSkyDeck(t: number, pointAt: TowerPoint = towerPoint) {
  const points = Array.from({ length: 72 }, (_, index) => pointAt(t, (index / 72) * Math.PI * 2, 0.28))
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 128, 0.026, 6, true)
}

function createDeckPlate(t: number, pointAt: TowerPoint = towerPoint, radial = 96) {
  const positions: number[] = []
  const indices: number[] = []
  const thickness = t > 0.94 ? 0.22 : 0.17
  for (let index = 0; index < radial; index += 1) {
    const theta = (index / radial) * Math.PI * 2
    const outer = pointAt(t, theta, 0.25)
    const inner = pointAt(t, theta, -0.14)
    positions.push(
      outer.x, outer.y + thickness / 2, outer.z,
      inner.x, inner.y + thickness / 2, inner.z,
      outer.x, outer.y - thickness / 2, outer.z,
      inner.x, inner.y - thickness / 2, inner.z,
    )
  }
  for (let index = 0; index < radial; index += 1) {
    const next = (index + 1) % radial
    const a = index * 4
    const b = next * 4
    indices.push(
      a, b, a + 1, b, b + 1, a + 1,
      a + 2, a + 3, b + 2, b + 2, a + 3, b + 3,
      a, a + 2, b, b, a + 2, b + 2,
      a + 1, b + 1, a + 3, b + 1, b + 3, a + 3,
    )
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createFacadeFrameGeometry() {
  const positions: number[] = []
  const indices: number[] = []
  const rings = [
    { width: 0.5, height: 0.5, z: -0.035 },
    { width: 0.482, height: 0.482, z: 0.035 },
    { width: 0.4, height: 0.36, z: 0.035 },
    { width: 0.4, height: 0.36, z: -0.035 },
  ]
  rings.forEach(({ width, height, z }) => {
    positions.push(-width, -height, z, width, -height, z, width, height, z, -width, height, z)
  })
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let side = 0; side < 4; side += 1) {
      const next = (side + 1) % 4
      const a = ring * 4 + side
      const b = ring * 4 + next
      const c = (ring + 1) * 4 + next
      const d = (ring + 1) * 4 + side
      indices.push(a, b, c, a, c, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

type HelipadConfig = {
  side: -1 | 1
  level: number
}

type CompanionProps = {
  position: [number, number, number]
  height: number
  width: number
  depth: number
  variant: number
  rotation: number
  secondary?: boolean
  helipad?: HelipadConfig
  climateResponsive?: boolean
}

function companionPoint(t: number, theta: number, { height, width, depth, variant, climateResponsive }: CompanionProps, offset = 0) {
  if (climateResponsive) {
    const setback = variant === 1 || variant === 4
      ? (t > 0.82 ? 0.72 : t > 0.6 ? 0.84 : t > 0.36 ? 0.94 : 1)
      : variant === 3
        ? (t > 0.78 ? 0.78 : t > 0.5 ? 0.9 : 1)
        : (t > 0.86 ? 0.8 : t > 0.64 ? 0.92 : 1)
    const taper = (1 - 0.07 * t) * setback
    return new THREE.Vector3(
      signedPow(Math.cos(theta), 0.28) * (width * 0.5 * taper + offset),
      t * height,
      signedPow(Math.sin(theta), 0.28) * (depth * 0.5 * taper + offset),
    )
  }
  const taper = variant === 0 ? 1 - 0.3 * t
    : variant === 1 ? 1 - 0.14 * t
      : variant === 2 ? 1 - 0.5 * t
        : variant === 4 ? 1 - 0.34 * t
          : variant === 5 ? 1 - 0.22 * t
            : 1 - 0.18 * t
  const terrace = variant === 1
    ? (t > 0.88 ? 0.68 : t > 0.68 ? 0.82 : t > 0.42 ? 0.92 : 1)
    : variant === 2
      ? (t > 0.88 ? 0.76 : 1)
      : variant === 3
        ? (t > 0.78 ? 0.76 : t > 0.5 ? 0.9 : 1)
        : variant === 4
          ? (t > 0.8 ? 0.62 : t > 0.55 ? 0.78 : t > 0.28 ? 0.9 : 1)
          : variant === 5
            ? (t > 0.86 ? 0.72 : 1)
            : 1
  const exponent = variant === 2 ? 0.38 : variant === 1 || variant === 4 ? 0.44 : variant === 5 ? 0.32 : 0.5
  const localX = signedPow(Math.cos(theta), exponent) * (width * 0.5 * taper * terrace + offset)
  const localZ = signedPow(Math.sin(theta), exponent) * (depth * 0.5 * taper * terrace + offset)
  const twist = variant === 0 ? 0.72 * t : variant === 2 ? -0.48 * t : variant === 3 ? 0.08 * t : variant === 4 ? -0.18 * t : variant === 5 ? 0.34 * t : 0
  const cos = Math.cos(twist)
  const sin = Math.sin(twist)
  const sculpt = variant === 3 ? Math.sin(t * Math.PI) * 0.55
    : variant === 2 ? Math.sin(t * Math.PI) * 0.3
      : variant === 5 ? Math.sin(t * Math.PI * 0.85) * 0.48
        : 0
  return new THREE.Vector3(
    localX * cos - localZ * sin + sculpt,
    t * height,
    localX * sin + localZ * cos,
  )
}

function createCompanionGeometry(props: CompanionProps) {
  const radial = props.secondary ? 32 : 64
  const levels = props.secondary ? 28 : 52
  const positions: number[] = []
  const indices: number[] = []
  for (let level = 0; level <= levels; level += 1) {
    for (let segment = 0; segment < radial; segment += 1) {
      const point = companionPoint(level / levels, (segment / radial) * Math.PI * 2, props)
      positions.push(point.x, point.y, point.z)
    }
  }
  for (let level = 0; level < levels; level += 1) {
    for (let segment = 0; segment < radial; segment += 1) {
      const next = (segment + 1) % radial
      const a = level * radial + segment
      const b = level * radial + next
      const c = (level + 1) * radial + next
      const d = (level + 1) * radial + segment
      indices.push(a, b, d, b, c, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createCompanionBands(props: CompanionProps) {
  const positions: number[] = []
  const radial = props.secondary ? 32 : 64
  const floors = Math.round(props.height * 1.65)
  for (let floor = 1; floor < floors; floor += 1) {
    const t = floor / floors
    for (let segment = 0; segment < radial; segment += 1) {
      const a = companionPoint(t, (segment / radial) * Math.PI * 2, props, 0.025)
      const b = companionPoint(t, ((segment + 1) / radial) * Math.PI * 2, props, 0.025)
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return geometry
}

function createCap(pointAt: (theta: number) => THREE.Vector3, radial = 64) {
  const ring = Array.from({ length: radial }, (_, index) => pointAt((index / radial) * Math.PI * 2))
  const center = ring.reduce((sum, point) => sum.add(point), new THREE.Vector3()).multiplyScalar(1 / radial)
  const positions: number[] = []
  for (let index = 0; index < radial; index += 1) {
    const next = ring[(index + 1) % radial]
    const current = ring[index]
    positions.push(center.x, center.y, center.z, next.x, next.y, next.z, current.x, current.y, current.z)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}

function createCompanionDeck(props: CompanionProps, t: number) {
  const radial = props.secondary ? 32 : 64
  const points = Array.from({ length: radial }, (_, index) => companionPoint(t, (index / radial) * Math.PI * 2, props, 0.09))
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), props.secondary ? 48 : 96, 0.055, 5, true)
}

function auroraTerraceLevels(props: CompanionProps) {
  return props.variant === 1 || props.variant === 4
    ? [0.36, 0.6, 0.82]
    : props.variant === 3
      ? [0.5, 0.78]
      : [0.64, 0.86]
}

function SkyGardenTerraces({ config: props }: { config: CompanionProps }) {
  const levels = useMemo(() => auroraTerraceLevels(props), [props])
  const plantingGeometry = useMemo(() => {
    const planters: THREE.BufferGeometry[] = []
    levels.forEach((level, levelIndex) => {
      const count = props.secondary ? 6 : 10
      for (let index = 0; index < count; index += 1) {
        const theta = (index / count) * Math.PI * 2 + levelIndex * 0.08
        const point = companionPoint(level, theta, props, 0.18)
        const planter = new THREE.BoxGeometry(0.34, 0.26, 0.3)
        planter.rotateY(-theta)
        planter.translate(point.x, point.y + 0.2, point.z)
        planters.push(planter)
      }
    })
    return mergeGeometries(planters)
  }, [levels, props])
  const plantingMaterial = useMemo(() => new THREE.MeshLambertMaterial({
    color: '#66856a', emissive: '#172b20', emissiveIntensity: 0.32,
  }), [])
  return <group name="aurora-sky-gardens">
    <mesh geometry={plantingGeometry} material={plantingMaterial} />
  </group>
}

function CompanionCrown({ config: props, metropolis }: { config: CompanionProps; metropolis: MetropolisVariant }) {
  const cap = useMemo(() => createCap((theta) => companionPoint(1, theta, props, 0.01), props.secondary ? 32 : 64), [props])
  const roofMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: props.variant === 2 ? '#c8ad78' : '#b4b9a8',
    metalness: 0.9,
    roughness: 0.24,
  }), [props.variant, metropolis])
  const h = props.height
  const w = props.width
  const d = props.depth
  const servicedRoofGeometry = useMemo(() => {
    if (!props.climateResponsive) return null
    const base = new THREE.BoxGeometry(w * 0.7, 0.24, d * 0.7)
    base.translate(0, h + 0.12, 0)
    const mechanical = new THREE.BoxGeometry(w * 0.38, 0.42, d * 0.36)
    mechanical.translate(0, h + 0.4, -d * 0.08)
    const parts = [cap, base.toNonIndexed(), mechanical.toNonIndexed()]
    parts.forEach((part) => part.deleteAttribute('uv'))
    return mergeGeometries(parts)
  }, [cap, props.climateResponsive, h, w, d])
  const servicedPanelsGeometry = useMemo(() => {
    if (!props.climateResponsive) return null
    return mergeGeometries([-0.22, 0, 0.22].map((offset) => {
      const panel = new THREE.BoxGeometry(w * 0.17, 0.045, d * 0.28)
      panel.rotateX(-0.16)
      panel.translate(w * offset, h + 0.34, d * 0.22)
      return panel
    }))
  }, [props.climateResponsive, h, w, d])
  if (props.climateResponsive && servicedRoofGeometry && servicedPanelsGeometry) {
    return <group name="aurora-serviced-roof">
      <mesh geometry={servicedRoofGeometry} material={roofMaterial} />
      <mesh geometry={servicedPanelsGeometry}>
        <meshStandardMaterial color="#304d52" metalness={0.64} roughness={0.3} />
      </mesh>
    </group>
  }
  return (
    <group>
      <mesh geometry={cap} material={roofMaterial} />
      {props.variant === 0 && <>
        <mesh position={[0, h + 0.28, 0]} rotation={[0, Math.PI / 4 + 0.72, 0]} material={roofMaterial}>
          <cylinderGeometry args={[w * 0.25, w * 0.34, 0.56, 4]} />
        </mesh>
        <mesh position={[0, h + 1.35, 0]} material={roofMaterial}><cylinderGeometry args={[0.045, 0.12, 2.2, 8]} /></mesh>
      </>}
      {props.variant === 1 && <>
        <mesh position={[0, h + 0.28, 0]} material={roofMaterial}><boxGeometry args={[w * 0.54, 0.56, d * 0.54]} /></mesh>
        <mesh position={[0, h + 0.78, 0]} material={roofMaterial}><boxGeometry args={[w * 0.38, 0.46, d * 0.38]} /></mesh>
        <mesh position={[0, h + 1.18, 0]} material={roofMaterial}><boxGeometry args={[w * 0.22, 0.36, d * 0.22]} /></mesh>
        <mesh position={[0, h + 2.05, 0]} material={roofMaterial}><cylinderGeometry args={[0.035, 0.1, 1.55, 8]} /></mesh>
      </>}
      {props.variant === 2 && <>
        <mesh position={[-w * 0.12, h + 0.85, 0]} rotation={[0, 0, -0.2]} material={roofMaterial}><boxGeometry args={[w * 0.17, 1.8, d * 0.4]} /></mesh>
        <mesh position={[w * 0.12, h + 0.85, 0]} rotation={[0, 0, 0.2]} material={roofMaterial}><boxGeometry args={[w * 0.17, 1.8, d * 0.4]} /></mesh>
        <mesh position={[0, h + 0.2, 0]} material={roofMaterial}><boxGeometry args={[w * 0.55, 0.22, d * 0.55]} /></mesh>
      </>}
      {props.variant === 3 && <>
        <mesh position={[0, h + 0.16, 0]} material={roofMaterial}><boxGeometry args={[w * 0.66, 0.32, d * 0.66]} /></mesh>
        <mesh position={[0.25, h + 0.62, -0.1]} material={roofMaterial}><boxGeometry args={[w * 0.28, 0.62, d * 0.3]} /></mesh>
        <mesh position={[-w * 0.18, h + 1.12, 0]} material={roofMaterial}><cylinderGeometry args={[0.035, 0.08, 1.25, 8]} /></mesh>
      </>}
      {props.variant === 4 && <>
        <mesh position={[0, h + 0.16, 0]} material={roofMaterial}><boxGeometry args={[w * 0.52, 0.32, d * 0.52]} /></mesh>
        <mesh position={[-w * 0.12, h + 0.58, 0]} rotation={[0, 0.22, 0]} material={roofMaterial}><boxGeometry args={[w * 0.3, 0.52, d * 0.34]} /></mesh>
        <mesh position={[w * 0.19, h + 0.42, 0]} material={roofMaterial}><boxGeometry args={[w * 0.12, 0.7, d * 0.44]} /></mesh>
      </>}
      {props.variant === 5 && <>
        <mesh position={[-w * 0.08, h + 0.85, 0]} rotation={[0, 0, -0.24]} material={roofMaterial}><boxGeometry args={[w * 0.24, 1.9, d * 0.5]} /></mesh>
        <mesh position={[w * 0.18, h + 0.32, 0]} rotation={[0, 0.34, 0]} material={roofMaterial}><boxGeometry args={[w * 0.16, 0.72, d * 0.42]} /></mesh>
        <mesh position={[-w * 0.25, h + 1.92, 0]} material={roofMaterial}><cylinderGeometry args={[0.025, 0.06, 0.9, 6]} /></mesh>
      </>}
    </group>
  )
}

function FacadeLightTrails({
  pointAt, count, animate, phase = 0, warm = false, secondary = false, metropolis,
}: {
  pointAt: (t: number, theta: number) => THREE.Vector3
  count: number
  animate: boolean
  phase?: number
  warm?: boolean
  secondary?: boolean
  metropolis: MetropolisVariant
}) {
  const headsRef = useRef<THREE.InstancedMesh>(null)
  const headDummy = useMemo(() => new THREE.Object3D(), [])
  const geometries = useMemo(() => Array.from({ length: count }, (_, index) => {
    const theta = (index / count) * Math.PI * 2
    const segments = secondary ? 40 : 64
    const points = Array.from({ length: segments }, (_, pointIndex) => pointAt(pointIndex / (segments - 1), theta))
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), secondary ? 48 : 88, secondary ? 0.048 : 0.04, 5, false)
  }), [pointAt, count, secondary])
  const trailColor = warm ? '#d7b880' : '#91dac5'
  const trailBase = warm ? '#c7aa74' : '#91dac5'
  const trailHead = warm ? '#ffe0a8' : '#c8fff0'
  const materials = useMemo(() => geometries.map((_, index) => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: phase + index / count },
      uSpeed: { value: (index % 2 ? -1 : 1) * (0.055 + (index % 3) * 0.009) },
      uColor: { value: new THREE.Color(warm && index % 3 === 0 ? trailColor : '#91dac5') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uPhase;
      uniform float uSpeed;
      uniform vec3 uColor;
      void main() {
        float head = fract(uTime * uSpeed + uPhase);
        float distanceToHead = abs(fract(vUv.x - head + 0.5) - 0.5);
        float trail = smoothstep(0.17, 0.0, distanceToHead);
        float core = smoothstep(0.038, 0.0, distanceToHead);
        float alpha = trail * 0.76 + core * 0.24;
        gl_FragColor = vec4(uColor * (1.05 + core * 2.1), alpha);
      }
    `,
  })), [geometries, count, phase, warm, metropolis, trailColor])

  useFrame(({ clock }) => {
    const time = animate ? clock.getElapsedTime() : 0
    materials.forEach((material) => { material.uniforms.uTime.value = time })
    const heads = headsRef.current
    if (!heads) return
    for (let index = 0; index < count; index += 1) {
      const speed = (index % 2 ? -1 : 1) * (0.055 + (index % 3) * 0.009)
      const progress = ((time * speed + phase + index / count) % 1 + 1) % 1
      headDummy.position.copy(pointAt(progress, (index / count) * Math.PI * 2))
      headDummy.updateMatrix()
      heads.setMatrixAt(index, headDummy.matrix)
    }
    heads.instanceMatrix.needsUpdate = true
  })

  return <group>
    {geometries.map((geometry, index) => <group key={index}>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={trailBase} transparent opacity={secondary ? 0.4 : 0.34} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={geometry} material={materials[index]} />
    </group>)}
    <instancedMesh ref={headsRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[secondary ? 0.15 : 0.13, 8, 8]} />
      <meshBasicMaterial color={trailHead} toneMapped={false} transparent opacity={0.96} depthWrite={false} />
    </instancedMesh>
  </group>
}

function StructuralBeam({
  start, end, radius, material,
}: {
  start: [number, number, number]
  end: [number, number, number]
  radius: number
  material: THREE.Material
}) {
  const from = new THREE.Vector3(...start)
  const to = new THREE.Vector3(...end)
  const direction = to.clone().sub(from)
  const position = from.clone().add(to).multiplyScalar(0.5)
  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.clone().normalize(),
  )
  return (
    <mesh position={position} quaternion={quaternion} material={material}>
      <cylinderGeometry args={[radius, radius, direction.length(), 6]} />
    </mesh>
  )
}

function SideHelipad({ config: props, helipad }: { config: CompanionProps; helipad: HelipadConfig }) {
  const lightsRef = useRef<THREE.InstancedMesh>(null)
  const model = useMemo(() => {
    const radius = props.secondary ? 1.25 : 1.6
    const theta = helipad.side > 0 ? 0 : Math.PI
    const anchor = companionPoint(helipad.level, theta, props, 0.08)
    const center = anchor.clone().add(new THREE.Vector3(helipad.side * radius * 0.92, 0.18, 0))
    return { radius, anchor, center, deckY: center.y }
  }, [props, helipad])
  const deck = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#263b34', metalness: 0.82, roughness: 0.3,
  }), [])
  const metal = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#9dbbb0', emissive: '#294d43', emissiveIntensity: 0.5, metalness: 0.88, roughness: 0.25,
  }), [])
  const marking = useMemo(() => new THREE.MeshBasicMaterial({ color: '#d7e9df', toneMapped: false }), [])
  const perimeter = useMemo(() => Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * Math.PI * 2
    return new THREE.Vector3(
      model.center.x + Math.cos(angle) * model.radius * 0.86,
      model.deckY + 0.22,
      model.center.z + Math.sin(angle) * model.radius * 0.86,
    )
  }), [model])

  useEffect(() => {
    const lights = lightsRef.current
    if (!lights) return
    const dummy = new THREE.Object3D()
    perimeter.forEach((position, index) => {
      dummy.position.copy(position)
      dummy.updateMatrix()
      lights.setMatrixAt(index, dummy.matrix)
    })
    lights.instanceMatrix.needsUpdate = true
  }, [perimeter])

  const { anchor, center, deckY, radius } = model
  const bridgeLength = Math.abs(center.x - anchor.x)
  return (
    <group>
      <StructuralBeam
        start={[anchor.x, anchor.y - 1.35, anchor.z - 0.42]}
        end={[center.x + helipad.side * radius * 0.52, deckY - 0.16, center.z - 0.42]}
        radius={0.075}
        material={metal}
      />
      <StructuralBeam
        start={[anchor.x, anchor.y - 1.35, anchor.z + 0.42]}
        end={[center.x + helipad.side * radius * 0.52, deckY - 0.16, center.z + 0.42]}
        radius={0.075}
        material={metal}
      />
      <mesh position={[(anchor.x + center.x) * 0.5, deckY - 0.04, anchor.z]} material={metal}>
        <boxGeometry args={[bridgeLength + 0.28, 0.16, 0.72]} />
      </mesh>
      <mesh position={[center.x, deckY, center.z]} material={deck}>
        <cylinderGeometry args={[radius, radius * 0.93, 0.22, 40]} />
      </mesh>
      <mesh position={[center.x, deckY + 0.14, center.z]} rotation={[Math.PI / 2, 0, 0]} material={metal}>
        <torusGeometry args={[radius * 0.96, 0.035, 6, 48]} />
      </mesh>
      <mesh position={[center.x, deckY + 0.125, center.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.7, radius * 0.74, 48]} />
        <meshBasicMaterial color="#91dac5" transparent opacity={0.72} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[center.x - radius * 0.22, deckY + 0.135, center.z]} material={marking}>
        <boxGeometry args={[radius * 0.1, 0.025, radius * 0.82]} />
      </mesh>
      <mesh position={[center.x + radius * 0.22, deckY + 0.135, center.z]} material={marking}>
        <boxGeometry args={[radius * 0.1, 0.025, radius * 0.82]} />
      </mesh>
      <mesh position={[center.x, deckY + 0.135, center.z]} material={marking}>
        <boxGeometry args={[radius * 0.48, 0.025, radius * 0.1]} />
      </mesh>
      <instancedMesh ref={lightsRef} args={[undefined, undefined, perimeter.length]} frustumCulled={false}>
        <sphereGeometry args={[props.secondary ? 0.055 : 0.07, 6, 6]} />
        <meshBasicMaterial color="#ffe0a8" toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

function CompanionTower({ config: input, animate, metropolis }: { config: CompanionProps; animate: boolean; metropolis: MetropolisVariant }) {
  const props = useMemo(() => ({ ...input, climateResponsive: metropolis === 'aurora' }), [input, metropolis])
  const geometry = useMemo(() => createCompanionGeometry(props), [props])
  const bands = useMemo(() => createCompanionBands(props), [props])
  const finCount = props.climateResponsive ? (props.secondary ? 8 : 12) : (props.secondary ? 4 : 8)
  const finGeometry = useMemo(() => {
    const segments = props.climateResponsive ? 2 : props.secondary ? 24 : 40
    const tubeSegments = props.climateResponsive ? 2 : props.secondary ? 32 : 56
    const fins = Array.from({ length: finCount }, (_, index) => {
      const points = Array.from({ length: segments }, (_, pointIndex) => {
        const t = pointIndex / (segments - 1)
        const sweep = props.climateResponsive ? 0 : props.variant === 2 ? (index % 2 ? 1 : -1) * t * 1.3 : props.variant === 0 ? t * 0.18 : props.variant === 5 ? t * 0.22 : 0
        return companionPoint(t, (index / finCount) * Math.PI * 2 + sweep, props, 0.065)
      })
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), tubeSegments, props.variant === 2 || props.variant === 5 ? 0.038 : 0.032, 5, false)
    })
    return mergeGeometries(fins)
  }, [props, finCount])
  const deckGeometry = useMemo(() => {
    const levels = props.climateResponsive ? [...auroraTerraceLevels(props), 1]
      : props.variant === 1 ? [0.42, 0.68, 0.88, 1]
      : props.variant === 3 ? [0.5, 0.78, 1]
        : props.variant === 2 ? [0.88, 1]
          : props.variant === 4 ? [0.28, 0.55, 0.8, 1]
            : props.variant === 5 ? [0.58, 0.86, 1]
              : [0.72, 1]
    const decks: THREE.BufferGeometry[] = levels.map((level) => createCompanionDeck(props, level))
    if (props.climateResponsive) {
      levels.forEach((level) => decks.push(createDeckPlate(
        level,
        (t, theta, offset = 0) => companionPoint(t, theta, props, offset),
        props.secondary ? 32 : 48,
      )))
      decks.forEach((deck) => deck.deleteAttribute('uv'))
    }
    return mergeGeometries(decks)
  }, [props])
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: props.variant % 2 ? '#3b555b' : '#29454d',
    metalness: 0.48,
    roughness: 0.28,
    clearcoat: 0.95,
    clearcoatRoughness: 0.18,
    emissive: '#10262c',
    emissiveIntensity: 0.52,
    flatShading: true,
  }), [props.variant, metropolis])
  const metal = useMemo(() => new THREE.MeshStandardMaterial({
    color: props.variant === 2 || props.variant === 5 ? '#d0b47e' : '#b6b9a6',
    metalness: 0.9,
    roughness: 0.25,
  }), [props.variant, metropolis])
  const lightPath = useMemo(() => (t: number, theta: number) => companionPoint(t, theta, props, 0.115), [props])

  return (
    <group position={props.position} rotation={[0, props.rotation, 0]}>
      <mesh geometry={geometry} material={glass} />
      <lineSegments geometry={bands}>
        <lineBasicMaterial color={props.variant === 2 ? '#e0c38d' : '#b8d5c4'} transparent opacity={0.28} depthWrite={false} />
      </lineSegments>
      <mesh geometry={finGeometry} material={metal} />
      <mesh geometry={deckGeometry} material={metal} />
      {props.helipad && metropolis === 'aurora' && !props.climateResponsive && <SideHelipad config={props} helipad={props.helipad} />}
      {metropolis === 'oasis' && <FacadeLightTrails pointAt={lightPath} count={props.secondary ? 3 : 5} animate={animate} phase={props.variant * 0.13} warm={props.variant === 2 || props.variant === 5} secondary={props.secondary} metropolis={metropolis} />}
      {props.climateResponsive && <SkyGardenTerraces config={props} />}
      <CompanionCrown config={props} metropolis={metropolis} />
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[props.width * 1.2, 0.55, props.depth * 1.2]} />
        <meshStandardMaterial color="#172923" metalness={0.64} roughness={0.34} />
      </mesh>
      <mesh position={[0, -0.58, 0]}>
        <boxGeometry args={[props.width * 1.42, 0.24, props.depth * 1.42]} />
        <meshStandardMaterial color="#243a32" metalness={0.52} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.3, props.depth * 0.62]}>
        <boxGeometry args={[props.width * 0.48, 0.12, 0.85]} />
        <meshStandardMaterial color="#9dbbb0" metalness={0.85} roughness={0.28} />
      </mesh>
      <pointLight position={[0, props.height * 0.72, 1.5]} color={props.variant === 2 ? '#e4c58b' : '#b7d8c2'} intensity={9} distance={10} decay={2} />
    </group>
  )
}

const COMPANIONS: CompanionProps[] = [
  { position: [-8.7, 0, 2.8], height: 17, width: 3.5, depth: 3.1, variant: 0, rotation: 0.22 },
  { position: [-11.8, 0, -3.4], height: 21, width: 3.1, depth: 2.8, variant: 1, rotation: -0.28, helipad: { side: 1, level: 0.76 } },
  { position: [7.8, 0, 2.4], height: 19.5, width: 3.2, depth: 3.2, variant: 2, rotation: 0.38, helipad: { side: 1, level: 0.74 } },
  { position: [11.2, 0, -3.2], height: 15.5, width: 4, depth: 2.7, variant: 3, rotation: -0.18 },
  { position: [-17.2, 0, 2.8], height: 11.5, width: 5.2, depth: 3.5, variant: 4, rotation: 0.34, secondary: true },
  { position: [-20.2, 0, -3.8], height: 14.5, width: 2.5, depth: 4.1, variant: 5, rotation: -0.42, secondary: true },
  { position: [15.8, 0, 2.6], height: 10.5, width: 5.4, depth: 3.4, variant: 4, rotation: -0.28, secondary: true },
  { position: [19.2, 0, -3.5], height: 14.5, width: 2.6, depth: 4, variant: 5, rotation: 0.45, secondary: true, helipad: { side: -1, level: 0.72 } },
  { position: [-24.4, 0, 1.4], height: 8.5, width: 4.4, depth: 3.2, variant: 3, rotation: 0.18, secondary: true },
  { position: [-25.2, 0, -6.6], height: 11, width: 2.8, depth: 3.3, variant: 1, rotation: -0.36, secondary: true },
  { position: [23.7, 0, 1.8], height: 8.8, width: 4.2, depth: 3.1, variant: 0, rotation: -0.24, secondary: true },
  { position: [25.1, 0, -6.2], height: 11.5, width: 3, depth: 3.2, variant: 3, rotation: 0.32, secondary: true },
]

const DISTRICT_GROUND_Y = -1.18
const SKYLINE_COUNT = { mobile: 20, desktop: 36 }

type SkylineTransform = {
  position: [number, number, number]
  scale: [number, number, number]
  rotation?: number
}

type SkylineBuilding = {
  x: number
  z: number
  height: number
  width: number
  depth: number
  rotation: number
  color: string
}

function SkylineInstances({
  transforms, geometry, material, colors,
}: {
  transforms: SkylineTransform[]
  geometry: THREE.BufferGeometry
  material: THREE.Material
  colors?: string[]
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    transforms.forEach((transform, index) => {
      dummy.position.set(...transform.position)
      dummy.rotation.set(0, transform.rotation ?? 0, 0)
      dummy.scale.set(...transform.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
      if (colors) mesh.setColorAt(index, new THREE.Color(colors[index]))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    invalidate()
  }, [transforms, colors, invalidate])
  return <instancedMesh ref={ref} args={[geometry, material, transforms.length]} frustumCulled={false} />
}

function createSkylineBuildings(variant: MetropolisVariant, mobile: boolean): SkylineBuilding[] {
  const random = seededRandom(variant === 'aurora' ? 203501 : 203502)
  const count = mobile ? SKYLINE_COUNT.mobile : SKYLINE_COUNT.desktop
  const columns = mobile ? 5 : 9
  const palette = ['#314b52', '#3b5559', '#29434b', '#465c5c']
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns)
    const column = index % columns
    const centeredColumn = column - (columns - 1) / 2
    const edgeEmphasis = Math.abs(centeredColumn) / Math.max(1, (columns - 1) / 2)
    return {
      x: centeredColumn * (mobile ? 16 : 10.5) + (row % 2 ? (mobile ? 3 : 4.5) : 0) + (random() - 0.5) * 2.2,
      z: (variant === 'oasis' ? -16 : -13) - row * (variant === 'oasis' ? 7.5 : 8) - random() * 3,
      height: (6 + random() * 10 + edgeEmphasis * 6 + (row === 0 ? 1.5 : 0)) * (variant === 'oasis' ? 1.12 : 1),
      width: (variant === 'aurora' ? 2.1 : 3.2) + random() * (variant === 'aurora' ? 1.4 : 1.8),
      depth: 2.2 + random() * 1.8,
      rotation: (random() - 0.5) * 0.5,
      color: palette[Math.floor(random() * palette.length)],
    }
  })
}

function MetropolisSkyline({ metropolis, mobile }: { metropolis: MetropolisVariant; mobile: boolean }) {
  const buildings = useMemo(() => createSkylineBuildings(metropolis, mobile), [metropolis, mobile])
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  const bodyGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  const spireGeometry = useMemo(() => new THREE.CylinderGeometry(0.025, 0.07, 1, 5), [])
  const materials = useMemo(() => ({
    glass: new THREE.MeshLambertMaterial({
      color: '#ffffff',
      emissive: '#10262c',
      emissiveIntensity: 0.48,
      flatShading: true,
    }),
    trim: new THREE.MeshStandardMaterial({
      color: '#a8b9b4', metalness: 0.72, roughness: 0.3,
    }),
    light: new THREE.MeshBasicMaterial({
      color: '#d8cba6', toneMapped: false, transparent: true, opacity: 0.82,
    }),
    garden: new THREE.MeshLambertMaterial({ color: '#587760', emissive: '#14271c', emissiveIntensity: 0.3 }),
  }), [metropolis])

  const bodyModel = useMemo(() => {
    const transforms: SkylineTransform[] = []
    const colors: string[] = []
    buildings.forEach((building) => {
      if (metropolis === 'aurora') {
        transforms.push({
          position: [building.x, DISTRICT_GROUND_Y + building.height * 0.5, building.z],
          scale: [building.width, building.height, building.depth], rotation: building.rotation,
        })
        colors.push(building.color)
        return
      }
      const tiers = [
        { fraction: 0.52, width: 1, offset: 0 },
        { fraction: 0.31, width: 0.76, offset: 0.1 },
        { fraction: 0.17, width: 0.52, offset: 0.2 },
      ]
      let base = DISTRICT_GROUND_Y
      tiers.forEach((tier) => {
        const height = building.height * tier.fraction
        transforms.push({
          position: [building.x + building.width * tier.offset, base + height * 0.5, building.z],
          scale: [building.width * tier.width, height, building.depth * tier.width], rotation: building.rotation,
        })
        colors.push(building.color)
        base += height
      })
    })
    return { transforms, colors }
  }, [buildings, metropolis])

  const trimTransforms = useMemo(() => {
    const transforms: SkylineTransform[] = []
    buildings.forEach((building) => {
      transforms.push({
        position: [building.x, DISTRICT_GROUND_Y + 0.12, building.z],
        scale: [building.width * 1.28, 0.24, building.depth * 1.28], rotation: building.rotation,
      })
      if (metropolis === 'aurora') {
        ;[0.5, 0.76, 1].forEach((level, index) => transforms.push({
          position: [building.x, DISTRICT_GROUND_Y + building.height * level + 0.04, building.z],
          scale: [building.width * (index === 2 ? 0.82 : 1.06), 0.1, building.depth * (index === 2 ? 0.82 : 1.06)], rotation: building.rotation,
        }))
        return
      }
      const levels = [0.52, 0.83, 1]
      const widths = [1, 0.76, 0.52]
      levels.forEach((level, index) => transforms.push({
        position: [building.x + building.width * index * 0.1, DISTRICT_GROUND_Y + building.height * level, building.z],
        scale: [building.width * widths[index] * 1.08, 0.09, building.depth * widths[index] * 1.08], rotation: building.rotation,
      }))
    })
    return transforms
  }, [buildings, metropolis])

  const spireTransforms = useMemo(() => metropolis === 'oasis' ? buildings.filter((building) => building.height > 17).map((building) => ({
    position: [building.x, DISTRICT_GROUND_Y + building.height + 1.25, building.z] as [number, number, number],
    scale: [1, 2.4, 1] as [number, number, number], rotation: building.rotation,
  })) : [], [buildings, metropolis])
  const lightTransforms = useMemo(() => {
    const transforms: SkylineTransform[] = []
    const addFrontDetail = (building: SkylineBuilding, localX: number, y: number, localZ: number, scale: [number, number, number]) => {
      const cos = Math.cos(building.rotation)
      const sin = Math.sin(building.rotation)
      transforms.push({
        position: [building.x + localX * cos + localZ * sin, y, building.z - localX * sin + localZ * cos],
        scale, rotation: building.rotation,
      })
    }
    buildings.forEach((building) => {
      if (metropolis === 'aurora') {
        for (const side of [-1, 1]) addFrontDetail(
          building, side * building.width * 0.24, DISTRICT_GROUND_Y + building.height * 0.5,
          building.depth * 0.5, [0.04, building.height * 0.86, 0.035],
        )
        ;[0.25, 0.5, 0.75].forEach((level) => addFrontDetail(
          building, 0, DISTRICT_GROUND_Y + building.height * level,
          building.depth * 0.51, [building.width * 0.88, 0.045, 0.04],
        ))
        return
      }
      for (const side of [-1, 1]) addFrontDetail(
        building, side * building.width * 0.24, DISTRICT_GROUND_Y + building.height * 0.5,
        building.depth * 0.5, [0.045, building.height * 0.72, 0.03],
      )
      const levels = [0.52, 0.83, 1]
      const widths = [1, 0.76, 0.52]
      levels.forEach((level, index) => addFrontDetail(
        building, building.width * index * 0.1, DISTRICT_GROUND_Y + building.height * level + 0.055,
        building.depth * widths[index] * 0.52, [building.width * widths[index] * 0.76, 0.04, 0.028],
      ))
    })
    return transforms
  }, [buildings, metropolis])

  const gardenTransforms = useMemo(() => metropolis === 'aurora'
    ? buildings.filter((_, index) => index % 3 === 0).flatMap((building) => [0.5, 0.76].map((level) => ({
      position: [building.x, DISTRICT_GROUND_Y + building.height * level + 0.18, building.z + building.depth * 0.36] as [number, number, number],
      scale: [building.width * 0.72, 0.26, building.depth * 0.22] as [number, number, number], rotation: building.rotation,
    })))
    : [], [buildings, metropolis])

  return (
    <group name={`${metropolis}-distant-metropolis`}>
      <SkylineInstances transforms={bodyModel.transforms} colors={bodyModel.colors} geometry={bodyGeometry} material={materials.glass} />
      <SkylineInstances transforms={trimTransforms} geometry={unitBox} material={materials.trim} />
      <SkylineInstances transforms={lightTransforms} geometry={unitBox} material={materials.light} />
      {metropolis === 'aurora' && <SkylineInstances transforms={gardenTransforms} geometry={unitBox} material={materials.garden} />}
      {metropolis === 'oasis' && <SkylineInstances transforms={spireTransforms} geometry={spireGeometry} material={materials.light} />}
    </group>
  )
}

function Skybridge({ from, to, level }: { from: CompanionProps; to: CompanionProps; level: number }) {
  const model = useMemo(() => {
    const start = new THREE.Vector3(from.position[0], Math.min(from.height, to.height) * level, from.position[2])
    const end = new THREE.Vector3(to.position[0], start.y, to.position[2])
    const direction = end.clone().sub(start)
    const length = direction.length()
    return {
      position: start.clone().add(end).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), direction.normalize()),
      length,
    }
  }, [from, to, level])
  return (
    <group position={model.position} quaternion={model.quaternion}>
      <mesh>
        <boxGeometry args={[model.length, 0.42, 0.68]} />
        <meshPhysicalMaterial color="#416b72" emissive="#16383e" emissiveIntensity={0.55} metalness={0.65} roughness={0.18} clearcoat={1} transparent opacity={0.94} />
      </mesh>
      <mesh position={[0, -0.24, 0]}>
        <boxGeometry args={[model.length + 0.12, 0.09, 0.78]} />
        <meshStandardMaterial color="#89aeb3" metalness={0.92} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.24, 0.36]}>
        <boxGeometry args={[model.length, 0.045, 0.035]} />
        <meshBasicMaterial color="#b0fff0" toneMapped={false} />
      </mesh>
    </group>
  )
}

function OasisSkybridges({ mobile }: { mobile: boolean }) {
  const links = mobile
    ? [[0, 1, 0.5], [2, 3, 0.52]] as const
    : [[0, 1, 0.5], [2, 3, 0.52], [4, 5, 0.48], [6, 7, 0.5]] as const
  return <group name="neo-oasis-skybridges">{links.map(([from, to, level]) => (
    <Skybridge key={`${from}-${to}`} from={COMPANIONS[from]} to={COMPANIONS[to]} level={level} />
  ))}</group>
}

type FacadePanel = {
  position: THREE.Vector3
  quaternion: THREE.Quaternion
  xAxis: THREE.Vector3
  up: THREE.Vector3
  normal: THREE.Vector3
  width: number
  height: number
  lit: boolean
  warm: boolean
  silhouette: boolean
  shade: number
}

function WindowLights({ pointAt = towerPoint }: { pointAt?: TowerPoint }) {
  const { size } = useThree()
  const mobile = size.width < 768
  const framesRef = useRef<THREE.InstancedMesh>(null)
  const roomsRef = useRef<THREE.InstancedMesh>(null)
  const lightsRef = useRef<THREE.InstancedMesh>(null)
  const silhouettesRef = useRef<THREE.InstancedMesh>(null)
  const frameGeometry = useMemo(() => createFacadeFrameGeometry(), [])
  const panels = useMemo(() => {
    const random = seededRandom(417)
    const result: FacadePanel[] = []
    const columns = mobile ? 28 : 34
    const floors = mobile ? 46 : 54
    for (let floor = 1; floor < floors; floor += 1) {
      const t = (floor / (floors - 1)) * 0.94
      for (let column = 0; column < columns; column += 1) {
        const theta = (column / columns) * Math.PI * 2 + (floor % 2) * 0.008
        const position = pointAt(t, theta, 0.105)
        const before = pointAt(t, theta - 0.002, 0.105)
        const after = pointAt(t, theta + 0.002, 0.105)
        const up = pointAt(Math.min(0.999, t + 0.002), theta, 0.105)
          .sub(pointAt(Math.max(0.001, t - 0.002), theta, 0.105)).normalize()
        const tangent = after.sub(before).normalize()
        const normal = tangent.clone().cross(up).normalize().negate()
        const xAxis = up.clone().cross(normal).normalize()
        const basis = new THREE.Matrix4().makeBasis(xAxis, up, normal)
        const edgeA = pointAt(t, theta - Math.PI / columns, 0.105)
        const edgeB = pointAt(t, theta + Math.PI / columns, 0.105)
        const lit = random() < (floor % 9 === 0 ? 0.42 : 0.25)
        result.push({
          position,
          quaternion: new THREE.Quaternion().setFromRotationMatrix(basis),
          xAxis,
          up,
          normal,
          width: edgeA.distanceTo(edgeB) * 0.82,
          height: (TOWER_HEIGHT * 0.94 / (floors - 1)) * 0.7,
          lit,
          warm: random() > 0.6,
          silhouette: lit && random() > 0.48,
          shade: 0.78 + random() * 0.22,
        })
      }
    }
    return result
  }, [mobile, pointAt])
  const litPanels = useMemo(() => panels.filter((panel) => panel.lit), [panels])
  const silhouettes = useMemo(() => panels.filter((panel) => panel.silhouette), [panels])

  useEffect(() => {
    const frames = framesRef.current
    const rooms = roomsRef.current
    const lights = lightsRef.current
    const interiorShadows = silhouettesRef.current
    if (!frames || !rooms || !lights || !interiorShadows) return
    const dummy = new THREE.Object3D()
    const place = (mesh: THREE.InstancedMesh, panel: FacadePanel, index: number, offset: number, width: number, height: number, shiftX = 0, shiftY = 0) => {
      dummy.position.copy(panel.position)
        .addScaledVector(panel.normal, offset)
        .addScaledVector(panel.xAxis, shiftX)
        .addScaledVector(panel.up, shiftY)
      dummy.quaternion.copy(panel.quaternion)
      dummy.scale.set(width, height, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    }
    panels.forEach((panel, index) => {
      place(frames, panel, index, 0, panel.width, panel.height)
      place(rooms, panel, index, -0.035, panel.width * 0.8, panel.height * 0.72)
      const shade = panel.shade
      frames.setColorAt(index, new THREE.Color('#91a99e').multiplyScalar(shade))
      rooms.setColorAt(index, new THREE.Color('#10241f').multiplyScalar(0.7 + shade * 0.3))
    })
    litPanels.forEach((panel, index) => {
      place(lights, panel, index, -0.022, panel.width * 0.76, panel.height * 0.68)
      lights.setColorAt(index, new THREE.Color(panel.warm ? '#ffd9a0' : '#b8f1df'))
    })
    silhouettes.forEach((panel, index) => {
      place(interiorShadows, panel, index, -0.012, panel.width * 0.18, panel.height * 0.48, panel.width * 0.16, -panel.height * 0.1)
    })
    for (const mesh of [frames, rooms, lights, interiorShadows]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }, [panels, litPanels, silhouettes])

  return (
    <group>
      <instancedMesh ref={roomsRef} args={[undefined, undefined, panels.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" metalness={0.28} roughness={0.42} />
      </instancedMesh>
      <instancedMesh ref={lightsRef} args={[undefined, undefined, litPanels.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={0.92} />
      </instancedMesh>
      <instancedMesh ref={silhouettesRef} args={[undefined, undefined, silhouettes.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#07110e" transparent opacity={0.82} />
      </instancedMesh>
      <instancedMesh ref={framesRef} args={[undefined, undefined, panels.length]} frustumCulled={false} geometry={frameGeometry}>
        <meshStandardMaterial color="#ffffff" emissive="#29483e" emissiveIntensity={mobile ? 0.24 : 0.04} metalness={0.88} roughness={0.24} />
      </instancedMesh>
    </group>
  )
}

function CrownAssembly({ metal, gold, metropolis, pointAt }: { metal: THREE.Material; gold: THREE.Material; metropolis: MetropolisVariant; pointAt: TowerPoint }) {
  const slat = useMemo(() => new RoundedBoxGeometry(0.1, 1.35, 0.14, 2, 0.025), [])
  if (metropolis === 'aurora') {
    return <group position={[0, TOWER_HEIGHT, 0]} name="aurora-rooftop-sky-garden">
      <mesh position={[0, 0.28, 0]} material={metal}><boxGeometry args={[1.45, 0.56, 1.15]} /></mesh>
      <mesh position={[0, 0.62, 0]} material={gold}><boxGeometry args={[1.72, 0.12, 1.4]} /></mesh>
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((theta) => {
        const point = pointAt(1, theta, 0.08)
        return <mesh key={theta} position={[point.x, 0.25, point.z]}>
          <boxGeometry args={[0.42, 0.36, 0.42]} />
          <meshLambertMaterial color="#66856a" emissive="#172b20" emissiveIntensity={0.3} />
        </mesh>
      })}
    </group>
  }
  return (
    <group position={[0.32, TOWER_HEIGHT, -0.12]}>
      <mesh position={[0, 0.2, 0]} material={gold}><cylinderGeometry args={[1.2, 1.42, 0.4, 16]} /></mesh>
      <mesh position={[0, 0.65, 0]} material={metal}><cylinderGeometry args={[0.88, 1.1, 0.5, 16]} /></mesh>
      <mesh position={[0, 1.08, 0]} material={gold}><cylinderGeometry args={[0.56, 0.78, 0.36, 16]} /></mesh>
      <mesh position={[0, 1.48, 0]} material={metal}><cylinderGeometry args={[0.38, 0.48, 0.48, 16]} /></mesh>
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index / 12) * Math.PI * 2
        return <mesh key={index} geometry={slat} material={index % 3 === 0 ? gold : metal} position={[Math.cos(angle) * 0.92, 0.92, Math.sin(angle) * 0.92]} rotation={[0, -angle, 0]} />
      })}
      {[0.42, 1.58].map((height, index) => <mesh key={height} position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[index === 0 ? 1.2 : 0.49, 0.035, 6, 48]} />
        <meshBasicMaterial color={index === 0 ? '#e5c58e' : '#a9ead5'} toneMapped={false} transparent opacity={0.88} />
      </mesh>)}
      <mesh position={[0, 2.45, 0]} material={gold}><cylinderGeometry args={[0.035, 0.11, 1.55, 10]} /></mesh>
      <mesh position={[0, 3.25, 0]}><sphereGeometry args={[0.085, 10, 10]} /><meshBasicMaterial color="#ffe0a8" toneMapped={false} /></mesh>
    </group>
  )
}

/* eslint-disable react-hooks/immutability -- R3F intentionally mutates Three.js renderer and scene objects. */
function CinematicEnvironment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const target = generator.fromScene(room, 0.04)
    scene.environment = target.texture
    scene.environmentIntensity = 0.72
    room.dispose()
    generator.dispose()
    return () => {
      scene.environment = null
      target.dispose()
    }
  }, [gl, scene])
  return null
}

function CinematicTone({ metropolis }: { metropolis: MetropolisVariant }) {
  const { gl } = useThree()
  useEffect(() => {
    gl.toneMappingExposure = 1.02
    return () => { gl.toneMappingExposure = 1.02 }
  }, [gl, metropolis])
  return null
}

function WholeFrameMetrics() {
  const { gl } = useThree()
  useEffect(() => {
    gl.info.autoReset = false
    return () => { gl.info.autoReset = true }
  }, [gl])
  useFrame(() => { gl.info.reset() }, -100)
  return null
}
/* eslint-enable react-hooks/immutability */

function SignatureTower({ active, animate, input, metropolis }: { active: boolean; animate: boolean; input: PointerInput; metropolis: MetropolisVariant }) {
  const groupRef = useRef<THREE.Group>(null)
  const assemblyRef = useRef<THREE.Group>(null)
  const entryStarted = useRef<number | null>(null)
  const { size } = useThree()
  const mobile = size.width < 768
  const portraitTablet = !mobile && size.width < 1200 && size.height > size.width
  const compactLandscape = !mobile && !portraitTablet && size.width < 1200
  const horizontalOffset = mobile ? 6 : portraitTablet ? 16 : compactLandscape ? 26 : 23
  const verticalOffset = mobile ? -10.5 : portraitTablet ? -16 : -3.2
  const skylineScale = mobile ? 0.74 : portraitTablet ? 0.5 : compactLandscape ? 0.78 : 1
  const pointAt = metropolis === 'aurora' ? auroraTowerPoint : towerPoint
  const towerGeometry = useMemo(() => createTowerGeometry(pointAt), [pointAt])
  const bandGeometry = useMemo(() => createFacadeBands(pointAt), [pointAt])
  const fins = useMemo(() => Array.from({ length: 10 }, (_, index) => createFin((index / 10) * Math.PI * 2, false, 0, pointAt)), [pointAt])
  const structuralFins = useMemo(() => [0.4, 1.95, 3.55, 5.1].map((theta, index) => createFin(theta, false, index % 2 ? -0.32 : 0.32, pointAt)), [pointAt])
  const deckLevels = useMemo(() => metropolis === 'aurora' ? [0.26, 0.48, 0.72, 0.9, 0.975] : [0.26, 0.51, 0.76, 0.94, 0.975], [metropolis])
  const skyDecks = useMemo(() => deckLevels.map((t) => createDeckPlate(t, pointAt)), [deckLevels, pointAt])
  const skyDeckLights = useMemo(() => deckLevels.map((t) => createSkyDeck(t, pointAt)), [deckLevels, pointAt])
  const crownFins = useMemo(() => metropolis === 'aurora' ? [] : [0.18, Math.PI * 0.58, Math.PI * 1.08, Math.PI * 1.58].map((theta) => createFin(theta, true, 0, pointAt)), [metropolis, pointAt])
  const towerCap = useMemo(() => createCap((theta) => pointAt(1, theta, 0.01), 72), [pointAt])
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: mobile ? '#557078' : '#2d4850',
    metalness: 0.52,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    emissive: '#112930',
    emissiveIntensity: mobile ? 0.68 : 0.38,
  }), [mobile, metropolis])
  const metal = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#c1c0aa', metalness: 0.94, roughness: 0.2,
  }), [metropolis])
  const crownMetal = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#d0b47e', metalness: 0.92, roughness: 0.2,
  }), [metropolis])
  const deckMetal = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#bdc2aa',
    emissive: '#3b3c24', emissiveIntensity: 0.24, metalness: 0.9, roughness: 0.2,
  }), [metropolis])
  const deckLight = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#eed49f', toneMapped: false, transparent: true, opacity: 0.78,
  }), [metropolis])
  const companions = useMemo(() => COMPANIONS.map((config, index) => {
    if (metropolis === 'aurora') return config
    const terracedVariants = [1, 4, 3, 1]
    return {
      ...config,
      height: config.height * (config.secondary ? 1.1 : 1.04),
      width: config.width * (config.secondary ? 1.12 : 1.05),
      variant: terracedVariants[index % terracedVariants.length],
      helipad: undefined,
    }
  }), [metropolis])

  useFrame(({ clock }) => {
    const group = groupRef.current
    const assembly = assemblyRef.current
    if (!group || !assembly || !active) return
    const time = animate ? clock.getElapsedTime() : 0
    const target = -0.08 + (animate ? input.current.x * 0.025 : 0)
    group.rotation.y = animate ? group.rotation.y + (target - group.rotation.y) * 0.055 : target
    if (animate && entryStarted.current === null) entryStarted.current = time
    const progress = animate ? Math.min(1, (time - (entryStarted.current ?? time)) / 1.2) : 1
    const eased = 1 - Math.pow(1 - progress, 4)
    assembly.position.y = -2.1 * (1 - eased)
    assembly.scale.set(0.975 + eased * 0.025, 0.92 + eased * 0.08, 0.975 + eased * 0.025)
  })

  return (
    <group ref={groupRef} visible={active} position={[horizontalOffset, verticalOffset, 0]} scale={skylineScale} rotation={[0, -0.08, 0]}>
      <LivingDistrict active={active} animate={animate} mobile={mobile} metropolis={metropolis} />
      <MetropolisSkyline metropolis={metropolis} mobile={mobile} />
      {metropolis === 'oasis' && <OasisSkybridges mobile={mobile} />}
      <group ref={assemblyRef}>
      <mesh geometry={towerGeometry} material={glass} />
      <lineSegments geometry={bandGeometry}>
        <lineBasicMaterial color="#8ad3c0" transparent opacity={0.055} depthWrite={false} />
      </lineSegments>
      {fins.map((geometry, index) => <mesh key={index} geometry={geometry} material={metal} />)}
      {structuralFins.map((geometry, index) => <mesh key={index} geometry={geometry} material={crownMetal} />)}
      {skyDecks.map((geometry, index) => <mesh key={index} geometry={geometry} material={deckMetal} />)}
      {skyDeckLights.map((geometry, index) => <mesh key={index} geometry={geometry} material={deckLight} />)}
      {crownFins.map((geometry, index) => <mesh key={index} geometry={geometry} material={crownMetal} />)}
      <mesh geometry={towerCap} material={crownMetal} />
      <CrownAssembly metal={metal} gold={crownMetal} metropolis={metropolis} pointAt={pointAt} />
      <mesh position={[0, 0.32, 2.35]} material={metal}><boxGeometry args={[2.2, 0.18, 1.25]} /></mesh>
      {companions.map((config, index) => <CompanionTower key={index} config={config} animate={animate} metropolis={metropolis} />)}
      <WindowLights pointAt={pointAt} />
      <mesh position={[0, -0.32, 0]} scale={[1.45, 0.3, 1.1]}>
        <cylinderGeometry args={[3.5, 3.85, 1.1, 72]} />
        <meshStandardMaterial color="#101c19" metalness={0.62} roughness={0.34} />
      </mesh>
      <mesh position={[0, -0.88, 0]} scale={[1.7, 0.18, 1.32]}>
        <cylinderGeometry args={[4.1, 4.35, 0.8, 72]} />
        <meshStandardMaterial color="#1d2c27" metalness={0.48} roughness={0.42} />
      </mesh>
      <mesh position={[0, -1.18, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.45, 1.05, 1]}>
        <ringGeometry args={[4.3, 6.6, 96]} />
        <meshPhysicalMaterial color="#102d29" metalness={0.82} roughness={0.1} clearcoat={1} />
      </mesh>
      <pointLight position={[0, 1, 4]} color='#e0ca96' intensity={26} distance={18} decay={2} />
      {mobile && <pointLight position={[3, 18, 12]} color='#ede2c4' intensity={60} distance={48} decay={2} />}
      <pointLight position={[0.5, TOWER_HEIGHT + 1.2, 0.5]} color='#e5c58e' intensity={mobile ? 32 : 22} distance={12} decay={2} />
      </group>
    </group>
  )
}

function DigitalVeil({ active, animate, input }: { active: boolean; animate: boolean; input: PointerInput }) {
  const geometryRef = useRef<THREE.BufferGeometry>(null)
  const materialRef = useRef<THREE.PointsMaterial>(null)
  const size = 103
  const count = size * size
  const base = useMemo(() => {
    const values = new Float32Array(count * 3)
    for (let index = 0; index < count; index += 1) {
      values[index * 3] = (index % size - size / 2) * 0.9
      values[index * 3 + 1] = -2.1
      values[index * 3 + 2] = (Math.floor(index / size) - size / 2) * 0.9
    }
    return values
  }, [count, size])
  const positions = useMemo(() => new Float32Array(base), [base])
  const colors = useMemo(() => {
    const values = new Float32Array(count * 3)
    for (let index = 0; index < count; index += 1) {
      values[index * 3] = 0.16
      values[index * 3 + 1] = 0.62
      values[index * 3 + 2] = 0.52
    }
    return values
  }, [count])

  useFrame(({ clock }) => {
    const material = materialRef.current
    const targetOpacity = active ? 0.38 : 0.64
    if (material) material.opacity = animate ? material.opacity + (targetOpacity - material.opacity) * 0.04 : targetOpacity
    if (!animate) return
    const geometry = geometryRef.current
    if (!geometry) return
    const positionAttribute = geometry.attributes.position
    const colorAttribute = geometry.attributes.color
    const positionValues = positionAttribute.array as Float32Array
    const colorValues = colorAttribute.array as Float32Array
    const time = clock.getElapsedTime()
    const mouseX = input.current.x * 24
    const mouseZ = -input.current.y * 20
    for (let index = 0; index < count; index += 1) {
      const x = base[index * 3]
      const z = base[index * 3 + 2]
      const distance = Math.hypot(x - mouseX, z - mouseZ)
      const interaction = Math.max(0, 1 - distance / 11)
      positionValues[index * 3 + 1] = -2.1
        + Math.sin(x * 0.19 + time * 0.58) * 0.52
        + Math.cos(z * 0.16 - time * 0.42) * 0.38
        - interaction * 1.8
      const glow = 0.44 + interaction * 0.56
      colorValues[index * 3] = 0.12 * glow
      colorValues[index * 3 + 1] = 0.68 * glow
      colorValues[index * 3 + 2] = 0.57 * glow
    }
    positionAttribute.needsUpdate = true
    colorAttribute.needsUpdate = true
  })

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={materialRef} size={0.08} vertexColors transparent opacity={0.46} depthWrite={false} sizeAttenuation toneMapped={false} />
    </points>
  )
}

function CameraRig({ active, animate, input }: { active: boolean; animate: boolean; input: PointerInput }) {
  const { camera, size } = useThree()
  const lookAtRef = useRef(new THREE.Vector3())
  const desiredRef = useRef(new THREE.Vector3())
  const lookAt = lookAtRef.current
  const desired = desiredRef.current
  const mobile = size.width < 768
  const fieldOfView = mobile ? 48 : 42
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || camera.fov === fieldOfView) return
    Object.assign(camera, { fov: fieldOfView })
    camera.updateProjectionMatrix()
  }, [camera, fieldOfView])

  useFrame(({ clock }) => {
    if (active) {
      desired.set(mobile ? 22 : 25, mobile ? 24 : 22, mobile ? 122 : 98)
      if (animate) {
        desired.x += input.current.x * 0.65 + Math.sin(clock.getElapsedTime() * 0.1) * 0.32
        desired.y += input.current.y * 0.35
      }
      lookAt.set(mobile ? 6 : 4.5, mobile ? 25 : 11.2, -1)
    } else {
      desired.set(0, 14, 43)
      lookAt.set(0, -0.8, 0)
    }
    camera.position.lerp(desired, animate ? 0.035 : 1)
    camera.lookAt(lookAt)
  })
  return null
}

function ReadySignal({ metropolis, mobile }: { metropolis: MetropolisVariant; mobile: boolean }) {
  const { gl, scene } = useThree()
  useEffect(() => {
    let secondFrame = 0
    const reviewWindow = window as unknown as { __METROPOLIS_REVIEW__?: () => object }
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        window.__SCENE_READY__ = true
        window.__CITY_METRICS__ = () => ({
          drawCalls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          landmarks: COMPANIONS.length + 1 + (mobile ? SKYLINE_COUNT.mobile : SKYLINE_COUNT.desktop),
          metropolis,
          ...RENDER_METRICS,
        })
        reviewWindow.__METROPOLIS_REVIEW__ = () => {
          const group = scene.getObjectByName(`${metropolis}-distant-metropolis`)
          const meshes: object[] = []
          group?.children.forEach((child) => {
            if (!(child instanceof THREE.InstancedMesh)) return
            const matrix = new THREE.Matrix4()
            if (child.count > 0) child.getMatrixAt(0, matrix)
            meshes.push({
              count: child.count,
              visible: child.visible,
              materialVisible: (child.material as THREE.Material).visible,
              firstTransform: matrix.elements.slice(),
            })
          })
          return { present: Boolean(group), meshes }
        }
      })
    })
    return () => {
      cancelAnimationFrame(firstFrame)
      cancelAnimationFrame(secondFrame)
      delete reviewWindow.__METROPOLIS_REVIEW__
    }
  }, [gl, scene, metropolis, mobile])
  return null
}

function ExperienceScene({ activeSlide, motionPaused, metropolis }: { activeSlide: number; motionPaused: boolean; metropolis: MetropolisVariant }) {
  const input = useRef({ x: 0, y: 0 })
  const { size } = useThree()
  const mobile = size.width < 768
  const active = activeSlide === 1
  const animate = !REDUCED && !CAPTURE && !motionPaused
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      input.current.x = (event.clientX / window.innerWidth) * 2 - 1
      input.current.y = -(event.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    return () => window.removeEventListener('pointermove', onPointer)
  }, [])

  return (
    <>
      <color attach="background" args={['#0a0e0a']} />
      <fog attach="fog" args={['#10170f', 48, 148]} />
      <CinematicEnvironment />
      <CinematicTone metropolis={metropolis} />
      <ambientLight intensity={mobile ? 0.66 : 0.48} color='#c4c6a9' />
      <hemisphereLight args={['#ded8ba', '#10170f', 1.05]} />
      <directionalLight position={[-12, 26, 18]} intensity={3.8} color='#f0d6a4' />
      <directionalLight position={[20, 12, -14]} intensity={3.4} color='#8db9a0' />
      <directionalLight position={[2, 4, 24]} intensity={1.1} color='#d5cfb2' />
      <DigitalVeil active={active} animate={animate} input={input} />
      <SignatureTower active={active} animate={animate} input={input} metropolis={metropolis} />
      <CameraRig active={active} animate={animate} input={input} />
      <ReadySignal metropolis={metropolis} mobile={mobile} />
      {active && <EffectComposer multisampling={0}>
        <Bloom intensity={coarsePointer ? 0.36 : mobile ? 0.48 : 0.54} luminanceThreshold={mobile ? 0.68 : 0.72} luminanceSmoothing={0.42} mipmapBlur />
      </EffectComposer>}
    </>
  )
}

export default function ExperienceCanvas({ activeSlide, motionPaused, metropolis }: { activeSlide: number; motionPaused: boolean; metropolis: MetropolisVariant }) {
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches
  const [dpr, setDpr] = useState(() => initialRenderDpr(window.devicePixelRatio || 1, coarsePointer))
  const dprRef = useRef(dpr)
  const [pageVisible, setPageVisible] = useState(() => !document.hidden)

  useEffect(() => { dprRef.current = dpr }, [dpr])

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  return (
    <div className="experience-canvas" aria-hidden="true" data-page-visible={pageVisible} data-cinematic-canvas="true" data-metropolis={metropolis}>
      <Canvas
        dpr={dpr}
        frameloop={motionPaused || REDUCED || CAPTURE || !pageVisible ? 'demand' : 'always'}
        camera={{ position: [25, 21, 88], fov: 42, near: 0.1, far: 180 }}
        gl={{ antialias: window.devicePixelRatio <= 1.5, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.02
          gl.outputColorSpace = THREE.SRGBColorSpace
        }}
      >
        {!REDUCED && !CAPTURE && !motionPaused && <PerformanceMonitor
          flipflops={3}
          onChange={({ factor, fps }) => {
            const nextDpr = adaptRenderDpr(dprRef.current, factor, coarsePointer)
            dprRef.current = nextDpr
            RENDER_METRICS.dpr = nextDpr
            RENDER_METRICS.fps = Math.round(fps)
            setDpr(nextDpr)
          }}
          onFallback={() => {
            dprRef.current = 0.75
            RENDER_METRICS.dpr = 0.75
            setDpr(0.75)
          }}
        />}
        <WholeFrameMetrics />
        <ExperienceScene activeSlide={activeSlide} motionPaused={motionPaused} metropolis={metropolis} />
      </Canvas>
    </div>
  )
}
