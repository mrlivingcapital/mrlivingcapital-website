import { useEffect, useState } from 'react'

export default function FloatingSocials() {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    const check = () => setHidden(window.innerWidth < 640)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  if (hidden) return null

  const socials = [
    {
      href: 'https://wa.me/mrlivingcapital?app_absent=0',
      label: 'WhatsApp',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21l1.65-3.8a9 9 0 113.4 2.9L3 21" />
          <path d="M9 12a1 1 0 001 0h0" />
          <path d="M15 12a1 1 0 001 0h0" />
          <path d="M10 15c.5 1 2.5 1.5 3.5 0" />
        </svg>
      ),
    },
    {
      href: 'https://instagram.com/mrlivingcapital',
      label: 'Instagram',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
    {
      href: 'https://www.linkedin.com/in/mrlivingcapital/',
      label: 'LinkedIn',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      ),
    },
  ]

  return (
    <div
      style={{
        position: 'fixed',
        right: 0,
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 40,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
    >
      {socials.map((s) => (
        <a
          key={s.label}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={s.label}
          style={{
            width: 44,
            height: 44,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(246, 241, 231, 0.55)',
            background: 'rgba(19, 26, 24, 0.75)',
            backdropFilter: 'blur(8px)',
            borderLeft: '1px solid rgba(87, 169, 159, 0.25)',
            borderTop: '1px solid rgba(87, 169, 159, 0.25)',
            borderBottom: '1px solid rgba(87, 169, 159, 0.25)',
            borderRadius: '4px 0 0 4px',
            transition: 'all 0.3s ease',
            textDecoration: 'none',
            outline: 'none',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#57A99F'
            e.currentTarget.style.background = 'rgba(87, 169, 159, 0.15)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'rgba(246, 241, 231, 0.55)'
            e.currentTarget.style.background = 'rgba(19, 26, 24, 0.75)'
          }}
        >
          {s.icon}
        </a>
      ))}
    </div>
  )
}