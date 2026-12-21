import ScrollReveal from '../components/ScrollReveal'
import StatCounter from '../components/StatCounter'

const founderStats = [
  { value: 3, suffix: '', label: 'UAE ALLOCATION CORRIDORS' },
  { value: 2, suffix: '', label: 'LANGUAGES · ENGLISH / FARSI' },
  { value: 5, suffix: '', label: 'INTELLIGENCE LAYERS' },
  { value: 1, suffix: '', label: 'INDEPENDENT ADVISORY' },
]

export default function FounderStatsSection() {
  return (
    <section
      id="founder-stats"
      style={{
        position: 'relative',
        zIndex: 2,
        background: '#131A18',
        padding: '80px 24px',
      }}
    >
      <div
        style={{
          maxWidth: 1000,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 32,
          textAlign: 'center',
        }}
      >
        {founderStats.map((stat, i) => (
          <ScrollReveal key={i} delay={i * 0.12}>
            <div>
              <div
                style={{
                  fontSize: 'clamp(36px, 5vw, 56px)',
                  fontWeight: 700,
                  color: '#57A99F',
                  fontFamily: 'Space Grotesk, sans-serif',
                  lineHeight: 1,
                  marginBottom: 8,
                }}
              >
                <StatCounter end={stat.value} duration={2.5} />
                <span style={{ fontSize: '0.6em' }}>{stat.suffix}</span>
              </div>
              <div className="font-caption" style={{ color: 'rgba(246, 241, 231, 0.55)', fontSize: 11 }}>
                {stat.label}
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>
      <p className="font-caption" style={{ textAlign: 'center', color: 'rgba(246, 241, 231, 0.75)', fontSize: 11, marginTop: 40, letterSpacing: '0.12em' }}>
        INDEPENDENT ADVISORY · DLD-VERIFIED RESEARCH
      </p>
    </section>
  )
}
