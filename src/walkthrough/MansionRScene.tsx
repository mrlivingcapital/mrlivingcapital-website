import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { buildMansionModel } from './mansion/model'
import { useI18n } from '../lib/language'
import './MansionRScene.css'

const FACILITY_FA: Record<string, string> = {
  'Foundation & basement': 'پی و زیرزمین',
  'Ground floor': 'طبقه همکف',
  'Level 1': 'طبقه یک',
  'Level 2': 'طبقه دو',
  'Roof & sky lounge': 'بام و آسمان‌نشین',
  'Pool & gardens': 'استخر و باغ‌ها',
  'Private gym': 'باشگاه خصوصی',
  'Cinema & spa': 'سینما و اسپا',
  'Rooftop sky lounge': 'آسمان‌نشین روی بام',
}

type Selection = { level: number; label: string } | null
type MansionPart = {
  label: string
  level: number
  order: number
  home: THREE.Vector3
  object: THREE.Object3D
}

type MansionModel = {
  scene: THREE.Scene
  parts: MansionPart[]
  dispose: () => void
}

type MaterialObject = THREE.Object3D & { material: THREE.Material | THREE.Material[] }
const hasMaterial = (object: THREE.Object3D): object is MaterialObject => 'material' in object && Boolean(object.material)

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const ease = (value: number) => { const x = clamp(value); return x * x * (3 - 2 * x) }

function MansionRig({ progress, selection, hovered, onHover, onSelect, onComponentsChange }: {
  progress: number
  selection: Selection
  hovered: MansionPart | null
  onHover: (part: MansionPart | null) => void
  onSelect: (part: MansionPart) => void
  onComponentsChange: (count: number) => void
}) {
  const [model, setModel] = useState<MansionModel | null>(null)
  const modelRef = useRef<MansionModel | null>(null)
  const scatter = useRef(new Map<MansionPart, THREE.Vector3>())
  const { camera, size } = useThree()
  const cameraRef = useRef(camera)
  const hoverMaterial = useMemo(() => {
    const material = new THREE.LineBasicMaterial({ color: '#91dac5', transparent: true, opacity: 1 })
    material.name = 'MansionR · Cursor proximity highlight'
    return material
  }, [])

  useEffect(() => {
    let active = true
    const loader = new GLTFLoader()
    void buildMansionModel({ loadCar: async (url: string) => {
      const result = await loader.loadAsync(url)
      return { object: result.scene }
    } }).then((built) => {
      if (!active) { built.dispose(); return }
      built.parts.forEach((part, index) => {
        const angle = index * 2.399963
        const radius = 30 + (index % 7) * 3.2
        part.object.userData.mansionPart = part
        part.object.userData.homeRotation = part.object.rotation.clone()
        if (hasMaterial(part.object)) part.object.userData.homeMaterial = part.object.material
        part.object.position.copy(part.home)
        scatter.current.set(part, new THREE.Vector3(
          Math.cos(angle) * radius,
          part.home.y + 5 + (index % 5) * 1.6,
          Math.sin(angle) * radius,
        ))
      })
      onComponentsChange(built.parts.length)
      modelRef.current = built
      setModel(built)
    }).catch((error) => console.error('MansionR model could not load', error))
    return () => {
      active = false
      modelRef.current?.dispose()
      modelRef.current = null
    }
  }, [onComponentsChange])

  useEffect(() => {
    if (!hovered) return
    const originals: Array<{ object: MaterialObject; material: THREE.Material | THREE.Material[] }> = []
    hovered.object.traverse((object) => {
      if (hasMaterial(object)) {
        originals.push({ object, material: object.material })
        object.material = hoverMaterial
      }
    })
    return () => originals.forEach(({ object, material }) => { object.material = material })
  }, [hovered, hoverMaterial])

  useEffect(() => () => hoverMaterial.dispose(), [hoverMaterial])

  useFrame((_, delta) => {
    if (!model) return
    const alpha = 1 - Math.exp(-5.5 * delta)
    model.parts.forEach((part) => {
      const scattered = scatter.current.get(part) || part.home
      const local = ease(progress * 1.35 - part.order * 0.35)
      const target = scattered.clone().lerp(part.home, local)
      if (selection?.level === part.level) target.x += 13
      if (hovered === part) target.y += 0.65
      part.object.position.lerp(target, alpha)
      const homeRotation = part.object.userData.homeRotation as THREE.Euler
      part.object.rotation.x = THREE.MathUtils.damp(part.object.rotation.x, homeRotation.x, 5, delta)
      part.object.rotation.y = THREE.MathUtils.damp(part.object.rotation.y, homeRotation.y, 5, delta)
      part.object.rotation.z = THREE.MathUtils.damp(part.object.rotation.z, homeRotation.z, 5, delta)
    })
    if ('zoom' in cameraRef.current) {
      const targetZoom = size.width < 768 ? 1.1 + progress * 0.05 : 0.68 + progress * 0.32
      cameraRef.current.zoom = THREE.MathUtils.damp(cameraRef.current.zoom, targetZoom, 4, delta)
      cameraRef.current.updateProjectionMatrix()
    }
  })

  if (!model) return null
  const partFromEvent = (object: THREE.Object3D): MansionPart | undefined => {
    let current: THREE.Object3D | null = object
    while (current) {
      if (current.userData.mansionPart) return current.userData.mansionPart as MansionPart
      current = current.parent
    }
  }
  return <>
    <primitive
      object={model.scene}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); const part = partFromEvent(event.object); if (part) onHover(part) }}
      onPointerOut={() => onHover(null)}
      onClick={(event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); const part = partFromEvent(event.object); if (part) onSelect(part) }}
    />
    {size.width >= 768 && <OrbitControls
      makeDefault
      target={[0, 5, 0]}
      enableZoom={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
    />}
  </>
}

