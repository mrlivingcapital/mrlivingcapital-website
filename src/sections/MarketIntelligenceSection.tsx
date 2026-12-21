import ScrollReveal from '../components/ScrollReveal'
import StatCounter from '../components/StatCounter'

const stats = [
  {
    value: 31.6,
    decimals: 1,
    prefix: 'AED ',
    suffix: 'B',
    label: 'Property Sales Value · November 2026',
    source: 'DubaiHaus analysis of DLD records · all property types',
  },
  {
    value: 10423,
    decimals: 0,
    suffix: '',
    label: 'Registered Sales · November 2026',
    source: '1–30 November · mortgages and gifts excluded',
  },
  {
    value: 3.03,
    decimals: 2,
    prefix: 'AED ',
    suffix: 'M',
    label: 'Average Sale Value · All Property Types',
    source: 'Arabian Business · +3.7% vs October 2026',
  },
  {
    value: 38.9,
    decimals: 1,
    suffix: '%',
    label: 'Off-Plan Share of Sales Value',
    source: 'DubaiHaus · DLD Sales group · November 2026',
  },
  {
    value: 61.1,
    decimals: 1,
    suffix: '%',
    label: 'Ready Share of Sales Value',
    source: 'DubaiHaus · DLD Sales group · November 2026',
  },
]

const offPlanEvolution = [
  { year: '2021', share: 42 },
  { year: '2024', share: 55 },
  { year: '2025', share: 65 },
  { year: 'Nov 2026', share: 38.9 },
]


const propertyTypeSplit = [
  { pct: 80, label: 'Apartments', desc: 'Studios, 1-4 BR, penthouses', note: 'Primary market driver' },
  { pct: 15, label: 'Townhouses', desc: '2-4 BR, gated communities', note: 'Family-focused growth' },
  { pct: 5, label: 'Villas', desc: 'Luxury standalone estates', note: 'Premium ultra-HNW segment' },
]

