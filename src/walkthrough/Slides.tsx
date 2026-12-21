import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Mail, MessageCircle, Plus, X } from 'lucide-react'
import Globe3D from '../components/Globe3D'
import { DecisionLab } from '../architecture/components/DecisionLab'
import { clearJourneyPart, CORRIDOR_NAMES, labSummary, onJourneyChange, readJourney, saveCorridor, type JourneyContext } from '../lib/journey'
import { submitInquiry, type InquiryForm } from '../lib/inquiry'
import { trackBookingClick, trackDecisionLabComplete, trackInquiryStart, trackInquirySuccess } from '../lib/conversions'
import { prefetchHtmlOnIntent } from '../lib/intent'
import { useI18n } from '../lib/language'
import '../architecture/architecture.css'

export type Navigate = (id: string) => void

function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="slide-eyebrow reveal-item">{children}</div>
}

function TextLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" className="text-link reveal-item" onClick={onClick}>{children}<ArrowRight size={16} /></button>
}

export function OpeningSlide({ onNext }: { onNext: () => void }) {
  const { t } = useI18n()
  return (
    <div className="slide-layout opening-layout">
      <div className="opening-copy">
        <Eyebrow>{t('INDEPENDENT REAL ESTATE INVESTMENT INTELLIGENCE', 'هوشمندی مستقل برای سرمایه‌گذاری ملکی')}</Eyebrow>
        <h1 className="opening-title reveal-item">{t('Property is the asset.', 'ملک، دارایی است.')}<br /><em>{t('Intelligence is the edge.', 'هوشمندی، مزیت است.')}</em></h1>
        <p className="slide-lead reveal-item">{t('We find what others miss. Market insight, first-party research and experience applied to exceptional real estate opportunities.', 'ما فرصت‌هایی را می‌یابیم که دیگران از چشمشان پنهان می‌ماند. شناخت بازار، پژوهش دست‌اول و تجربه به شما کمک می‌کند فرصت‌های ویژه ملکی را روشن‌تر ببینید.')}</p>
        <TextLink onClick={onNext}>{t('Enter the intelligence', 'با روش ما آشنا شوید')}</TextLink>
      </div>
      <div className="tower-annotation reveal-item">
        <span>{t('MRLC SIGNATURE STUDY · 001', 'مطالعه اختصاصی MRLC · 001')}</span>
        <strong>{t('THE INTELLIGENCE TOWER', 'برج هوشمندی')}</strong>
        <small>{t('Original architectural concept · digital veil study', 'طراحی اصیل معماری · مطالعه دیجیتال نور و فرم')}</small>
      </div>
      <div className="opening-index reveal-item"><span>{t('FORM / LIGHT / EVIDENCE', 'فرم / نور / شواهد')}</span><i /></div>
    </div>
  )
}

export function FounderSlide({ onNavigate }: { onNavigate: Navigate }) {
  const { t } = useI18n()
  return (
    <div className="slide-layout founder-layout">
      <div className="founder-portrait">
        <div className="portrait-mask">
          <picture>
            <source media="(max-width: 767px)" srcSet="/images/masoud-founder-portrait-2026.webp" type="image/webp" />
            <source srcSet="/images/masoud-founder-chess-2026.webp" type="image/webp" />
            <img
              src="/images/masoud-founder-chess-2026.jpg"
              alt={t('Masoud, Founder of MR Living Capital', 'مسعود، بنیان‌گذار MR Living Capital')}
              width="2048"
              height="2048"
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        </div>
        <span>{t('MASOUD · FOUNDER', 'مسعود · بنیان‌گذار')}</span>
      </div>
      <div className="founder-copy">
        <Eyebrow>{t('THE FOUNDER · LIVING PROOF. LASTING LEGACY.', 'بنیان‌گذار · سرمایه‌ای زنده، میراثی ماندگار')}</Eyebrow>
        <h2 className="slide-title reveal-item">{t('The name is', 'نام ما،')}<br /><em>{t('the thesis.', 'منطق سرمایه‌گذاری ماست.')}</em></h2>
        <p className="slide-lead reveal-item">{t('Living capital is capital that outlives the transaction. The asset is the start of the relationship, not the end of a sale.', 'سرمایه زنده از معامله ماندگارتر است. هر دارایی آغاز یک رابطه است؛ نه پایان یک فروش.')}</p>
        <p className="slide-body-copy reveal-item">{t('Independent real estate investment intelligence across Dubai, Abu Dhabi and Ras Al Khaimah. The discipline to protect capital first and grow it second.', 'هوشمندی مستقل سرمایه‌گذاری ملکی در دبی، ابوظبی و رأس‌الخیمه؛ با انضباطی که اول از سرمایه محافظت می‌کند، بعد آن را رشد می‌دهد.')}</p>
        <div className="founder-stats reveal-item">
          <div><strong>03</strong><span>{t('UAE CORRIDORS', 'مسیر در امارات')}</span></div>
          <div><strong>02</strong><span>{t('LANGUAGES · ENGLISH / FARSI', 'زبان · انگلیسی و فارسی')}</span></div>
          <div><strong>01</strong><span>{t('INDEPENDENT ADVISORY', 'مشاوره مستقل')}</span></div>
        </div>
        <TextLink onClick={() => onNavigate('inquiry')}>{t('Start a private conversation', 'گفتگوی خصوصی با مسعود')}</TextLink>
      </div>
    </div>
  )
}

