import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type MetropolisVariant = 'aurora' | 'oasis'

type LivingDistrictProps = {
  active: boolean
  animate: boolean
  mobile: boolean
  metropolis: MetropolisVariant
}

type DistrictReview = {
  vehicleX: number
  metro: number
  cyclists: number
  metroX: number
  metroEntries: number
  metropolis: MetropolisVariant
}

type Vehicle = {
  axis: 'x' | 'z'
  lane: number
  direction: 1 | -1
  offset: number
  speed: number
  color: string
}

const GROUND_Y = -1.18
const COMPOSED_TIME = 4.8
const VEHICLE_COLORS = ['#8ba99e', '#c2a878', '#d8dfd7', '#27473e', '#6f8f84']

function createVehicles(count: number): Vehicle[] {
  return Array.from({ length: count }, (_, index) => {
    const sideStreet = index >= Math.ceil(count * 0.7)
    const direction = index % 2 === 0 ? 1 : -1
    return {
      axis: sideStreet ? 'z' : 'x',
      lane: sideStreet
        ? (index % 3 === 0 ? -29.5 : 29.5) + direction * 0.9
        : 12.4 + direction * 0.92,
      direction,
      offset: (index * 0.173 + 0.08) % 1,
      speed: 0.018 + (index % 4) * 0.0025,
      color: VEHICLE_COLORS[index % VEHICLE_COLORS.length],
    }
  })
}

type InstanceTransform = { position: [number, number, number]; scale?: [number, number, number] }

function mergeTransforms(source: THREE.BufferGeometry, transforms: InstanceTransform[]) {
  const geometries = transforms.map((transform) => {
    const geometry = source.clone()
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...transform.position),
      new THREE.Quaternion(),
      new THREE.Vector3(...(transform.scale ?? [1, 1, 1])),
    )
    geometry.applyMatrix4(matrix)
    return geometry
  })
  const merged = mergeGeometries(geometries, false)
  geometries.forEach((geometry) => geometry.dispose())
  return merged ?? source.clone()
}

