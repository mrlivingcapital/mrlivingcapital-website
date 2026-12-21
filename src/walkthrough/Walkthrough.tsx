import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Menu, X } from 'lucide-react'
import {
  ContactSlide, CorridorsSlide, DecisionLabSlide,
  FounderSlide, LayersSlide, LetsTalkSlide, MarketSlide,
  OpeningSlide, ThesisSlide,
} from './Slides'
import PhaseOneDemo from './PhaseOneDemo'
import SocialRail from './SocialRail'
import { trackMandateClick } from '../lib/conversions'
import { supportsCinematicReview } from '../lib/renderer-mode'
import { activeSceneIndex } from './scene-layout'
import { LanguageContext, translate, type Language } from '../lib/language'
import type { MetropolisVariant } from './LivingDistrict'
import './Walkthrough.css'

const ExperienceCanvas = lazy(() => import('./ExperienceCanvas'))
const CinematicExperienceCanvas = lazy(() => import('./CinematicExperienceCanvas'))
const MansionRScene = lazy(() => import('./MansionRScene'))
const CINEMATIC_DEMO = new URLSearchParams(window.location.search).get('walkthrough-demo') === '1'
const CINEMATIC_REVIEW = supportsCinematicReview(import.meta.env.PROD, window.location.search)
const COMPOSED_CAPTURE = new URLSearchParams(window.location.search).has('capture')

const PRODUCTION_SLIDES = [
  { id: 'architecture', label: 'Introduction', labelFa: 'معرفی', short: 'Opening', shortFa: 'آغاز', steps: 1 },
  { id: 'founder-letter', label: 'The Founder', labelFa: 'بنیان‌گذار', short: 'Founder', shortFa: 'بنیان‌گذار', steps: 1 },
  { id: 'investor-intelligence', label: 'Investor Intelligence', labelFa: 'هوشمندی سرمایه‌گذار', short: 'Method', shortFa: 'روش', steps: 1 },
  { id: 'intelligence-layers', label: 'The Intelligence Layer', labelFa: 'لایه‌های هوشمندی', short: 'Five Layers', shortFa: 'پنج لایه', steps: 1 },
  { id: 'market-intelligence', label: 'Market Intelligence', labelFa: 'هوشمندی بازار', short: 'Evidence', shortFa: 'شواهد', steps: 1 },
  { id: 'decision-lab', label: 'Investment Decision Lab', labelFa: 'آزمایشگاه تصمیم سرمایه‌گذاری', short: 'Decision Lab', shortFa: 'آزمایشگاه تصمیم', steps: 1 },
  { id: 'corridors', label: 'Why These Corridors', labelFa: 'چرا این مسیرها؟', short: 'Corridors', shortFa: 'مسیرها', steps: 1 },
  { id: 'mansionr', label: 'MansionR · The Architecture of Living Capital', labelFa: 'MansionR · معماری سرمایه زنده', short: 'MansionR', shortFa: 'MansionR', steps: 1 },
  { id: 'lets-talk', label: 'Let’s Talk & Common Questions', labelFa: 'گفتگو و پرسش‌های متداول', short: 'Let’s Talk', shortFa: 'گفتگو', steps: 1 },
  { id: 'inquiry', label: 'The Partnership Conversation', labelFa: 'گفتگوی همکاری', short: 'Contact', shortFa: 'تماس', steps: 1 },
]

const SLIDES = CINEMATIC_REVIEW
  ? [PRODUCTION_SLIDES[1], PRODUCTION_SLIDES[0], ...PRODUCTION_SLIDES.slice(2)]
  : PRODUCTION_SLIDES
const CITY_INDEX = SLIDES.findIndex((slide) => slide.id === 'architecture')

const ALIASES: Record<string, string> = {
  'founder-stats': 'founder-letter', thesis: 'investor-intelligence',
  blog: 'lets-talk', 'field-notes': 'lets-talk', 'lead-magnet': 'lets-talk',
  'hidden-gems': 'lets-talk', 'private-opportunities': 'lets-talk',
  'distress-deals': 'lets-talk', 'whats-next': 'lets-talk', faq: 'lets-talk',
  market: 'market-intelligence', contact: 'inquiry', 'corridor-brief': 'inquiry',
  mansion: 'mansionr', 'mansion-r': 'mansionr', residence: 'mansionr', flagship: 'mansionr',
}

