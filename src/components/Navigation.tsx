import { useEffect, useState } from 'react'
import { scrollToElement } from '../lib/motion'

export default function Navigation({ onOpenLab }: { onOpenLab: () => void }) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.5)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollTo = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      scrollToElement(el)
      setMobileOpen(false)
    }
  }

  const navItems = [
    { label: 'FOUNDER', id: 'founder-letter' },
    { label: 'MARKET DATA', id: 'market-intelligence' },
    { label: 'CORRIDORS', id: 'corridors' },
    { label: 'DISTRESS DEALS', id: 'distress-deals' },
    { label: 'BLOG', id: 'blog' },
    { label: 'CONTACT', id: 'inquiry' },
  ]

  const socials = [
    { label: 'WhatsApp', href: 'https://wa.me/mrlivingcapital?app_absent=0' },
    { label: 'Instagram', href: 'https://instagram.com/mrlivingcapital' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/mrlivingcapital/' },
  ]

  if (!scrolled && !mobileOpen) return null

  return (
    <>
      <nav
        className="fixed top-0 left-0 w-full z-50 transition-all duration-400"
        style={{
          height: 70,
          backgroundColor: scrolled || mobileOpen ? 'rgba(19, 26, 24, 0.95)' : 'transparent',
          backdropFilter: scrolled || mobileOpen ? 'blur(12px)' : 'none',
          WebkitBackdropFilter: scrolled || mobileOpen ? 'blur(12px)' : 'none',
          transition: 'all 0.4s ease',
        }}
      >
        <div className="mx-auto flex items-center justify-between h-full" style={{ maxWidth: 1200, padding: '0 24px' }}>
          <div className="hidden md:flex items-center" style={{ gap: 16 }}>
            <button type="button" onClick={() => scrollTo('architecture')} className="font-nav" style={{ color: '#F6F1E7', background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, letterSpacing: '0.08em', padding: '12px 0' }}>3D CITY</button>
            <button type="button" onClick={onOpenLab} className="font-caption" style={{ color: '#B08D4A', background: 'none', border: 'none', cursor: 'pointer', fontSize: 10, letterSpacing: '0.12em', padding: '12px 0' }}>MOTION LAB</button>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center" style={{ gap: 32 }}>
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className="font-nav transition-colors duration-300"
                style={{ color: scrolled || mobileOpen ? 'rgba(246, 241, 231, 0.85)' : '#F7F2E8', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, letterSpacing: '0.06em', opacity: 0.85 }}
                onMouseEnter={(e) => { e.currentTarget.style.color = scrolled || mobileOpen ? '#0F6B62' : '#57A99F'; e.currentTarget.style.opacity = '1' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = scrolled || mobileOpen ? '#5A6662' : '#F7F2E8'; e.currentTarget.style.opacity = '0.85' }}
              >
                {item.label}
              </button>
            ))}

            <button
              onClick={() => scrollTo('inquiry')}
              className="font-nav transition-all duration-300"
              style={{
                padding: '10px 22px',
                borderRadius: 3,
                background: '#0F6B62',
                border: 'none',
                color: '#F6F1E7',
                fontSize: 11,
                cursor: 'pointer',
                letterSpacing: '0.08em',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#2E8A80' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = '#0F6B62' }}
            >
              BOOK A CALL
            </button>
          </div>

          {/* Mobile: Hamburger + Book A Call */}
          <div className="flex md:hidden items-center" style={{ gap: 12 }}>
            <button
              onClick={() => scrollTo('inquiry')}
              style={{
                padding: '8px 14px',
                borderRadius: 3,
                background: '#0F6B62',
                border: 'none',
                color: '#F6F1E7',
                fontSize: 10,
                fontWeight: 600,
                cursor: 'pointer',
                letterSpacing: '0.06em',
              }}
            >
              BOOK A CALL
            </button>

            {/* Hamburger Icon */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
              aria-label="Toggle menu"
            >
              <span style={{
                display: 'block',
                width: 22,
                height: 2,
                background: '#F7F2E8',
                transition: 'all 0.3s ease',
                transform: mobileOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none',
              }} />
              <span style={{
                display: 'block',
                width: 22,
                height: 2,
                background: '#F7F2E8',
                transition: 'all 0.3s ease',
                opacity: mobileOpen ? 0 : 1,
              }} />
              <span style={{
                display: 'block',
                width: 22,
                height: 2,
                background: '#F7F2E8',
                transition: 'all 0.3s ease',
                transform: mobileOpen ? 'rotate(-45deg) translate(5px, -5px)' : 'none',
              }} />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40"
          style={{ top: 70 }}
          onClick={() => setMobileOpen(false)}
        >
          {/* Backdrop */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            animation: 'fadeIn 0.3s ease',
          }} />

          {/* Drawer */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: '80%',
              maxWidth: 320,
              height: 'calc(100vh - 70px)',
              background: 'rgba(19, 26, 24, 0.98)',
              backdropFilter: 'blur(20px)',
              borderLeft: '1px solid rgba(15, 107, 98, 0.12)',
              padding: '32px 24px',
              display: 'flex',
              flexDirection: 'column',
              animation: 'slideIn 0.3s ease',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ flex: 1 }}>
              <div style={{
                color: '#57A99F',
                fontSize: 10,
                letterSpacing: '0.15em',
                fontFamily: 'Space Grotesk, sans-serif',
                marginBottom: 24,
                fontWeight: 600,
              }}>
                NAVIGATION
              </div>

              <button type="button" onClick={() => { setMobileOpen(false); scrollTo('architecture') }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '14px 0', background: 'none', border: 'none', borderBottom: '1px solid rgba(125, 138, 134, 0.15)', color: '#57A99F', fontSize: 14, fontWeight: 600, letterSpacing: '0.08em', cursor: 'pointer', fontFamily: 'Space Grotesk, sans-serif' }}>3D CITY</button>
              <button type="button" onClick={() => { setMobileOpen(false); onOpenLab() }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '14px 0', background: 'none', border: 'none', borderBottom: '1px solid rgba(125, 138, 134, 0.15)', color: '#B08D4A', fontSize: 14, fontWeight: 600, letterSpacing: '0.08em', cursor: 'pointer', fontFamily: 'Space Grotesk, sans-serif' }}>MOTION LAB</button>
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    padding: '14px 0',
                    background: 'none',
                    border: 'none',
                    borderBottom: '1px solid rgba(125, 138, 134, 0.15)',
                    color: 'rgba(246, 241, 231, 0.78)',
                    fontSize: 14,
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                    fontFamily: 'Space Grotesk, sans-serif',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = '#0F6B62' }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = '#5A6662' }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Social Links */}
            <div style={{ marginTop: 'auto' }}>
              <div style={{
                color: 'rgba(246, 241, 231, 0.55)',
                fontSize: 10,
                letterSpacing: '0.15em',
                fontFamily: 'Space Grotesk, sans-serif',
                marginBottom: 16,
                fontWeight: 600,
              }}>
                CONNECT
              </div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: 'rgba(246, 241, 231, 0.55)',
                      fontSize: 12,
                      textDecoration: 'none',
                      fontFamily: 'Space Grotesk, sans-serif',
                      transition: 'color 0.3s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = '#0F6B62' }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = '#7D8A86' }}
                  >
                    {s.label.toUpperCase()}
                  </a>
                ))}
              </div>
              <div style={{
                color: 'rgba(125, 138, 134, 0.4)',
                fontSize: 10,
                marginTop: 20,
                fontFamily: 'Space Grotesk, sans-serif',
              }}>
                Dubai, UAE
              </div>
            </div>
          </div>

          <style>{`
            @keyframes fadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            @keyframes slideIn {
              from { transform: translateX(100%); }
              to { transform: translateX(0); }
            }
          `}</style>
        </div>
      )}
    </>
  )
}