function StaticInstances({
  transforms,
  geometry,
  material,
}: {
  transforms: InstanceTransform[]
  geometry: THREE.BufferGeometry
  material: THREE.Material
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    transforms.forEach((transform, index) => {
      dummy.position.set(...transform.position)
      dummy.scale.set(...(transform.scale ?? [1, 1, 1]))
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    invalidate()
  }, [transforms, invalidate])
  return <instancedMesh ref={ref} args={[geometry, material, transforms.length]} />
}

function Cyclists({ active, animate, mobile }: LivingDistrictProps) {
  const count = mobile ? 1 : 2
  const wheelsRef = useRef<THREE.InstancedMesh>(null)
  const bodiesRef = useRef<THREE.InstancedMesh>(null)
  const headsRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const base = useMemo(() => new THREE.Vector3(), [])
  const rotation = useMemo(() => new THREE.Quaternion(), [])
  const bodyRotation = useMemo(() => new THREE.Quaternion(), [])
  const bodyEuler = useMemo(() => new THREE.Euler(), [])
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  useFrame(({ clock }) => {
    const wheels = wheelsRef.current
    const bodies = bodiesRef.current
    const heads = headsRef.current
    if (!wheels || !bodies || !heads || (!active && animate)) return
    const time = animate ? clock.getElapsedTime() : COMPOSED_TIME
    for (let index = 0; index < count; index += 1) {
      const direction = index % 2 === 0 ? 1 : -1
      const progress = (0.28 + index * 0.43 + time * 0.011) % 1
      base.set(direction > 0 ? -29 + progress * 58 : 29 - progress * 58, GROUND_Y + 0.18, 15.55)
      rotation.setFromAxisAngle(upAxis, direction > 0 ? 0 : Math.PI)
      for (let wheel = 0; wheel < 2; wheel += 1) {
        dummy.position.set(wheel === 0 ? -0.27 : 0.27, 0.18, 0).applyQuaternion(rotation).add(base)
        dummy.quaternion.copy(rotation)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        wheels.setMatrixAt(index * 2 + wheel, dummy.matrix)
      }
      dummy.position.set(0.02, 0.68, 0).applyQuaternion(rotation).add(base)
      bodyEuler.set(0, direction > 0 ? 0 : Math.PI, -0.25)
      bodyRotation.setFromEuler(bodyEuler)
      dummy.quaternion.copy(bodyRotation)
      dummy.updateMatrix()
      bodies.setMatrixAt(index, dummy.matrix)
      dummy.position.set(0.09, 0.94, 0).applyQuaternion(rotation).add(base)
      dummy.quaternion.copy(rotation)
      dummy.updateMatrix()
      heads.setMatrixAt(index, dummy.matrix)
    }
    wheels.instanceMatrix.needsUpdate = true
    bodies.instanceMatrix.needsUpdate = true
    heads.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={wheelsRef} args={[undefined, undefined, count * 2]} frustumCulled={false}>
        <torusGeometry args={[0.18, 0.022, 5, 14]} />
        <meshStandardMaterial color="#8fa99e" metalness={0.8} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={bodiesRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <cylinderGeometry args={[0.075, 0.1, 0.36, 6]} />
        <meshStandardMaterial color="#315c4f" roughness={0.65} />
      </instancedMesh>
      <instancedMesh ref={headsRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[0.09, 7, 5]} />
        <meshStandardMaterial color="#c6b18b" roughness={0.7} />
      </instancedMesh>
    </group>
  )
}

const METRO_CAR_CENTERS = [-3.3, 0, 3.3] as const
const METRO_DURATION = 10.5

function Metro({
  active, animate, metropolis, review,
}: {
  active: boolean
  animate: boolean
  metropolis: MetropolisVariant
  review: { current: DistrictReview }
}) {
  const trainRef = useRef<THREE.Group>(null)
  const entryStarted = useRef<number | null>(null)
  const wasActive = useRef(false)
  const mounted = useRef(false)
  const invalidate = useThree((state) => state.invalidate)
  const body = useMemo(() => new RoundedBoxGeometry(3.1, 0.72, 0.94, 2, 0.1), [])
  const roof = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 1, 0.08), [])
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  const bodiesRef = useRef<THREE.InstancedMesh>(null)
  const windowsRef = useRef<THREE.InstancedMesh>(null)
  const trainMetal = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#bfc2b8',
    metalness: 0.92,
    roughness: 0.18,
  }), [metropolis])
  const detailMetal = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#56655e', metalness: 0.88, roughness: 0.26,
  }), [metropolis])
  const accent = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#f0cf92', toneMapped: false,
  }), [metropolis])
  const roofTransforms = useMemo(() => METRO_CAR_CENTERS.map((x) => ({
    position: [x, 0.42, 0] as [number, number, number], scale: [2.64, 0.12, 0.7] as [number, number, number],
  })), [])
  const skirtTransforms = useMemo(() => METRO_CAR_CENTERS.map((x) => ({
    position: [x, -0.39, 0] as [number, number, number], scale: [3.02, 0.18, 0.86] as [number, number, number],
  })), [])
  const accentTransforms = useMemo(() => METRO_CAR_CENTERS.flatMap((x) => [-1, 1].map((side) => ({
    position: [x, -0.19, side * 0.48] as [number, number, number], scale: [2.82, 0.055, 0.018] as [number, number, number],
  }))), [])
  const doorTransforms = useMemo(() => METRO_CAR_CENTERS.flatMap((x) => [-1, 1].flatMap((side) => [-0.72, 0.72].map((door) => ({
    position: [x + door, 0.01, side * 0.487] as [number, number, number], scale: [0.026, 0.54, 0.016] as [number, number, number],
  })))), [])
  const headlightTransforms = useMemo(() => [-1, 1].flatMap((end) => [-1, 1].map((side) => ({
    position: [end * 4.86, -0.08, side * 0.27] as [number, number, number], scale: [0.045, 0.12, 0.16] as [number, number, number],
  }))), [])

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    entryStarted.current = null
    wasActive.current = false
  }, [metropolis])

  useEffect(() => {
    const bodies = bodiesRef.current
    if (!bodies) return
    const dummy = new THREE.Object3D()
    METRO_CAR_CENTERS.forEach((x, index) => {
      dummy.position.set(x, 0, 0)
      dummy.updateMatrix()
      bodies.setMatrixAt(index, dummy.matrix)
    })
    bodies.instanceMatrix.needsUpdate = true
  }, [])
  useEffect(() => {
    const windows = windowsRef.current
    if (!windows) return
    const dummy = new THREE.Object3D()
    let index = 0
    for (let car = -1; car <= 1; car += 1) {
      for (let pane = 0; pane < 5; pane += 1) {
        for (const side of [-1, 1]) {
          dummy.position.set(car * 3.3 - 1.02 + pane * 0.51, 0.08, side * 0.478)
          dummy.updateMatrix()
          windows.setMatrixAt(index, dummy.matrix)
          const warmPane = pane % 3 === 0
          windows.setColorAt(index, new THREE.Color(warmPane ? '#f0d3a0' : '#b8ded2'))
          index += 1
        }
      }
    }
    windows.instanceMatrix.needsUpdate = true
    if (windows.instanceColor) windows.instanceColor.needsUpdate = true
    invalidate()
  }, [metropolis, invalidate])
  useFrame(({ clock }) => {
    const train = trainRef.current
    if (!train) return
    if (!active) {
      wasActive.current = false
      return
    }
    if (!animate) {
      const composedX = -45 + (COMPOSED_TIME / METRO_DURATION) * 90
      train.position.set(composedX, GROUND_Y + 0.69, 7.55)
      // eslint-disable-next-line react-hooks/immutability -- External diagnostics mirror the composed Three.js frame.
      review.current.metroX = composedX
      return
    }
    const time = clock.getElapsedTime()
    if (!wasActive.current || entryStarted.current === null) {
      entryStarted.current = time
      wasActive.current = true
      review.current.metroEntries += 1
    }
    const progress = Math.min(1, Math.max(0, time - entryStarted.current) / METRO_DURATION)
    const metroX = -45 + progress * 90
    train.position.set(metroX, GROUND_Y + 0.69, 7.55)
    review.current.metroX = metroX
  })
  return (
    <group ref={trainRef} position={[-45, GROUND_Y + 0.69, 7.55]} name={`${metropolis}-metro`}>
      <instancedMesh ref={bodiesRef} args={[body, trainMetal, 3]} />
      <StaticInstances transforms={roofTransforms} geometry={roof} material={detailMetal} />
      <StaticInstances transforms={skirtTransforms} geometry={unitBox} material={detailMetal} />
      <StaticInstances transforms={accentTransforms} geometry={unitBox} material={accent} />
      <StaticInstances transforms={doorTransforms} geometry={unitBox} material={detailMetal} />
      <StaticInstances transforms={headlightTransforms} geometry={unitBox} material={accent} />
      <instancedMesh ref={windowsRef} args={[undefined, undefined, 30]}>
        <boxGeometry args={[0.38, 0.27, 0.018]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={0.88} />
      </instancedMesh>
    </group>
  )
}