const PILLARS = [
  { n: '01', title: 'First-party data over narrative', titleFa: 'اول داده دست‌اول، بعد روایت', line: 'Measure the market. Publish the scoreboard. Let evidence challenge the pitch.', lineFa: 'بازار را می‌سنجیم، نتایج را شفاف منتشر می‌کنیم و می‌گذاریم شواهد ادعاهای تبلیغاتی را به چالش بکشد.', target: 'lets-talk' },
  { n: '02', title: 'Timing is priced, not felt', titleFa: 'زمان‌بندی را بسنجید؛ حدس نزنید', line: 'Define the trigger, the deadline and the proof before emotion enters the decision.', lineFa: 'پیش از آنکه احساس جای منطق را بگیرد، علت اقدام، زمان‌بندی و مدرک لازم را مشخص کنید.', target: 'decision-lab' },
  { n: '03', title: 'Delivery over announcement', titleFa: 'اجرای واقعی، مهم‌تر از وعده', line: 'Separate what exists, what is funded and what is still only a rendering.', lineFa: 'بین آنچه آماده است، آنچه تأمین مالی شده و آنچه هنوز فقط یک تصویرسازی است، تفاوت بگذارید.', target: 'corridors' },
  { n: '04', title: 'The plan is the product', titleFa: 'طرح سرمایه‌گذاری، خودِ محصول است', line: 'Entry structure, cash flow and downside matter as much as the address.', lineFa: 'شرایط ورود، جریان نقدی و احتمال زیان، به اندازه موقعیت ملک اهمیت دارد.', target: 'decision-lab' },
]

export function ThesisSlide({ onNavigate }: { onNavigate: Navigate }) {
  const { t, language } = useI18n()
  return (
    <div className="slide-layout thesis-layout">
      <div className="thesis-heading">
        <Eyebrow>{t('INVESTOR INTELLIGENCE · HOW WE INVEST', 'هوشمندی سرمایه‌گذار · روش سرمایه‌گذاری ما')}</Eyebrow>
        <h2 className="slide-title reveal-item">{t('Conviction is a sequence.', 'اطمینان، قدم‌به‌قدم ساخته می‌شود.')}<br /><em>{t('Not a feeling.', 'نه با احساس.')}</em></h2>
      </div>
      <div className="pillar-list">
        {PILLARS.map((pillar) => (
          <button type="button" className="pillar-row reveal-item" key={pillar.n} onClick={() => onNavigate(pillar.target)}>
            <span>{pillar.n}</span><strong>{language === 'fa' ? pillar.titleFa : pillar.title}</strong><p>{language === 'fa' ? pillar.lineFa : pillar.line}</p><ArrowUpRight size={20} />
          </button>
        ))}
      </div>
    </div>
  )
}

const LAYERS = [
  { n: '01', title: 'Market & Transactions', titleFa: 'بازار و معاملات', desc: 'Historical evidence, pricing and actual activity establish the baseline before a narrative is accepted.', descFa: 'پیش از پذیرفتن هر روایت، با داده‌های تاریخی، قیمت‌ها و معاملات واقعی، تصویر روشنی از بازار می‌سازیم.', tags: ['PRICING', 'LIQUIDITY', 'ACTIVITY'], tagsFa: ['قیمت‌گذاری', 'نقدشوندگی', 'فعالیت'], visual: 'market' },
  { n: '02', title: 'Infrastructure', titleFa: 'زیرساخت', desc: 'Transport, utilities and delivery timelines are reviewed as physical commitments, not brochure promises.', descFa: 'حمل‌ونقل، خدمات شهری و زمان تحویل را بر اساس آنچه واقعاً اجرا می‌شود بررسی می‌کنیم؛ نه وعده‌های روی بروشور.', tags: ['CONNECTIVITY', 'DELIVERY', 'ACCESS'], tagsFa: ['اتصال', 'تحویل', 'دسترسی'], visual: 'infrastructure' },
  { n: '03', title: 'Districts & Communities', titleFa: 'مناطق و جوامع', desc: 'Demand, liveability and neighbourhood context reveal who uses the asset and why they stay.', descFa: 'تقاضا، کیفیت زندگی و فضای محله نشان می‌دهد چه کسانی از ملک استفاده می‌کنند و چرا در آن می‌مانند.', tags: ['DEMAND', 'COMMUNITY', 'CONTEXT'], tagsFa: ['تقاضا', 'جامعه', 'بافت'], visual: 'districts' },
  { n: '04', title: 'Capital & Risk', titleFa: 'سرمایه و ریسک', desc: 'Financing, liquidity and scenario pressure test whether the decision survives outside the base case.', descFa: 'با سناریوهای مختلف تأمین مالی و نقدشوندگی بررسی می‌کنیم تصمیم شما در شرایط سخت‌تر هم پایدار می‌ماند یا نه.', tags: ['DOWNSIDE', 'SCENARIOS', 'CAPITAL'], tagsFa: ['احتمال زیان', 'سناریوها', 'سرمایه'], visual: 'risk' },
  { n: '05', title: 'Property Intelligence', titleFa: 'هوشمندی ملک', desc: 'The individual asset brings the thesis back to unit quality, value, income and exit optionality.', descFa: 'در نهایت، هر ملک را جداگانه از نظر کیفیت واحد، ارزش، درآمد و گزینه‌های خروج می‌سنجیم.', tags: ['ASSET', 'VALUE', 'YIELD'], tagsFa: ['دارایی', 'ارزش', 'بازده'], visual: 'property' },
]