export default function MarketIntelligenceSection() {
  return (
    <section
      id="market-intelligence"
      style={{
        position: 'relative',
        zIndex: 2,
        background: '#131A18',
        padding: '120px 24px',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <ScrollReveal>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <span className="font-caption" style={{ color: '#57A99F', display: 'block', marginBottom: 16, fontSize: 12 }}>
              MARKET INTELLIGENCE
            </span>
            <h2 className="font-heading" style={{ fontSize: 'clamp(28px, 4vw, 56px)', color: 'rgba(246, 241, 231, 0.78)', marginBottom: 16 }}>
              THE NUMBERS BEHIND <span style={{ color: '#57A99F' }}>THE UAE 2026</span>
            </h2>
            <p className="font-body" style={{ color: 'rgba(246, 241, 231, 0.85)', fontSize: 16, maxWidth: 700, margin: '0 auto' }}>
              November 2026 DLD Sales-group records totaled AED 31.60B across 10,423 sales. The Ready category represented 61.1% of sales value and Off-Plan 38.9%; both span all property types, including land and commercial assets, not homes alone. Average sale value is mix-sensitive and is not a home-price index. Abu Dhabi and Ras Al Khaimah remain separate allocation corridors with different risk and return drivers.
            </p>
          </div>
        </ScrollReveal>

        {/* Stats Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 20,
            marginBottom: 80,
            alignItems: 'stretch',
          }}
          className="stats-grid"
        >
          {stats.map((stat, i) => (
            <ScrollReveal key={i} delay={i * 0.1}>
              <div
                className="glass-card"
                style={{ padding: '28px 16px', textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: 140 }}
              >
                <div style={{ color: '#57A99F', fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif', marginBottom: 6, lineHeight: 1 }}>
                  {stat.prefix && <span style={{ fontSize: '0.6em' }}>{stat.prefix}</span>}
                  <StatCounter end={stat.value} decimals={stat.decimals} duration={2.5} />
                  {stat.suffix && <span style={{ fontSize: '0.6em' }}>{stat.suffix}</span>}
                </div>
                <div className="font-caption" style={{ color: 'rgba(246, 241, 231, 0.78)', fontSize: 11, marginBottom: 4 }}>{stat.label}</div>
                <div style={{ color: 'rgba(246, 241, 231, 0.55)', fontSize: 10 }}>{stat.source}</div>
              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Off-Plan Market Share Evolution */}
        <ScrollReveal>
          <div style={{ marginBottom: 80 }}>
            <h3 className="font-heading" style={{ fontSize: 20, color: 'rgba(246, 241, 231, 0.78)', textAlign: 'center', marginBottom: 32 }}>
              OFF-PLAN MARKET SHARE <span style={{ color: '#57A99F' }}>EVOLUTION</span>
            </h3>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 24, height: 200 }}>
              {offPlanEvolution.map((item, i) => {
                const colors = ['rgba(87, 169, 159, 0.5)', 'rgba(246, 241, 231, 0.6)', 'rgba(87, 169, 159, 0.45)', 'rgba(87, 169, 159, 0.85)']
                return (
                  <div key={i} style={{ textAlign: 'center', flex: 1, maxWidth: 160 }}>
                    <div style={{ color: '#57A99F', fontSize: 24, fontWeight: 700, fontFamily: 'Space Grotesk', marginBottom: 8 }}>
                      <StatCounter end={item.share} decimals={item.share % 1 === 0 ? 0 : 1} suffix="%" duration={1.5} />
                    </div>
                    <div
                      style={{
                        height: `${item.share * 2}px`,
                        background: colors[i],
                        borderRadius: '4px 4px 0 0',
                        transition: 'height 1.5s ease',
                        maxHeight: 146,
                      }}
                    />
                    <div className="font-caption" style={{ color: 'rgba(246, 241, 231, 0.55)', fontSize: 11, marginTop: 8 }}>{item.year}</div>
                  </div>
                )
              })}
            </div>
            <p className="font-body" style={{ color: 'rgba(246, 241, 231, 0.6)', fontSize: 12, textAlign: 'center', marginTop: 16, fontStyle: 'italic' }}>
              Latest period: DubaiHaus analysis of DLD Real Estate Data · 1–30 November 2026 (off-plan: AED 12.295B of AED 31.603B; all property types)
            </p>
          </div>
        </ScrollReveal>

        {/* Off-Plan H1 2026: Residential vs Commercial (stacked) */}
        <ScrollReveal>
          <div style={{ marginBottom: 80 }}>
            <h3 className="font-heading" style={{ fontSize: 20, color: 'rgba(246, 241, 231, 0.78)', textAlign: 'center', marginBottom: 12 }}>
              OFF-PLAN H1 2026 · <span style={{ color: '#57A99F' }}>RESIDENTIAL VS COMMERCIAL</span>
            </h3>
            <p className="font-body" style={{ color: 'rgba(246, 241, 231, 0.55)', fontSize: 13, textAlign: 'center', marginBottom: 32 }}>
              Historical H1 2026 analysis: AED 286.43B across 79,229 sales · Off-plan sales value: AED 139.8B
            </p>
            <div style={{ maxWidth: 900, margin: '0 auto' }}>
              <div style={{ display: 'flex', height: 64, borderRadius: 8, overflow: 'hidden' }}>
                <div style={{ width: '90.6%', background: '#57A99F', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F6F1E7', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: 'clamp(11px, 1.6vw, 15px)', textAlign: 'center', padding: '0 8px' }}>
                  RESIDENTIAL OFF-PLAN · AED 126.7B · 90.6%
                </div>
                <div style={{ width: '9.4%', background: '#B08D4A' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                <div style={{ borderLeft: '3px solid #B08D4A', paddingLeft: 12, maxWidth: 520 }}>
                  <div style={{ color: '#E9E2D3', fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, fontSize: 14, marginBottom: 4 }}>
                    COMMERCIAL OFF-PLAN (office-led): AED 13.1B · 1,668 deals
                  </div>
                  <div style={{ color: 'rgba(246, 241, 231, 0.55)', fontSize: 12, lineHeight: 1.5 }}>
                    Record: more than 2019-2025 combined. Off-plan offices overtook ready offices for the first time since 2010.
                  </div>
                </div>
              </div>
            </div>
            <p className="font-body" style={{ color: 'rgba(246, 241, 231, 0.6)', fontSize: 12, textAlign: 'center', marginTop: 16, fontStyle: 'italic' }}>
              Source: Dubai Land Department · Gulf Business · Cavendish Maxwell · H1 2026
            </p>
          </div>
        </ScrollReveal>

        {/* Property Type Split */}
        <ScrollReveal>
          <div>
            <h3 className="font-heading" style={{ fontSize: 20, color: 'rgba(246, 241, 231, 0.78)', textAlign: 'center', marginBottom: 32 }}>
              OFF-PLAN MARKET BY <span style={{ color: '#57A99F' }}>PROPERTY TYPE</span>
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 20,
                maxWidth: 800,
                margin: '0 auto',
              }}
            >
              {propertyTypeSplit.map((pt, i) => (
                <div
                  key={i}
                  className="glass-card"
                  style={{ padding: '28px 20px', textAlign: 'center' }}
                >
                  <div style={{ fontSize: 36, fontWeight: 700, color: i === 0 ? '#57A99F' : '#57A99F', fontFamily: 'Space Grotesk', marginBottom: 8 }}>
                    <StatCounter end={pt.pct} suffix="%" duration={1.5} />
                  </div>
                  <div style={{ color: 'rgba(246, 241, 231, 0.78)', fontSize: 14, fontWeight: 500, marginBottom: 4 }}>{pt.label}</div>
                  <div style={{ color: 'rgba(246, 241, 231, 0.8)', fontSize: 12, marginBottom: 4 }}>{pt.desc}</div>
                  <div style={{ color: 'rgba(246, 241, 231, 0.55)', fontSize: 11 }}>{pt.note}</div>
                </div>
              ))}
            </div>
            <p className="font-body" style={{ color: 'rgba(246, 241, 231, 0.6)', fontSize: 12, textAlign: 'center', marginTop: 16, fontStyle: 'italic' }}>
              Source: DXB Interact, Dubai Land Department · Off-Plan Transaction Analysis 2026
            </p>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}