export default function MansionRScene() {
  const { t, language } = useI18n()
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [progress, setProgress] = useState(reducedMotion ? 1 : 0)
  const [selection, setSelection] = useState<Selection>(null)
  const [hovered, setHovered] = useState<MansionPart | null>(null)
  const [componentCount, setComponentCount] = useState(0)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.querySelector('[data-slide="mansionr"]')?.setAttribute('data-assembly', String(progress))
  }, [progress])

  useEffect(() => {
    if (reducedMotion || componentCount === 0) return
    let frame = 0
    const started = performance.now()
    const duration = 2600
    const assemble = (now: number) => {
      const next = clamp((now - started) / duration)
      setProgress(next)
      if (next < 1) frame = requestAnimationFrame(assemble)
    }
    frame = requestAnimationFrame(assemble)
    return () => cancelAnimationFrame(frame)
  }, [componentCount, reducedMotion])

  const selectFacility = (level: number, label: string) => setSelection({ level, label })
  const mobile = window.innerWidth < 768
  const frustumWidth = mobile ? 86 : 56 * (window.innerWidth / window.innerHeight)
  const facilityName = (label: string) => language === 'fa' ? FACILITY_FA[label] || label : label

  return (
    <div ref={stageRef} className="mansionr-stage" data-native-scroll>
      <div className="mansionr-copy">
        <span className="slide-eyebrow">{t('MANSIONR · THE ARCHITECTURE OF LIVING CAPITAL', 'MANSIONR · معماری سرمایه زنده')}</span>
        <h2>{t('The architecture of', 'معماری')}<br /><em>{t('living capital.', 'سرمایه زنده.')}</em></h2>
        <p>{t('A modular G+2 residence that assembles automatically. Explore its architecture, facilities and landscape, or continue scrolling at any time.', 'یک اقامتگاه ماژولار G+2 که به‌صورت خودکار شکل می‌گیرد. معماری، امکانات و فضای سبز آن را بررسی کنید یا در هر زمان به پیمایش ادامه دهید.')}</p>
        <div className="mansionr-property"><strong>MANSIONR</strong><span>{t('ARCHITECTURAL GAMIFICATION & ILLUSTRATION', 'تجربه تعاملی و تصویرسازی معماری')}</span><small>{t('Independent concept experience · not a real-estate project', 'تجربه مفهومی مستقل · پروژه ملکی واقعی نیست')}</small></div>
      </div>

      <div className="mansionr-canvas" aria-label={t('Interactive modular G+2 mansion', 'عمارت ماژولار تعاملی G+2')}>
        {reducedMotion ? <img src="/images/mansionr-assembled.png" alt={t('Assembled teal G+2 mansion with rooftop, glazing, pool and garden', 'عمارت G+2 فیروزه‌ای کامل‌شده با بام، نمای شیشه‌ای، استخر و باغ')} /> : <Canvas orthographic camera={{ position: [58, 42, 64], zoom: 0.68, left: -frustumWidth / 2, right: frustumWidth / 2, top: 38, bottom: -38, near: 0.1, far: 500 }} dpr={[1, 1.5]}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[20, 35, 25]} intensity={2.4} color="#a7d8ca" />
          <MansionRig progress={progress} selection={selection} hovered={hovered} onHover={setHovered} onSelect={(part) => selectFacility(part.level, part.label)} onComponentsChange={setComponentCount} />
        </Canvas>}
      </div>

      <div className="mansionr-view-controls" aria-label={t('Facility views', 'نماهای امکانات')}>
        <span>{t('EXPLORE FACILITIES', 'مشاهده امکانات')}</span>
        <button type="button" onClick={() => selectFacility(2, 'Pool & gardens')}>{t('Pool & gardens', 'استخر و باغ‌ها')}</button>
        <button type="button" onClick={() => selectFacility(1, 'Private gym')}>{t('Private gym', 'باشگاه خصوصی')}</button>
        <button type="button" onClick={() => selectFacility(5, 'Cinema & spa')}>{t('Cinema & spa', 'سینما و اسپا')}</button>
        <button type="button" onClick={() => selectFacility(6, 'Rooftop sky lounge')}>{t('Rooftop sky lounge', 'آسمان‌نشین روی بام')}</button>
        <button type="button" onClick={() => { setProgress(1); setSelection(null) }}>{t('Assembled view', 'نمای کامل')}</button>
      </div>

      <div className="mansionr-progress" aria-live="polite">
        <span>{progress === 0 ? t('RADIAL ASSEMBLY', 'شروع مونتاژ') : progress === 1 ? t('FULLY ASSEMBLED', 'عمارت کامل شد') : language === 'fa' ? `${Math.round(progress * 100)} درصد مونتاژ شد` : `${Math.round(progress * 100)}% ASSEMBLED`}</span>
        <i><b style={{ transform: `scaleX(${progress})` }} /></i>
        <small>{reducedMotion ? t('COMPOSED STATIC FRAME · FREE SCROLLING', 'نمای ثابت و کامل · پیمایش آزاد') : `${componentCount || '—'} ${t('COMPONENTS · AUTOMATIC ASSEMBLY · FREE SCROLLING', 'جزء · مونتاژ خودکار · پیمایش آزاد')}`}</small>
      </div>

      {selection && <aside className="mansionr-facility" aria-label={language === 'fa' ? `جزئیات ${facilityName(selection.label)}` : `${selection.label} details`}>
        <button type="button" aria-label={t('Close facility view', 'بستن نمای امکانات')} onClick={() => setSelection(null)}>×</button>
        <span>{t('FACILITY VIEW', 'جزئیات امکانات')}</span>
        <h3>{facilityName(selection.label)}</h3>
        <p>{t('The selected architectural level moves away from the structure so its internal layout and component relationships can be inspected.', 'طبقه انتخاب‌شده از ساختار جدا می‌شود تا بتوانید چیدمان داخلی و جایگاه اجزای آن را بهتر ببینید.')}</p>
      </aside>}
    </div>
  )
}