function IntelligenceChart({ type }: { type: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.35, vectorEffect: 'non-scaling-stroke' as const }
  return (
    <svg className={`intelligence-chart intelligence-chart-${type}`} viewBox="0 0 100 56" aria-hidden="true">
      <path d="M4 46H96M4 28H96M4 10H96" {...common} opacity=".12" />
      {type === 'market' && <>
        {[12, 20, 16, 29, 24, 36].map((height, index) => <rect key={index} x={8 + index * 14} y={46 - height} width="7" height={height} fill="currentColor" opacity={index === 5 ? '.34' : '.13'} />)}
        <path className="data-flow" d="M7 39L20 34L33 36L47 24L61 27L75 16L91 11" {...common} strokeWidth="1.8" />
        <g className="node-pulse"><circle cx="91" cy="11" r="4" {...common} /><circle cx="91" cy="11" r="1.4" fill="currentColor" /></g>
      </>}
      {type === 'infrastructure' && <>
        <path d="M50 28L14 12M50 28L14 45M50 28L86 12M50 28L86 45M50 28V5" {...common} opacity=".36" />
        <path className="data-flow" d="M14 12L50 28L86 12M14 45L50 28L86 45" {...common} />
        <circle cx="50" cy="28" r="13" {...common} opacity=".38" />
        <g className="node-pulse"><path d="M44 35V22L50 18L56 22V35L50 39Z M44 22L50 26L56 22M50 26V39" {...common} /></g>
        {[[14,12],[14,45],[86,12],[86,45],[50,5]].map(([x,y]) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r="4" {...common} /><circle cx={x} cy={y} r="1.3" fill="currentColor" /></g>)}
      </>}
      {type === 'districts' && <>
        {[0.08,0.14,0.24,0.13,0.12,0.3,0.42,0.2,0.08,0.22,0.34,0.16].map((opacity, index) => <rect key={index} x={7 + (index % 4) * 11} y={8 + Math.floor(index / 4) * 12} width="9" height="10" fill="currentColor" opacity={opacity} />)}
        <circle cx="25" cy="26" r="22" {...common} strokeDasharray="2 4" opacity=".55" />
        <g className="node-pulse"><circle cx="25" cy="26" r="5" {...common} /><circle cx="25" cy="26" r="1.5" fill="currentColor" /></g>
        {[29,21,34,26].map((width, index) => <g key={index}><rect x="60" y={10 + index * 10} width="32" height="4" fill="currentColor" opacity=".08" /><rect x="60" y={10 + index * 10} width={width} height="4" fill="currentColor" opacity={index === 2 ? '.65' : '.34'} /></g>)}
      </>}
      {type === 'risk' && <>
        <path d="M8 46H94M8 20H94" {...common} strokeDasharray="3 4" opacity=".35" />
        {[{x:17,y:34,h:12},{x:42,y:20,h:26},{x:67,y:8,h:38}].map((bar, index) => <g key={bar.x}><rect x={bar.x} y={bar.y} width="14" height={bar.h} fill="currentColor" opacity={0.16 + index * 0.14} /><path d={`M${bar.x - 3} ${bar.y}H${bar.x + 17}M${bar.x + 7} ${bar.y - 4}V47`} {...common} opacity=".7" /></g>)}
        <path className="data-flow" d="M24 34L49 20L74 8" {...common} strokeWidth="1.8" />
        <g className="node-pulse"><circle cx="74" cy="8" r="3.5" {...common} /></g>
      </>}
      {type === 'property' && <>
        <path d="M12 45V16L36 7L60 16V45L36 53Z M12 16L36 25L60 16M36 25V53" {...common} opacity=".65" />
        {[0,1,2].map((index) => <path key={index} d={`M12 ${24 + index * 8}L36 ${33 + index * 7}L60 ${24 + index * 8}`} {...common} opacity={index === 1 ? '.9' : '.25'} />)}
        <path className="node-pulse" d="M37 33L49 29V37L37 41Z" fill="currentColor" opacity=".35" />
        <path d="M67 43V12M67 43H95" {...common} opacity=".35" />
        <path className="data-flow" d="M69 37L76 32L82 34L89 20L94 16" {...common} />
        <circle className="node-pulse" cx="94" cy="16" r="3" {...common} />
      </>}
    </svg>
  )
}