export default function LivingDistrict({ active, animate, mobile, metropolis }: LivingDistrictProps) {
  const vehicles = useMemo(() => createVehicles(mobile ? 7 : 11), [mobile])
  const bodiesRef = useRef<THREE.InstancedMesh>(null)
  const cabinsRef = useRef<THREE.InstancedMesh>(null)
  const lightsRef = useRef<THREE.InstancedMesh>(null)
  const review = useRef<DistrictReview>({
    vehicleX: 0, metro: 1, cyclists: mobile ? 1 : 2, metroX: -45, metroEntries: 0, metropolis,
  })
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const lightDummy = useMemo(() => new THREE.Object3D(), [])
  const bodyGeometry = useMemo(() => new RoundedBoxGeometry(1.02, 0.28, 0.48, 1, 0.06), [])
  const cabinGeometry = useMemo(() => new RoundedBoxGeometry(0.52, 0.22, 0.4, 1, 0.045), [])

  const materials = useMemo(() => ({
    ground: new THREE.MeshBasicMaterial({ color: '#080d0a' }),
    road: new THREE.MeshBasicMaterial({ color: '#111712' }),
    sidewalk: new THREE.MeshBasicMaterial({ color: '#25271e' }),
    marking: new THREE.MeshBasicMaterial({ color: '#c2b18a', transparent: true, opacity: 0.52 }),
    rail: new THREE.MeshStandardMaterial({ color: '#b4a783', metalness: 0.94, roughness: 0.24 }),
    sleeper: new THREE.MeshStandardMaterial({ color: '#2b2c23', metalness: 0.4, roughness: 0.6 }),
    pole: new THREE.MeshStandardMaterial({ color: '#9c8b68', metalness: 0.85, roughness: 0.3 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#f3d9a3', toneMapped: false }),
    lightPool: new THREE.MeshBasicMaterial({ color: '#d9b978', transparent: true, opacity: 0.09, depthWrite: false, toneMapped: false }),
    trunk: new THREE.MeshStandardMaterial({ color: '#23382e', roughness: 0.85 }),
    canopy: new THREE.MeshStandardMaterial({ color: '#244434', roughness: 0.82 }),
  }), [metropolis])
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  const unitPole = useMemo(() => new THREE.CylinderGeometry(0.035, 0.045, 1, 6), [])
  const treeTrunk = useMemo(() => new THREE.CylinderGeometry(0.07, 0.1, 1, 6), [])
  const treeCanopy = useMemo(() => new THREE.IcosahedronGeometry(0.55, 1), [])

  const laneMarkers = useMemo(() => {
    const result: { position: [number, number, number]; scale: [number, number, number] }[] = []
    for (let x = -27; x <= 27; x += 2.6) result.push({ position: [x, GROUND_Y + 0.075, 12.4], scale: [1.15, 0.018, 0.055] })
    for (const x of [-29.5, 29.5]) {
      for (let z = -10; z <= 9; z += 2.6) result.push({ position: [x, GROUND_Y + 0.075, z], scale: [0.055, 0.018, 1.15] })
    }
    return result
  }, [])
  const crosswalks = useMemo(() => {
    const result: { position: [number, number, number]; scale: [number, number, number] }[] = []
    for (const intersection of [-29.5, 29.5]) {
      for (let stripe = -3; stripe <= 3; stripe += 1) {
        result.push({ position: [intersection + stripe * 0.48, GROUND_Y + 0.082, 12.4], scale: [0.22, 0.02, 3.45] })
      }
    }
    return result
  }, [])
  const sleepers = useMemo(() => Array.from({ length: mobile ? 30 : 44 }, (_, index) => ({
    position: [-32 + index * (64 / ((mobile ? 30 : 44) - 1)), GROUND_Y + 0.12, 7.55] as [number, number, number],
    scale: [0.12, 0.08, 1.45] as [number, number, number],
  })), [mobile])
  const streetLights = useMemo(() => {
    const positions: [number, number][] = []
    const spacing = mobile ? 8 : 5.5
    for (let x = -27.5; x <= 27.5; x += spacing) {
      positions.push([x, 9.65], [x + spacing * 0.45, 15.25])
    }
    return positions
  }, [mobile])
  const poles = useMemo(() => streetLights.map(([x, z]) => ({ position: [x, GROUND_Y + 1.2, z] as [number, number, number], scale: [1, 2.4, 1] as [number, number, number] })), [streetLights])
  const lamps = useMemo(() => streetLights.map(([x, z]) => ({ position: [x + 0.18, GROUND_Y + 2.42, z] as [number, number, number], scale: [0.54, 0.065, 0.15] as [number, number, number] })), [streetLights])
  const lightPoolGeometry = useMemo(() => new THREE.CircleGeometry(0.62, 16).rotateX(-Math.PI / 2), [])
  const lightPools = useMemo(() => streetLights.map(([x, z]) => ({
    position: [x + 0.18, GROUND_Y + 0.075, z] as [number, number, number], scale: [1.65, 1, 1.65] as [number, number, number],
  })), [streetLights])
  const trees = useMemo(() => {
    const count = mobile ? 7 : 11
    return Array.from({ length: count }, (_, index) => ({
      x: -25 + index * (50 / (count - 1)),
      z: index % 2 === 0 ? 17.25 : 9.1,
      scale: 0.82 + (index % 3) * 0.1,
    }))
  }, [mobile])
  const trunks = useMemo(() => trees.map((tree) => ({ position: [tree.x, GROUND_Y + 0.48 * tree.scale, tree.z] as [number, number, number], scale: [tree.scale, tree.scale, tree.scale] as [number, number, number] })), [trees])
  const canopies = useMemo(() => trees.map((tree) => ({ position: [tree.x, GROUND_Y + 1.25 * tree.scale, tree.z] as [number, number, number], scale: [tree.scale, tree.scale * 1.15, tree.scale] as [number, number, number] })), [trees])
  const roadGeometry = useMemo(() => mergeTransforms(unitBox, [
    { position: [0, GROUND_Y, 12.4], scale: [66, 0.1, 4.7] },
    { position: [-29.5, GROUND_Y, 0.7], scale: [4.7, 0.1, 28] },
    { position: [29.5, GROUND_Y, 0.7], scale: [4.7, 0.1, 28] },
  ]), [unitBox])
  const sidewalkGeometry = useMemo(() => mergeTransforms(unitBox, [
    { position: [0, GROUND_Y + 0.02, 9.65], scale: [66, 0.12, 0.72] },
    { position: [0, GROUND_Y + 0.02, 15.15], scale: [66, 0.12, 0.72] },
    { position: [10, GROUND_Y + 0.15, 6.45], scale: [8.5, 0.25, 1.1] },
  ]), [unitBox])
  const railGeometry = useMemo(() => mergeTransforms(unitBox, [7.13, 7.97].map((z) => ({
    position: [0, GROUND_Y + 0.2, z] as [number, number, number],
    scale: [66, 0.07, 0.055] as [number, number, number],
  }))), [unitBox])
  const viaductGeometry = useMemo(() => {
    const transforms: InstanceTransform[] = [
      { position: [0, GROUND_Y + 0.04, 7.55], scale: [66, 0.16, 1.65] },
    ]
    for (let x = -28; x <= 28; x += 8) {
      transforms.push({ position: [x, GROUND_Y - 0.38, 7.55], scale: [0.22, 0.85, 0.72] })
    }
    return mergeTransforms(unitBox, transforms)
  }, [unitBox])
  const streetMetalGeometry = useMemo(() => {
    const station = mergeTransforms(unitBox, [
      { position: [10, GROUND_Y + 1.85, 6.35], scale: [7.2, 0.12, 1.25] },
      { position: [6.8, GROUND_Y + 1, 6.35], scale: [0.09, 1.8, 0.09] },
      { position: [13.2, GROUND_Y + 1, 6.35], scale: [0.09, 1.8, 0.09] },
    ])
    const streetPoles = mergeTransforms(unitPole, poles)
    const merged = mergeGeometries([station, streetPoles], false)
    station.dispose()
    streetPoles.dispose()
    return merged ?? station.clone()
  }, [unitBox, unitPole, poles])

  useEffect(() => {
    for (const mesh of [bodiesRef.current, cabinsRef.current, lightsRef.current]) {
      mesh?.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    }
    vehicles.forEach((vehicle, index) => {
      bodiesRef.current?.setColorAt(index, new THREE.Color(vehicle.color))
      cabinsRef.current?.setColorAt(index, new THREE.Color('#1b302a'))
      for (let lamp = 0; lamp < 4; lamp += 1) {
        lightsRef.current?.setColorAt(index * 4 + lamp, new THREE.Color(lamp < 2 ? '#f4dfae' : '#b45f4d'))
      }
    })
    for (const mesh of [bodiesRef.current, cabinsRef.current, lightsRef.current]) {
      if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    review.current.metropolis = metropolis
    ;(window as unknown as { __DISTRICT_REVIEW__?: () => object }).__DISTRICT_REVIEW__ = () => ({
      ...review.current,
      vehicles: vehicles.length,
      streetLights: streetLights.length,
      active,
      moving: animate,
    })
    return () => { delete (window as unknown as { __DISTRICT_REVIEW__?: () => object }).__DISTRICT_REVIEW__ }
  }, [vehicles, animate, metropolis, streetLights.length, active])

  useFrame(({ clock }) => {
    const bodies = bodiesRef.current
    const cabins = cabinsRef.current
    const lights = lightsRef.current
    if (!bodies || !cabins || !lights || (!active && animate)) return
    const time = animate ? clock.getElapsedTime() : COMPOSED_TIME
    vehicles.forEach((vehicle, index) => {
      const progress = (vehicle.offset + time * vehicle.speed) % 1
      const x = vehicle.axis === 'x'
        ? (vehicle.direction > 0 ? -31 + progress * 62 : 31 - progress * 62)
        : vehicle.lane
      const z = vehicle.axis === 'z'
        ? (vehicle.direction > 0 ? -11 + progress * 25 : 14 - progress * 25)
        : vehicle.lane
      const rotation = vehicle.axis === 'z' ? Math.PI / 2 : 0
      dummy.position.set(x, GROUND_Y + 0.32, z)
      dummy.rotation.set(0, rotation + (vehicle.direction < 0 ? Math.PI : 0), 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      bodies.setMatrixAt(index, dummy.matrix)
      dummy.position.y += 0.22
      dummy.updateMatrix()
      cabins.setMatrixAt(index, dummy.matrix)
      for (let lamp = 0; lamp < 4; lamp += 1) {
        const front = lamp < 2
        lightDummy.position.set(front ? 0.51 : -0.51, -0.02, lamp % 2 === 0 ? -0.16 : 0.16)
        lightDummy.position.applyQuaternion(dummy.quaternion).add(dummy.position)
        lightDummy.position.y = GROUND_Y + 0.33
        lightDummy.quaternion.copy(dummy.quaternion)
        lightDummy.scale.set(1, 1, 1)
        lightDummy.updateMatrix()
        lights.setMatrixAt(index * 4 + lamp, lightDummy.matrix)
      }
      if (index === 0) review.current.vehicleX = x
    })
    bodies.instanceMatrix.needsUpdate = true
    cabins.instanceMatrix.needsUpdate = true
    lights.instanceMatrix.needsUpdate = true
  })

  return (
    <group name="living-signature-district" visible={active}>
      <mesh position={[0, GROUND_Y - 0.09, 3]} rotation={[-Math.PI / 2, 0, 0]} material={materials.ground}>
        <planeGeometry args={[180, 160]} />
      </mesh>
      <mesh geometry={roadGeometry} material={materials.road} />
      <mesh geometry={sidewalkGeometry} material={materials.sidewalk} />
      <StaticInstances transforms={[...laneMarkers, ...crosswalks]} geometry={unitBox} material={materials.marking} />
      <StaticInstances transforms={sleepers} geometry={unitBox} material={materials.sleeper} />
      <mesh geometry={viaductGeometry} material={materials.sleeper} />
      <mesh geometry={railGeometry} material={materials.rail} />
      <mesh geometry={streetMetalGeometry} material={materials.pole} />
      <StaticInstances transforms={lightPools} geometry={lightPoolGeometry} material={materials.lightPool} />
      <StaticInstances transforms={lamps} geometry={unitBox} material={materials.lamp} />
      <StaticInstances transforms={trunks} geometry={treeTrunk} material={materials.trunk} />
      <StaticInstances transforms={canopies} geometry={treeCanopy} material={materials.canopy} />
      <Metro active={active} animate={animate} metropolis={metropolis} review={review} />
      <Cyclists active={active} animate={animate} mobile={mobile} metropolis={metropolis} />
      <instancedMesh ref={bodiesRef} args={[bodyGeometry, undefined, vehicles.length]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" metalness={0.78} roughness={0.26} />
      </instancedMesh>
      <instancedMesh ref={cabinsRef} args={[cabinGeometry, undefined, vehicles.length]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" metalness={0.7} roughness={0.2} />
      </instancedMesh>
      <instancedMesh ref={lightsRef} args={[undefined, undefined, vehicles.length * 4]} frustumCulled={false}>
        <sphereGeometry args={[0.045, 6, 4]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