function indexForHash(hash: string) {
  const raw = hash.replace('#', '')
  const id = ALIASES[raw] || raw
  const index = SLIDES.findIndex((slide) => slide.id === id)
  return index >= 0 ? index : 0
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export default function Walkthrough() {
  const rootRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const lockTimer = useRef<number | undefined>(undefined)
  const scrollFrame = useRef(0)
  const programmaticTarget = useRef<number | null>(null)
  const initialScrollReady = useRef(false)
  const historyAction = useRef<'push' | 'replace' | 'none'>('replace')
  const historyReady = useRef(false)
  const touchStart = useRef({ x: 0, y: 0 })
  const [active, setActive] = useState(() => indexForHash(window.location.hash))
  const [step, setStep] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const activeRef = useRef(active)
  const menuOpenRef = useRef(menuOpen)
  useEffect(() => { activeRef.current = active }, [active])
  useEffect(() => { menuOpenRef.current = menuOpen }, [menuOpen])
  const [webgl] = useState(supportsWebGL)
  const [language, setLanguage] = useState<Language>(() => CINEMATIC_REVIEW && new URLSearchParams(window.location.search).get('lang') === 'fa' ? 'fa' : 'en')
  const [metropolis, setMetropolis] = useState<MetropolisVariant>(() => new URLSearchParams(window.location.search).get('metropolis') === 'aurora' ? 'aurora' : 'oasis')
  const defaultTitle = useRef(document.title)
  const [motionPaused, setMotionPaused] = useState(() => {
    try { return window.localStorage.getItem('mrlc-motion-paused') === 'true' } catch { return false }
  })
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const toggleMotion = useCallback(() => {
    setMotionPaused((current) => {
      const next = !current
      try { window.localStorage.setItem('mrlc-motion-paused', String(next)) } catch { /* Session state still works. */ }
      return next
    })
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
    document.title = language === 'fa' ? 'MR Living Capital | سرمایه‌گذاری هوشمند ملکی' : defaultTitle.current
    return () => { document.documentElement.lang = 'en'; document.title = defaultTitle.current }
  }, [language])

  const toggleLanguage = useCallback(() => {
    const next: Language = language === 'fa' ? 'en' : 'fa'
    setLanguage(next)
    const url = new URL(window.location.href)
    if (next === 'fa') url.searchParams.set('lang', 'fa')
    else url.searchParams.delete('lang')
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  }, [language])

  const selectMetropolis = useCallback((next: MetropolisVariant) => {
    setMetropolis(next)
    const url = new URL(window.location.href)
    url.searchParams.set('metropolis', next)
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  }, [])

  const lock = useCallback((duration: number) => {
    window.clearTimeout(lockTimer.current)
    lockTimer.current = window.setTimeout(() => { lockTimer.current = undefined }, duration)
  }, [])

  const goTo = useCallback((id: string) => {
    const resolved = ALIASES[id] || id
    const index = SLIDES.findIndex((slide) => slide.id === resolved)
    if (index < 0) return
    setMenuOpen(false)
    setStep(0)
    if (CINEMATIC_REVIEW) {
      const root = rootRef.current
      const target = document.getElementById(`scene-${SLIDES[index].id}`)
      historyAction.current = 'push'
      programmaticTarget.current = index
      setActive(index)
      if (root && target) {
        root.scrollTo({
          top: target.offsetTop,
          behavior: reducedMotion || motionPaused || COMPOSED_CAPTURE ? 'auto' : 'smooth',
        })
      }
      return
    }
    setActive(index)
    lock(reducedMotion ? 80 : 1080)
  }, [reducedMotion, motionPaused, lock])

  const navigate = useCallback((direction: number) => {
    if (menuOpen || (!CINEMATIC_REVIEW && lockTimer.current !== undefined)) return
    const maxStep = SLIDES[active].steps - 1
    if (direction > 0 && step < maxStep) {
      setStep((current) => Math.min(maxStep, current + 1))
      lock(reducedMotion ? 80 : 640)
      return
    }
    if (direction < 0 && step > 0) {
      setStep((current) => Math.max(0, current - 1))
      lock(reducedMotion ? 80 : 640)
      return
    }
    const next = Math.max(0, Math.min(SLIDES.length - 1, active + direction))
    if (next === active) return
    if (CINEMATIC_REVIEW) {
      goTo(SLIDES[next].id)
      return
    }
    setActive(next)
    setStep(0)
    lock(reducedMotion ? 80 : 1080)
  }, [active, step, menuOpen, reducedMotion, lock, goTo])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    const root = rootRef.current
    const holdTrackOrigin = () => {
      if (!root || (root.scrollLeft === 0 && root.scrollTop === 0)) return
      root.scrollLeft = 0
      root.scrollTop = 0
    }
    document.body.style.overflow = 'hidden'
    if (!CINEMATIC_REVIEW) root?.addEventListener('scroll', holdTrackOrigin, { passive: true })
    return () => {
      document.body.style.overflow = previousOverflow
      root?.removeEventListener('scroll', holdTrackOrigin)
      window.clearTimeout(lockTimer.current)
    }
  }, [])

  useEffect(() => {
    const id = SLIDES[active].id
    const root = rootRef.current
    if (!CINEMATIC_REVIEW && root) {
      root.scrollLeft = 0
      root.scrollTop = 0
    }
    const action = historyAction.current
    if (action !== 'none' && window.location.hash !== `#${id}`) {
      const url = `${window.location.pathname}${window.location.search}#${id}`
      if (historyReady.current && action === 'push') history.pushState(null, '', url)
      else history.replaceState(null, '', url)
    }
    historyReady.current = true
    historyAction.current = 'push'
  }, [active])

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#lab') return
      const next = indexForHash(window.location.hash)
      historyAction.current = 'none'
      if (CINEMATIC_REVIEW) {
        const root = rootRef.current
        const target = document.getElementById(`scene-${SLIDES[next].id}`)
        programmaticTarget.current = next
        if (root && target) {
          root.scrollTo({
            top: target.offsetTop,
            behavior: reducedMotion || motionPaused || COMPOSED_CAPTURE ? 'auto' : 'smooth',
          })
        }
      }
      setActive(next)
      setStep(0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [reducedMotion, motionPaused])

  useEffect(() => {
    const root = rootRef.current
    if (!CINEMATIC_REVIEW || !root) return
    const sections = Array.from(root.querySelectorAll<HTMLElement>('.walk-slide'))
    let offsets = sections.map(section => section.offsetTop)
    let previousWidth = root.clientWidth
    let previousHeight = root.clientHeight
    const measure = () => { offsets = sections.map(section => section.offsetTop) }

    const updateActiveScene = () => {
      scrollFrame.current = 0
      const requested = programmaticTarget.current
      if (requested !== null) {
        if (Math.abs(root.scrollTop - (offsets[requested] ?? 0)) > 2) return
        programmaticTarget.current = null
      }
      const next = activeSceneIndex(offsets, root.scrollTop, root.clientHeight)
      if (next !== activeRef.current && !menuOpenRef.current) {
        historyAction.current = 'replace'
        setActive(next)
        setStep(0)
      }
    }
    const scheduleUpdate = () => {
      if (!scrollFrame.current) scrollFrame.current = requestAnimationFrame(updateActiveScene)
    }
    const cancelProgrammaticScroll = () => { programmaticTarget.current = null }
    const resizeObserver = new ResizeObserver(() => {
      measure()
      const resized = root.clientWidth !== previousWidth || root.clientHeight !== previousHeight
      previousWidth = root.clientWidth
      previousHeight = root.clientHeight
      if (resized) {
        const target = activeRef.current
        programmaticTarget.current = target
        if (offsets[target] !== undefined) root.scrollTo({ top: offsets[target], behavior: 'auto' })
      }
      scheduleUpdate()
    })
    sections.forEach(section => resizeObserver.observe(section))
    resizeObserver.observe(root)
    window.addEventListener('orientationchange', measure)
    void document.fonts.ready.then(measure)

    if (!initialScrollReady.current) {
      initialScrollReady.current = true
      const initial = indexForHash(window.location.hash)
      programmaticTarget.current = initial
      if (offsets[initial] !== undefined) root.scrollTo({ top: offsets[initial], behavior: 'auto' })
    }
    root.addEventListener('scroll', scheduleUpdate, { passive: true })
    root.addEventListener('wheel', cancelProgrammaticScroll, { passive: true })
    root.addEventListener('touchstart', cancelProgrammaticScroll, { passive: true })
    measure()
    updateActiveScene()
    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('orientationchange', measure)
      root.removeEventListener('scroll', scheduleUpdate)
      root.removeEventListener('wheel', cancelProgrammaticScroll)
      root.removeEventListener('touchstart', cancelProgrammaticScroll)
      cancelAnimationFrame(scrollFrame.current)
      scrollFrame.current = 0
    }
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root || CINEMATIC_REVIEW) return
    const onWheel = (event: WheelEvent) => {
      if (menuOpen || event.ctrlKey || event.metaKey) return
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
      if (Math.abs(delta) < 12) return
      const target = event.target instanceof Element ? event.target : null
      const nativeScroll = target?.closest<HTMLElement>('[data-native-scroll], .slide-layout')
      if (nativeScroll && nativeScroll.scrollHeight > nativeScroll.clientHeight + 2) {
        const canMove = delta > 0
          ? nativeScroll.scrollTop + nativeScroll.clientHeight < nativeScroll.scrollHeight - 2
          : nativeScroll.scrollTop > 2
        if (canMove) return
      }
      event.preventDefault()
      navigate(delta > 0 ? 1 : -1)
    }
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      touchStart.current = { x: touch.clientX, y: touch.clientY }
    }
    const onTouchEnd = (event: TouchEvent) => {
      if (menuOpen) return
      const touch = event.changedTouches[0]
      const dx = touch.clientX - touchStart.current.x
      const dy = touch.clientY - touchStart.current.y
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.2) navigate(dx < 0 ? 1 : -1)
    }
    root.addEventListener('wheel', onWheel, { passive: false })
    root.addEventListener('touchstart', onTouchStart, { passive: true })
    root.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      root.removeEventListener('wheel', onWheel)
      root.removeEventListener('touchstart', onTouchStart)
      root.removeEventListener('touchend', onTouchEnd)
    }
  }, [navigate, menuOpen])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false)
        return
      }
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (CINEMATIC_REVIEW && menuOpen) return
      if (event.key === 'Home') { event.preventDefault(); goTo(SLIDES[0].id); return }
      if (event.key === 'End') { event.preventDefault(); goTo('inquiry'); return }
      if (CINEMATIC_REVIEW && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)) {
        event.preventDefault()
        programmaticTarget.current = null
        const forward = event.key === 'ArrowDown' || event.key === 'PageDown'
        const distance = event.key.startsWith('Page') ? 0.82 : 0.28
        rootRef.current?.scrollBy({
          top: rootRef.current.clientHeight * distance * (forward ? 1 : -1),
          behavior: reducedMotion || COMPOSED_CAPTURE ? 'auto' : 'smooth',
        })
        return
      }
      if (event.key === 'ArrowRight' || (!CINEMATIC_REVIEW && event.key === 'PageDown')) { event.preventDefault(); navigate(1) }
      if (event.key === 'ArrowLeft' || (!CINEMATIC_REVIEW && event.key === 'PageUp')) { event.preventDefault(); navigate(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, goTo, menuOpen, reducedMotion])

  useEffect(() => {
    if (!menuOpen || !menuRef.current) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const menu = menuRef.current
    const focusable = () => Array.from(menu.querySelectorAll<HTMLElement>('button, a[href]')).filter((element) => !element.hasAttribute('disabled'))
    focusable()[0]?.focus()
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const items = focusable()
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    menu.addEventListener('keydown', trap)
    return () => { menu.removeEventListener('keydown', trap); previous?.focus() }
  }, [menuOpen])

  const renderSlide = (index: number) => {
    switch (SLIDES[index].id) {
      case 'architecture': return <OpeningSlide onNext={() => navigate(1)} />
      case 'founder-letter': return <FounderSlide onNavigate={goTo} />
      case 'investor-intelligence': return <ThesisSlide onNavigate={goTo} />
      case 'intelligence-layers': return <LayersSlide />
      case 'market-intelligence': return <MarketSlide />
      case 'decision-lab': return <DecisionLabSlide />
      case 'corridors': return <CorridorsSlide />
      case 'mansionr': return index === active ? <Suspense fallback={<div className="scene-loading">{translate(language, 'ASSEMBLING MANSIONR…', 'در حال آماده‌سازی MANSIONR…')}</div>}><MansionRScene /></Suspense> : null
      case 'lets-talk': return <LetsTalkSlide onNavigate={goTo} />
      case 'inquiry': return <ContactSlide />
      default: return null
    }
  }

  return (
    <LanguageContext.Provider value={language}>
      <main ref={rootRef} className={`walkthrough ${menuOpen ? 'menu-is-open' : ''}`} lang={language} dir="ltr" data-language={language} data-motion-paused={motionPaused} data-cinematic-demo={CINEMATIC_DEMO} data-cinematic-review={CINEMATIC_REVIEW} data-active-scene={SLIDES[active].id} data-metropolis={metropolis} aria-label={translate(language, 'MR Living Capital cinematic walkthrough', 'معرفی تعاملی MR Living Capital')}>
        {webgl ? <Suspense fallback={<div className="scene-loading" dir={language === 'fa' ? 'rtl' : 'ltr'}>{translate(language, 'FORMING THE INTELLIGENCE TOWER…', 'در حال آماده‌سازی برج هوشمندی…')}</div>}>{CINEMATIC_REVIEW ? <CinematicExperienceCanvas activeSlide={active} motionPaused={motionPaused} metropolis={metropolis} /> : <ExperienceCanvas activeSlide={active} motionPaused={motionPaused} />}</Suspense> : <div className={`tower-fallback ${active === CITY_INDEX ? 'active' : ''}`} aria-hidden="true"><i /><i /><i /></div>}
        <div className="scene-shade" aria-hidden="true" />
        <div className="scene-grain" aria-hidden="true" />
        {CINEMATIC_REVIEW && SLIDES[active].id === 'architecture' && (
          <aside className="metropolis-review" data-metropolis-switch dir="ltr" aria-label={translate(language, 'Dubai 2035 design options', 'گزینه‌های طراحی دبی ۲۰۳۵')}>
            <span>{translate(language, 'DUBAI 2035 · DESIGN STUDY', 'دبی ۲۰۳۵ · مطالعه طراحی')}</span>
            <div role="group" aria-label={translate(language, 'Choose a metropolis concept', 'انتخاب طرح شهر آینده')}>
              <button type="button" onClick={() => selectMetropolis('aurora')} aria-pressed={metropolis === 'aurora'} aria-label="A — Aurora Metropolis"><b>A</b><span>Aurora</span></button>
              <button type="button" onClick={() => selectMetropolis('oasis')} aria-pressed={metropolis === 'oasis'} aria-label="B — Neo Oasis"><b>B</b><span>Neo Oasis</span></button>
            </div>
          </aside>
        )}

        <header className="walk-header">
          <button type="button" className="walk-brand" onClick={() => goTo(SLIDES[0].id)} aria-label={translate(language, 'MR Living Capital — opening scene', 'MR Living Capital، بخش آغاز')}><img src="/images/mr-living-capital-logo.png" alt="MR Living Capital" /></button>
          <nav className="walk-desktop-nav" aria-label={translate(language, 'Primary navigation', 'فهرست اصلی')} dir={language === 'fa' ? 'rtl' : 'ltr'}>
            <button type="button" onClick={() => goTo('founder-letter')}>{translate(language, 'FOUNDER', 'بنیان‌گذار')}</button>
            <button type="button" onClick={() => goTo('intelligence-layers')}>{translate(language, 'INTELLIGENCE', 'هوشمندی')}</button>
            <button type="button" onClick={() => goTo('corridors')}>{translate(language, 'CORRIDORS', 'مسیرها')}</button>
            <button type="button" onClick={() => goTo('lets-talk')}>{translate(language, 'LET’S TALK', 'گفتگو')}</button>
          </nav>
          <div className="walk-header-actions">
            {CINEMATIC_REVIEW && <button type="button" className="language-toggle" data-language-toggle onClick={toggleLanguage} aria-label={translate(language, 'Switch to Farsi', 'Switch to English')} title={translate(language, 'فارسی', 'English')} dir="ltr">{language === 'fa' ? 'EN' : 'فارسی'}</button>}
            <button type="button" className="header-inquiry" onClick={() => { trackMandateClick('header'); goTo('decision-lab') }}>{translate(language, 'START YOUR PRIVATE MANDATE', 'شروع گفتگوی خصوصی')}<ArrowRight size={14} /></button>
            <button type="button" className="menu-toggle" onClick={() => setMenuOpen(true)} aria-label={translate(language, 'Open scene menu', 'باز کردن فهرست بخش‌ها')}><Menu size={20} /></button>
          </div>
        </header>

        <div className="walk-track" style={CINEMATIC_REVIEW ? undefined : { transform: `translate3d(-${active * 100}vw, 0, 0)` }}>
          {SLIDES.map((slide, index) => (
            <section
              id={`scene-${slide.id}`}
              data-slide={slide.id}
              key={slide.id}
              className={`walk-slide walk-slide-${index} ${active === index ? 'is-active' : ''}`}
              data-active={active === index}
              lang={language}
              dir={language === 'fa' ? 'rtl' : 'ltr'}
              aria-label={language === 'fa' ? `بخش ${index + 1} از ${SLIDES.length}: ${slide.labelFa}` : `${index + 1} of ${SLIDES.length}: ${slide.label}`}
              aria-hidden={active !== index}
              inert={active !== index}
            >
              {renderSlide(index)}
            </section>
          ))}
        </div>

        <div className="walk-progress" aria-label={translate(language, 'Walkthrough progress', 'پیشرفت مرور')} dir={language === 'fa' ? 'rtl' : 'ltr'}>
          <span>{String(active + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}</span>
          <div className="progress-scenes">{SLIDES.map((slide, index) => <button type="button" key={slide.id} className={active === index ? 'active' : ''} onClick={() => goTo(slide.id)} aria-label={language === 'fa' ? `رفتن به ${slide.labelFa}` : `Go to ${slide.label}`} aria-current={active === index ? 'step' : undefined}><i /></button>)}</div>
          <strong>{language === 'fa' ? SLIDES[active].shortFa : SLIDES[active].short}{SLIDES[active].steps > 1 ? ` · ${step + 1}/5` : ''}</strong>
        </div>

        <div className={`gesture-cue ${active === SLIDES.length - 1 ? 'is-complete' : ''}`} aria-hidden="true" dir={language === 'fa' ? 'rtl' : 'ltr'}>
          <span>{active === SLIDES.length - 1 ? translate(language, 'THE CONVERSATION STARTS HERE', 'گفتگو از اینجا آغاز می‌شود') : translate(language, 'SCROLL · SWIPE TO EXPLORE', 'برای دیدن بیشتر، پیمایش کنید')}</span>
          {active !== SLIDES.length - 1 && <div className="gesture-line"><i /><i /><i /></div>}
        </div>

        <div className="scene-mode" aria-hidden="true" dir={language === 'fa' ? 'rtl' : 'ltr'}><i />{webgl ? translate(language, 'LIVE FORM + DIGITAL VEIL', 'نمای زنده + پرده دیجیتال') : translate(language, 'LIGHTWEIGHT MODE', 'حالت سبک')}</div>
        <div className="sr-only" aria-live="polite">{language === 'fa' ? SLIDES[active].labelFa : SLIDES[active].label}</div>
        <PhaseOneDemo motionPaused={motionPaused} onToggleMotion={toggleMotion} />
        <SocialRail />

        {menuOpen && (
          <div className="scene-menu" ref={menuRef} role="dialog" aria-modal="true" aria-label={translate(language, 'Scene navigation', 'فهرست بخش‌ها')} dir={language === 'fa' ? 'rtl' : 'ltr'}>
            <div className="menu-topline"><span>{translate(language, 'MR LIVING CAPITAL · SCENE INDEX', 'MR LIVING CAPITAL · فهرست بخش‌ها')}</span><button type="button" onClick={() => setMenuOpen(false)} aria-label={translate(language, 'Close scene menu', 'بستن فهرست بخش‌ها')}><X size={22} /></button></div>
            <nav>{SLIDES.map((slide, index) => <button type="button" key={slide.id} className={active === index ? 'active' : ''} onClick={() => goTo(slide.id)}><span>{String(index + 1).padStart(2, '0')}</span>{language === 'fa' ? slide.labelFa : slide.label}<ArrowRight size={18} /></button>)}</nav>
            <button type="button" className="menu-mandate" onClick={() => { trackMandateClick('header'); goTo('decision-lab') }}>{translate(language, 'START YOUR PRIVATE MANDATE', 'شروع گفتگوی خصوصی')}<ArrowRight size={16} /></button>
            <div className="menu-footer">
              <button type="button" className="menu-motion-toggle" onClick={toggleMotion} aria-pressed={motionPaused}>{motionPaused ? translate(language, 'Resume motion', 'ادامه حرکت') : translate(language, 'Pause motion', 'توقف حرکت')}</button>
              <a href="/blog/">{translate(language, 'RESEARCH LIBRARY', 'تحلیل‌ها و یادداشت‌ها')}</a>
            </div>
          </div>
        )}
      </main>
    </LanguageContext.Provider>
  )
}