export function LayersSlide() {
  const { t, language } = useI18n()
  return (
    <div className="slide-layout layers-layout command-layout">
      <div className="command-heading">
        <div>
          <Eyebrow>{t('FIVE INTELLIGENCE LAYERS · ONE COMMAND CENTER', 'پنج لایه هوشمندی · یک مرکز تصمیم')}</Eyebrow>
          <h2 className="slide-title reveal-item">{t('Five signals.', 'پنج لایه تحلیل.')}<br /><em>{t('One decision.', 'یک تصمیم.')}</em></h2>
        </div>
        <span>{t('ILLUSTRATIVE LIVE-STYLE SIGNALS · NOT MARKET DATA', 'نمایش پویای نمونه · داده واقعی بازار نیست')}</span>
      </div>

      <div className="command-center reveal-item">
        <svg className="command-connections" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
          <path className="command-orbit" d="M500 75L835 200L710 500L290 500L165 200Z" />
          <path className="command-feed data-flow" d="M500 75L500 310M835 200L500 310M710 500L500 310M290 500L500 310M165 200L500 310" />
          <circle className="command-core-ring node-pulse" cx="500" cy="310" r="96" />
          {[[500,194],[668,255],[605,405],[395,405],[332,255]].map(([x,y]) => <circle key={`${x}-${y}`} className="command-feed-node node-pulse" cx={x} cy={y} r="4" />)}
        </svg>

        <div className="command-core" aria-label={t('MR Living Capital Intelligence command center', 'مرکز تصمیم هوشمندی MR Living Capital')}>
          <span>MR LIVING CAPITAL</span>
          <strong>{t('INTELLIGENCE', 'هوشمندی')}</strong>
          <i />
          <small>{t('COMMAND CENTER', 'مرکز تصمیم')}</small>
        </div>

        <div className="command-nodes" role="list" aria-label={t('Five active intelligence layers', 'پنج لایه تحلیل هوشمند')}>
          {LAYERS.map((layer, index) => (
            <div role="listitem" className={`command-node command-node-${index + 1} active`} key={layer.n}>
              <span className="command-node-number">{layer.n}</span>
              <IntelligenceChart type={layer.visual} />
              <strong>{language === 'fa' ? layer.titleFa : layer.title}</strong>
              <small>{language === 'fa' ? `${layer.tagsFa[0]} · ${layer.tagsFa[1]}` : `${layer.tags[0]} · ${layer.tags[1]}`}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="command-detail reveal-item" id="layer-detail">
        <span>05 / 05</span>
        <div>
          <h3>{t('One integrated decision framework', 'یک تصویر کامل برای تصمیم‌گیری')}</h3>
          <p>{t('Market evidence establishes the baseline. Infrastructure and community context test delivery and demand. Capital scenarios expose the downside. Property intelligence connects the resulting thesis to the individual asset, income and exit.', 'از داده‌های بازار شروع می‌کنیم، اجرای زیرساخت و واقعیت تقاضا را بررسی می‌کنیم و با سناریوهای مالی، زیان احتمالی را می‌سنجیم. در پایان، این تحلیل به یک ملک مشخص، درآمد آن و مسیر خروج شما وصل می‌شود.')}</p>
        </div>
        <div className="command-detail-tags"><span>{t('MEASURE', 'سنجش')}</span><span>{t('VERIFY', 'بررسی')}</span><span>{t('STRESS-TEST', 'آزمون شرایط سخت')}</span><span>{t('SELECT', 'انتخاب')}</span></div>
      </div>
    </div>
  )
}

const MARKET_STATS = [
  {
    value: 'AED 31.6B',
    valueFa: '31.6 میلیارد درهم',
    label: 'Property sales value · November 2026',
    labelFa: 'ارزش فروش ملک در نوامبر ۲۰۲۶',
    source: 'DubaiHaus analysis of DLD records · all property types',
    sourceFa: 'تحلیل DubaiHaus از رکوردهای DLD · همه انواع دارایی',
  },
  {
    value: '10,423',
    valueFa: '10,423',
    label: 'Registered sales in the same month',
    labelFa: 'فروش‌های ثبت‌شده در همین ماه',
    source: '1–30 November 2026 · mortgages and gifts excluded',
    sourceFa: '۱ تا ۳۰ نوامبر ۲۰۲۶ · بدون وام و هبه',
  },
  {
    value: 'AED 3.03M',
    valueFa: '3.03 میلیون درهم',
    label: 'Average sale value · all property types',
    labelFa: 'میانگین ارزش هر فروش · همه انواع دارایی',
    source: 'Arabian Business · +3.7% vs October 2026',
    sourceFa: 'Arabian Business · رشد ۳٫۷٪ نسبت به اکتبر ۲۰۲۶',
  },
]

export function MarketSlide() {
  const { t, language } = useI18n()
  return (
    <div className="slide-layout market-layout">
      <div className="market-heading">
        <Eyebrow>{t('MARKET INTELLIGENCE · EVIDENCE BEFORE ENTHUSIASM', 'هوشمندی بازار · شواهد پیش از هیجان')}</Eyebrow>
        <h2 className="slide-title reveal-item">{t('Read the sequence.', 'روند را بخوانید.')}<br /><em>{t('Not the headline.', 'نه فقط تیتر را.')}</em></h2>
        <p className="slide-lead reveal-item">{t('A number becomes useful when its period, source and context survive scrutiny. We connect transaction evidence to the asset, the corridor and the decision.', 'هر عدد فقط وقتی معنا پیدا می‌کند که دوره، منبع و زمینه آن روشن باشد. ما داده‌های معاملات را با ملک، مسیر و هدف سرمایه‌گذاری شما مرتبط می‌کنیم.')}</p>
        <a className="text-link reveal-item" href="/blog/">{t('Explore the research library', 'مشاهده تحلیل‌ها و یادداشت‌ها')}<ArrowRight size={16} /></a>
      </div>
      <div className="market-ledger reveal-item">
        <div className="ledger-topline">
          <span>{t('MARKET LEDGER / NOVEMBER 2026', 'تصویر بازار / نوامبر ۲۰۲۶')}</span>
          <a href="https://www.dubaihaus.com/en/blog/dubai-property-market" target="_blank" rel="noopener noreferrer">
            {t('SOURCE & METHOD', 'منبع و روش')}<ArrowUpRight size={11} />
          </a>
        </div>
        {MARKET_STATS.map((stat, index) => (
          <div className="ledger-row" key={stat.label}>
            <span>0{index + 1}</span><strong>{language === 'fa' ? stat.valueFa : stat.value}</strong><div><p>{language === 'fa' ? stat.labelFa : stat.label}</p><small>{language === 'fa' ? stat.sourceFa : stat.source}</small></div>
          </div>
        ))}
        <p className="ledger-note">{t(
          'Latest complete month available on 16 December 2026. The DLD Sales group includes homes, land, buildings and commercial assets. Average sale value is mix-sensitive—not a home-price index. Registration dates can differ from agreement dates, and DLD may revise records.',
          'آخرین ماه کامل موجود تا ۱۶ دسامبر ۲۰۲۶. گروه «فروش» DLD شامل مسکن، زمین، ساختمان و دارایی‌های تجاری است. میانگین ارزش هر فروش به ترکیب معاملات وابسته است و شاخص قیمت مسکن نیست. تاریخ ثبت ممکن است با تاریخ توافق متفاوت باشد و DLD می‌تواند رکوردها را اصلاح کند.',
        )}</p>
      </div>
    </div>
  )
}

export function DecisionLabSlide() {
  const { t } = useI18n()
  const bookingMessage = t('Hello Masoud, I would like to book a 20-minute investor-fit call. My preferred date, time and time zone are: ', 'سلام مسعود، برای یک گفتگوی ۲۰ دقیقه‌ای درباره هدف‌های سرمایه‌گذاری‌ام وقت می‌خواهم. تاریخ، ساعت و منطقه زمانی پیشنهادی من: ')
  return (
    <div className="slide-scroll decision-slide" data-native-scroll>
      <div className="experience integrated-decision-lab">
        <DecisionLab />
        <div className="decision-lab-actions">
          <span>{t('Educational scenario model · no data is transmitted or stored.', 'مدل آموزشی سناریو · هیچ داده‌ای ارسال یا ذخیره نمی‌شود.')}</span>
          <a href={`https://wa.me/mrlivingcapital?text=${encodeURIComponent(bookingMessage)}`} target="_blank" rel="noopener noreferrer" onClick={() => trackBookingClick('decision_lab')}>{t('BOOK A 20-MINUTE INVESTOR-FIT CALL', 'رزرو گفتگوی ۲۰ دقیقه‌ای با مسعود')}</a>
        </div>
      </div>
    </div>
  )
}

const CORRIDORS = [
  { tag: 'DUBAI', tagFa: 'دبی', title: 'Liquidity and global connectivity', titleFa: 'نقدشوندگی و اتصال جهانی', line: 'Review transaction depth, district fundamentals and the difference between announced infrastructure and delivered infrastructure.', lineFa: 'عمق معاملات، وضعیت هر منطقه و تفاوت وعده‌های زیرساختی با اجرای واقعی را بررسی می‌کنیم.' },
  { tag: 'ABU DHABI', tagFa: 'ابوظبی', title: 'Institutions and long-range planning', titleFa: 'نهادها و برنامه‌ریزی بلندمدت', line: 'Assess cultural destinations, community quality and capital with a longer investment horizon.', lineFa: 'پروژه‌های فرهنگی، کیفیت زندگی در جوامع و فرصت‌های سرمایه‌گذاری بلندمدت را با هم می‌سنجیم.' },
  { tag: 'RAS AL KHAIMAH', tagFa: 'رأس‌الخیمه', title: 'Tourism and waterfront growth', titleFa: 'گردشگری و رشد مناطق ساحلی', line: 'Examine the tourism thesis alongside supply, entry basis and realistic exit liquidity.', lineFa: 'پتانسیل گردشگری را همراه با عرضه، قیمت ورود و نقدشوندگی واقع‌بینانه هنگام خروج می‌سنجیم.' },
]

export function CorridorsSlide() {
  const { t, language } = useI18n()
  const [active, setActive] = useState(() => Math.max(0, CORRIDOR_NAMES.indexOf(readJourney().corridor || 'Dubai')))
  const briefingLink = useRef<HTMLAnchorElement>(null)
  useEffect(() => prefetchHtmlOnIntent(briefingLink.current, '/corridors/'), [])
  const selectCorridor = (index: number) => {
    setActive(index)
    saveCorridor(CORRIDOR_NAMES[index])
  }
  return (
    <div className="slide-layout corridors-layout">
      <div className="corridor-globe reveal-item"><Globe3D /><span>{t('DRAG TO ROTATE · ALLOCATION CORRIDORS', 'برای چرخاندن بکشید · مسیرهای سرمایه‌گذاری')}</span></div>
      <div className="corridors-copy">
        <Eyebrow>{t('CAPITAL ALLOCATION · WHY THESE CORRIDORS?', 'انتخاب بازار · چرا این سه مسیر؟')}</Eyebrow>
        <h2 className="slide-title reveal-item">{t('Three markets.', 'سه بازار.')}<br /><em>{t('Different functions.', 'سه نقش متفاوت.')}</em></h2>
        <div className="corridor-tabs reveal-item" role="tablist" aria-label={t('Allocation corridors', 'مسیرهای سرمایه‌گذاری')}>
          {CORRIDORS.map((corridor, index) => <button type="button" role="tab" aria-selected={active === index} className={active === index ? 'active' : ''} onClick={() => selectCorridor(index)} key={corridor.tag}>{language === 'fa' ? corridor.tagFa : corridor.tag}</button>)}
        </div>
        <div className="corridor-detail reveal-item" aria-live="polite">
          <span>0{active + 1} / 03</span><h3>{language === 'fa' ? CORRIDORS[active].titleFa : CORRIDORS[active].title}</h3><p>{language === 'fa' ? CORRIDORS[active].lineFa : CORRIDORS[active].line}</p>
        </div>
        <a ref={briefingLink} className="text-link reveal-item" href="/corridors/">{t('Read the corridor briefings', 'مطالعه تحلیل بازارها')}<ArrowRight size={16} /></a>
      </div>
    </div>
  )
}

const CONVERSATION_PATHS = [
  { label: 'HIDDEN GEMS', labelFa: 'فرصت‌های کمتر دیده‌شده', title: 'Start with your criteria.', titleFa: 'از معیارهای خودتان شروع کنید.', line: 'Overlooked fundamentals, timing and potential—not a predefined district list.', lineFa: 'به جای فهرستی از پیش آماده از مناطق، روی نقاط قوت پنهان، زمان‌بندی و ظرفیت رشد تمرکز می‌کنیم.', cta: 'Let’s talk', ctaFa: 'گفتگو کنیم' },
  { label: 'PRIVATE / OFF-MARKET OPPORTUNITIES', labelFa: 'فرصت‌های خصوصی و خارج از بازار', title: 'Discuss what never reaches the portals.', titleFa: 'درباره فرصت‌هایی صحبت کنیم که در سایت‌های آگهی پیدا نمی‌شوند.', line: 'A direct, criteria-led conversation for serious acquisition objectives.', lineFa: 'گفتگویی مستقیم و بر اساس معیارهای شما، برای خریدهای جدی.', cta: 'Let’s talk', ctaFa: 'گفتگو کنیم' },
  { label: 'RESEARCH / FIELD NOTES', labelFa: 'پژوهش / یادداشت‌های میدانی', title: 'Bring the question behind the headline.', titleFa: 'سؤال اصلی پشت تیتر را مطرح کنید.', line: 'Define the market, comparison or assumption you want examined with evidence.', lineFa: 'بازار، مقایسه یا فرض موردنظرتان را مشخص کنید تا با شواهد بررسی کنیم.', cta: 'Let’s talk', ctaFa: 'گفتگو کنیم' },
  { label: 'MR XAI · COLLABORATIONS', labelFa: 'MR XAI · همکاری‌ها', title: 'Build the intelligence with us.', titleFa: 'هوشمندی را با هم بسازیم.', line: 'Research, data and advisory collaborations while our in-house system develops.', lineFa: 'در پژوهش، داده و مشاوره با ما همکاری کنید و در مسیر توسعه سامانه داخلی ما همراه باشید.', cta: 'Let’s talk about collaborations', ctaFa: 'درباره همکاری صحبت کنیم' },
]

export function LetsTalkSlide({ onNavigate }: { onNavigate: Navigate }) {
  const { t, language } = useI18n()
  const [openFaq, setOpenFaq] = useState(-1)
  return (
    <div className="slide-layout conversation-layout">
      <div className="conversation-heading">
        <Eyebrow>{t('ONE CONVERSATION · FOUR WAYS TO BEGIN', 'یک گفتگو · چهار راه برای آغاز')}</Eyebrow>
        <h2 className="slide-title reveal-item">{t('Bring the objective.', 'هدفتان را بگویید.')}<br /><em>{t('Let’s talk.', 'گفتگو کنیم.')}</em></h2>
        <p className="slide-lead reveal-item">{t('Choose the starting point. Every path leads to a direct conversation with Masoud.', 'نقطه شروع را انتخاب کنید. هر مسیر به یک گفتگوی مستقیم با مسعود می‌رسد.')}</p>
      </div>
      <div className="conversation-list">
        {CONVERSATION_PATHS.map((item, index) => (
          <button type="button" className="conversation-row reveal-item" key={item.label} onClick={() => onNavigate('inquiry')}>
            <span>0{index + 1}</span>
            <div><small>{language === 'fa' ? item.labelFa : item.label}</small><h3>{language === 'fa' ? item.titleFa : item.title}</h3><p>{language === 'fa' ? item.lineFa : item.line}</p></div>
            <strong>{language === 'fa' ? item.ctaFa : item.cta}<ArrowUpRight size={19} /></strong>
          </button>
        ))}
      </div>
      <aside className="conversation-faq reveal-item" aria-label={t('Common questions', 'پرسش‌های متداول')}>
        <div className="conversation-faq-heading"><span>{t('BEFORE WE TALK', 'پیش از گفتگو')}</span><strong>{t('Common questions', 'پرسش‌های متداول')}</strong></div>
        <div className="faq-list">
          {FAQS.map((faq, index) => (
            <div className={`faq-item ${openFaq === index ? 'open' : ''}`} key={faq.q}>
              <button type="button" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? -1 : index)}>
                <span>0{index + 1}</span><strong>{language === 'fa' ? faq.qFa : faq.q}</strong><Plus size={18} />
              </button>
              <div className="faq-answer"><p>{language === 'fa' ? faq.aFa : faq.a}</p></div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  )
}

const FAQS = [
  { q: 'What does independent advisory mean here?', qFa: 'مشاوره مستقل در اینجا به چه معناست؟', a: 'The conversation begins with your objectives, evidence and downside—not with a predefined district or a generic property list.', aFa: 'گفتگو با هدف‌های شما، شواهد و بررسی زیان احتمالی شروع می‌شود؛ نه با یک منطقه از پیش انتخاب‌شده یا فهرست عمومی از املاک.' },
  { q: 'Can we review both off-plan and ready assets?', qFa: 'آیا هم املاک روی نقشه و هم املاک آماده را بررسی می‌کنید؟', a: 'Yes. The comparison includes entry structure, delivery risk, income timing, liquidity and the condition of the individual asset.', aFa: 'بله. شرایط ورود، ریسک تحویل، زمان شروع درآمد، نقدشوندگی و وضعیت خود ملک را کنار هم مقایسه می‌کنیم.' },
  { q: 'Do you work with international investors?', qFa: 'آیا با سرمایه‌گذاران بین‌المللی همکاری می‌کنید؟', a: 'Yes. Advisory conversations are available in English and Farsi. Cross-border tax and legal matters should be confirmed with qualified advisers in the relevant jurisdictions.', aFa: 'بله. مشاوره به فارسی و انگلیسی ارائه می‌شود. مسائل مالیاتی و حقوقی فرامرزی را باید با مشاوران متخصص در کشورهای مربوط بررسی کنید.' },
  { q: 'How do I begin?', qFa: 'از کجا شروع کنم؟', a: 'Share your objectives, capital range, timing and liquidity requirements. Each inquiry is reviewed before the first discussion.', aFa: 'هدف‌ها، محدوده سرمایه، زمان‌بندی و نیازتان به نقدشوندگی را برای ما بنویسید. هر درخواست پیش از اولین گفتگو بررسی می‌شود.' },
]

type ContactStatus = 'idle' | 'sending' | 'done' | 'error'

const EMPTY_FORM: InquiryForm = { name: '', email: '', phone: '', interest: '', message: '', gotcha: '' }
const CORRIDOR_LABELS: Record<string, string> = { Dubai: 'دبی', 'Abu Dhabi': 'ابوظبی', 'Ras Al Khaimah': 'رأس‌الخیمه' }

export function ContactSlide() {
  const { t, language } = useI18n()
  const [status, setStatus] = useState<ContactStatus>('idle')
  const [journey, setJourney] = useState<JourneyContext>(readJourney)
  const autoMessage = useRef(journey.lab ? labSummary(journey.lab, language) : '')
  const languageRef = useRef(language)
  const inquiryStarted = useRef(false)
  const labTracked = useRef(false)
  const [form, setForm] = useState<InquiryForm>(() => ({
    ...EMPTY_FORM,
    interest: journey.corridor ? 'Portfolio strategy' : '',
    message: journey.lab ? labSummary(journey.lab, language) : '',
  }))

  useEffect(() => {
    if (journey.lab && !labTracked.current) {
      trackDecisionLabComplete()
      labTracked.current = true
    }
  }, [journey.lab])

  useEffect(() => {
    languageRef.current = language
    setForm((current) => {
      const nextMessage = journey.lab ? labSummary(journey.lab, language) : ''
      const shouldUpdateMessage = current.message === autoMessage.current
      autoMessage.current = nextMessage
      return shouldUpdateMessage ? { ...current, message: nextMessage } : current
    })
  }, [language, journey.lab])

  useEffect(() => onJourneyChange((next) => {
    setJourney(next)
    setForm((current) => {
      const nextMessage = next.lab ? labSummary(next.lab, languageRef.current) : ''
      const shouldUpdateMessage = current.message === autoMessage.current
      autoMessage.current = nextMessage
      return {
        ...current,
        interest: current.interest || (next.corridor ? 'Portfolio strategy' : ''),
        message: shouldUpdateMessage ? nextMessage : current.message,
      }
    })
  }), [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    try {
      await submitInquiry(form, journey)
      trackInquirySuccess()
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  const resetForm = () => {
    const nextMessage = journey.lab ? labSummary(journey.lab, language) : ''
    autoMessage.current = nextMessage
    setForm({ ...EMPTY_FORM, interest: journey.corridor ? 'Portfolio strategy' : '', message: nextMessage })
    setStatus('idle')
  }
  const bookingMessage = t('Hello Masoud, I would like to book a 20-minute investor-fit call. My preferred date, time and time zone are: ', 'سلام مسعود، برای یک گفتگوی ۲۰ دقیقه‌ای درباره هدف‌های سرمایه‌گذاری‌ام وقت می‌خواهم. تاریخ، ساعت و منطقه زمانی پیشنهادی من: ')

  return (
    <div className="slide-layout contact-layout">
      <div className="contact-copy">
        <Eyebrow>{t('THE PARTNERSHIP CONVERSATION · PRIVATE & DIRECT', 'گفتگوی همکاری · خصوصی و مستقیم')}</Eyebrow>
        <h2 className="contact-title reveal-item">{t('Let’s talk', 'بیایید درباره')}<br /><em>{t('numbers.', 'اعداد حرف بزنیم.')}</em></h2>
        <p className="slide-lead reveal-item">{t('Bring the objective, the timing and the constraints. The first conversation is about whether there is a decision worth making.', 'هدف، زمان‌بندی و محدودیت‌هایتان را بگویید. در اولین گفتگو مشخص می‌کنیم آیا این تصمیم ارزش پیش بردن دارد یا نه.')}</p>
        <div className="direct-contact reveal-item">
          <a href="#inquiry"><Mail size={17} />{t('Private inquiry form', 'فرم درخواست خصوصی')}</a>
          <a href="https://wa.me/mrlivingcapital" target="_blank" rel="noopener noreferrer"><MessageCircle size={17} />{t('WhatsApp Masoud directly', 'گفتگوی مستقیم با مسعود در واتس‌اپ')}</a>
        </div>
        <div className="engagement-process reveal-item" aria-label={t('How the engagement works', 'روند همکاری')}>
          <ol><li><strong>{t('Mandate', 'تعیین هدف')}</strong><span>{t('Objectives, capital, timing and constraints.', 'هدف، بودجه، زمان‌بندی و محدودیت‌های شما.')}</span></li><li><strong>{t('Evidence & shortlist', 'بررسی و انتخاب')}</strong><span>{t('Corridor, asset and downside comparison.', 'مقایسه بازار، ملک و زیان احتمالی.')}</span></li><li><strong>{t('Execution', 'اجرا')}</strong><span>{t('Written scope and transaction-specific checks.', 'برنامه کتبی و بررسی نهایی جزئیات معامله.')}</span></li></ol>
          <p>{t('Advisory or brokerage remuneration and referral arrangements are agreed in writing before execution. Introducers never receive client funds.', 'هزینه مشاوره یا کارگزاری و شرایط معرفی، پیش از اجرا به‌صورت کتبی توافق می‌شود. معرف‌ها هرگز وجوه مشتری را دریافت نمی‌کنند.')}</p>
          <a className="booking-link" href={`https://wa.me/mrlivingcapital?text=${encodeURIComponent(bookingMessage)}`} target="_blank" rel="noopener noreferrer" onClick={() => trackBookingClick('contact')}>{t('BOOK A 20-MINUTE INVESTOR-FIT CALL', 'رزرو گفتگوی ۲۰ دقیقه‌ای با مسعود')}<ArrowUpRight size={14} /></a>
        </div>
        <small className="contact-location reveal-item">{t('DUBAI, UAE · ENGLISH / FARSI', 'دبی، امارات · انگلیسی / فارسی')}</small>
      </div>
      <div className="contact-form-wrap reveal-item">
        {status === 'done' ? (
          <div className="contact-success" role="status"><span>{t('INQUIRY RECEIVED', 'درخواست دریافت شد')}</span><h3>{t('Thank you.', 'سپاسگزارم.')}</h3><p>{t('Your inquiry has been sent for review by MR Living Capital.', 'درخواست شما ارسال شد و پیش از گفتگو توسط MR Living Capital بررسی می‌شود.')}</p><button type="button" className="text-link" onClick={resetForm}>{t('Send another inquiry', 'ارسال درخواست دیگر')}<ArrowRight size={16} /></button></div>
        ) : (
          <form className="contact-form" onSubmit={submit} onFocusCapture={() => {
            if (!inquiryStarted.current) {
              trackInquiryStart()
              inquiryStarted.current = true
            }
          }}>
            <div className="form-topline"><span>{t('PRIVATE INQUIRY', 'درخواست خصوصی')}</span><span>{t('ALL FIELDS MARKED * ARE REQUIRED', 'همه فیلدهای دارای * الزامی هستند')}</span></div>
            {(journey.corridor || journey.lab) && <div className="inquiry-context" aria-label={t('Your carried journey context', 'خلاصه انتخاب‌های شما')}>
              {journey.corridor && <div data-journey-context="corridor"><span>{t('CORRIDOR', 'مسیر')}</span><strong>{language === 'fa' ? CORRIDOR_LABELS[journey.corridor] : journey.corridor}</strong><button type="button" onClick={() => clearJourneyPart('corridor')} aria-label={t('Remove corridor context', 'حذف اطلاعات مسیر')}><X size={13} /></button></div>}
              {journey.lab && <div data-journey-context="lab"><span>{t('DECISION LAB', 'آزمایشگاه تصمیم')}</span><strong>{labSummary(journey.lab, language)}</strong><button type="button" onClick={() => clearJourneyPart('lab')} aria-label={t('Remove Decision Lab context', 'حذف اطلاعات آزمایشگاه تصمیم')}><X size={13} /></button></div>}
            </div>}
            <div className="form-row">
              <label>{t('Name *', 'نام *')}<input required name="name" autoComplete="name" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label>{t('Email *', 'ایمیل *')}<input required type="email" name="email" autoComplete="email" maxLength={200} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            </div>
            <div className="form-row">
              <label>{t('Phone / WhatsApp', 'تلفن / واتس‌اپ')}<input type="tel" name="phone" autoComplete="tel" maxLength={80} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
              <label>{t('Investment interest *', 'نوع سرمایه‌گذاری مورد نظر *')}
                <select required name="interest" value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })}>
                  <option value="" disabled>{t('Select one', 'یک گزینه را انتخاب کنید')}</option><option value="Off-plan acquisition">{t('Off-plan acquisition', 'خرید ملک روی نقشه')}</option><option value="Ready / secondary market">{t('Ready / secondary market', 'ملک آماده / بازار ثانویه')}</option><option value="Portfolio strategy">{t('Portfolio strategy', 'برنامه‌ریزی سبد سرمایه‌گذاری')}</option><option value="Research conversation">{t('Research conversation', 'گفتگوی پژوهشی')}</option>
                </select>
              </label>
            </div>
            <label>{t('Objective or additional context', 'هدف شما یا توضیحات بیشتر')}<textarea name="message" rows={3} maxLength={4000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
            <label className="form-honeypot" aria-hidden="true">{t('Leave this field empty', 'این فیلد را خالی بگذارید')}<input name="gotcha" tabIndex={-1} autoComplete="off" value={form.gotcha} onChange={(e) => setForm({ ...form, gotcha: e.target.value })} /></label>
            {status === 'error' && <p className="form-error" role="alert">{t('The inquiry could not be sent. Please use WhatsApp or email directly.', 'متأسفانه درخواست ارسال نشد. لطفاً از طریق واتس‌اپ یا ایمیل مستقیم با ما در تماس باشید.')}</p>}
            <button type="submit" className="submit-inquiry" disabled={status === 'sending'}>{status === 'sending' ? t('SENDING…', 'در حال ارسال…') : t('SUBMIT PRIVATE INQUIRY', 'ارسال درخواست خصوصی')}<ArrowUpRight size={17} /></button>
            <small>{t('Journey continuity stores no personal data. Your inquiry is sent only when you submit this form.', 'هیچ داده شخصی در این مسیر ذخیره نمی‌شود. درخواست شما فقط زمانی ارسال می‌شود که فرم را ثبت کنید.')}</small>
          </form>
        )}
      </div>
    </div>
  )
}
