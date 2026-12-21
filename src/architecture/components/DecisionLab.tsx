import { useEffect, useMemo, useRef, useState } from 'react'
import { Calculator, Info, RotateCcw } from 'lucide-react'
import { readJourney, saveLab, type LabInputs, type ScenarioName } from '../../lib/journey'
import { useI18n } from '../../lib/language'

const currency = new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 })
const number = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 1 })
const integer = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 })

const DEFAULTS: LabInputs = {
  category: 'Residential apartment',
  price: 2500000,
  rent: 180000,
  expenses: 25000,
  years: 5,
  appreciation: 3,
  deposit: 40,
  rate: 4.5,
  risk: 'Balanced',
  liquidity: 'Medium',
}

type Scenario = ScenarioName

const CATEGORY_FA: Record<string, string> = {
  'Residential apartment': 'آپارتمان مسکونی',
  'Villa / townhouse': 'ویلا / تاون‌هاوس',
  'Commercial asset': 'دارایی تجاری',
  'Hospitality asset': 'دارایی هتلداری',
}
const RISK_FA: Record<string, string> = { Conservative: 'محافظه‌کار', Balanced: 'متعادل', High: 'زیاد' }
const LIQUIDITY_FA: Record<string, string> = { Low: 'کم', Medium: 'متوسط', High: 'زیاد' }
const SCENARIO_FA: Record<Scenario, string> = { stress: 'سخت', base: 'پایه', upside: 'بهتر' }

export function DecisionLab() {
  const { t, language } = useI18n()
  const [inputs, setInputs] = useState<LabInputs>(() => readJourney().lab?.inputs ?? DEFAULTS)
  const [scenario, setScenario] = useState<Scenario>(() => readJourney().lab?.scenario ?? 'base')
  const [showFormulas, setShowFormulas] = useState(false)
  const [mobilePanel, setMobilePanel] = useState<'assumptions' | 'results' | 'sensitivity'>('assumptions')
  const hydrated = useRef(false)

  useEffect(() => {
    if (!hydrated.current) { hydrated.current = true; return }
    saveLab({ inputs, scenario })
  }, [inputs, scenario])

  const update = <K extends keyof LabInputs>(key: K, value: LabInputs[K]) => {
    setInputs((current) => ({ ...current, [key]: value }))
  }

  const results = useMemo(() => calculate(inputs, scenario), [inputs, scenario])
  const sensitivity = useMemo(() => [-3, 0, 3].map((delta) => ({ delta, result: calculate(inputs, 'base', delta) })), [inputs])
  const money = (value: number) => language === 'fa' ? `${integer.format(value)} درهم` : currency.format(value)
  const category = language === 'fa' ? CATEGORY_FA[inputs.category] || inputs.category : inputs.category
  const risk = language === 'fa' ? RISK_FA[inputs.risk] || inputs.risk : inputs.risk
  const liquidity = language === 'fa' ? LIQUIDITY_FA[inputs.liquidity] || inputs.liquidity : inputs.liquidity

  return (
    <div className="decision-lab" data-mobile-panel={mobilePanel}>
      <div className="drawer-heading">
        <span className="technical-label">{t('INVESTMENT DECISION LAB · ILLUSTRATIVE', 'آزمایشگاه تصمیم سرمایه‌گذاری · نمایشی')}</span>
        <h2>{t('Different inputs.', 'ورودی‌های متفاوت.')}<br /><em>{t('Different outcomes.', 'نتایج متفاوت.')}</em></h2>
        <p>{t('Explore a hypothetical scenario using transparent formulas. This is an educational model—not personalised financial advice, a valuation, or a promise of returns.', 'یک سناریوی فرضی را با فرمول‌های شفاف بررسی کنید. این مدل برای یادگیری است؛ مشاوره مالی شخصی، ارزش‌گذاری ملک یا تضمین بازده نیست.')}</p>
        <span className="lab-compact-note">{t('Illustrative educational model · not financial advice.', 'مدل آموزشی نمایشی · مشاوره مالی نیست.')}</span>
      </div>

      <div className="scenario-tabs" aria-label={t('Scenario selection', 'انتخاب سناریو')}>
        {(['stress', 'base', 'upside'] as Scenario[]).map((item) => (
          <button key={item} type="button" className={scenario === item ? 'active' : ''} onClick={() => setScenario(item)} aria-pressed={scenario === item}>
            {item === 'stress' ? t('Stress', 'سخت') : item === 'base' ? t('Base case', 'پایه') : t('Upside', 'بهتر')}
          </button>
        ))}
      </div>
      <p className="scenario-note">{t('Stress: appreciation −3 pts and expenses +10%. Upside: appreciation +2 pts. Base case uses your exact inputs.', 'شرایط سخت: رشد ارزش ۳ واحد درصد کمتر و هزینه‌ها ۱۰ درصد بیشتر. شرایط بهتر: رشد ارزش ۲ واحد درصد بیشتر. سناریوی پایه دقیقاً با ورودی‌های شما محاسبه می‌شود.')}</p>
      <span className="scenario-compact-note">{t('Stress: −3 pts / +10% expenses · Upside: +2 pts · Base: exact inputs.', 'سخت: ۳ واحد درصد رشد کمتر و ۱۰٪ هزینه بیشتر · بهتر: ۲ واحد درصد رشد بیشتر · پایه: ورودی‌های شما.')}</span>

      <div className="lab-mobile-nav" aria-label={t('Decision Lab views', 'نماهای آزمایشگاه تصمیم')}>
        {(['assumptions', 'results', 'sensitivity'] as const).map((panel) => (
          <button type="button" key={panel} className={mobilePanel === panel ? 'active' : ''} aria-pressed={mobilePanel === panel} onClick={() => setMobilePanel(panel)}>
            {panel === 'assumptions' ? t('Assumptions', 'فرضیات') : panel === 'results' ? t('Results', 'نتایج') : t('Sensitivity', 'حساسیت')}
          </button>
        ))}
      </div>

      <div className="lab-layout">
        <section className="lab-controls" aria-labelledby="assumptions-title">
          <div className="section-title-row">
            <h3 id="assumptions-title">{t('Inputs', 'ورودی‌ها')}</h3>
            <button type="button" className="text-button" onClick={() => { setInputs(DEFAULTS); setScenario('base') }}>
              <RotateCcw size={15} /> {t('Reset', 'بازنشانی')}
            </button>
          </div>
          <label className="field-label">
            {t('Asset category', 'دسته دارایی')}
            <select value={inputs.category} onChange={(event) => update('category', event.target.value)}>
              <option value="Residential apartment">{t('Residential apartment', 'آپارتمان مسکونی')}</option>
              <option value="Villa / townhouse">{t('Villa / townhouse', 'ویلا / تاون‌هاوس')}</option>
              <option value="Commercial asset">{t('Commercial asset', 'دارایی تجاری')}</option>
              <option value="Hospitality asset">{t('Hospitality asset', 'دارایی هتلداری')}</option>
            </select>
          </label>
          <RangeField id="lab-illustrative-purchase-price" label={t('Illustrative purchase price', 'قیمت فرضی خرید')} value={inputs.price} min={500000} max={20000000} step={50000} display={money(inputs.price)} onChange={(value) => update('price', value)} />
          <RangeField id="lab-expected-annual-rental-income" label={t('Expected annual rental income', 'درآمد اجاره سالانه مورد انتظار')} value={inputs.rent} min={0} max={1500000} step={5000} display={money(inputs.rent)} onChange={(value) => update('rent', value)} />
          <RangeField id="lab-estimated-annual-expenses" label={t('Estimated annual expenses', 'هزینه‌های سالانه تخمینی')} value={inputs.expenses} min={0} max={400000} step={2500} display={money(inputs.expenses)} onChange={(value) => update('expenses', value)} />
          <RangeField id="lab-holding-period" label={t('Holding period', 'مدت نگهداری ملک')} value={inputs.years} min={1} max={20} step={1} display={language === 'fa' ? `${inputs.years} سال` : `${inputs.years} years`} onChange={(value) => update('years', value)} />
          <RangeField id="lab-annual-capital-appreciation-assumption" label={t('Annual capital appreciation assumption', 'رشد سالانه ارزش ملک (فرضی)')} value={inputs.appreciation} min={-10} max={15} step={0.5} display={`${number.format(inputs.appreciation)}%`} onChange={(value) => update('appreciation', value)} />
          <RangeField id="lab-buyer-equity-deposit" label={t('Buyer equity / deposit', 'سرمایه / پیش‌پرداخت خریدار')} value={inputs.deposit} min={20} max={100} step={5} display={`${inputs.deposit}%`} onChange={(value) => update('deposit', value)} />
          <RangeField id="lab-financing-rate-assumption" label={t('Financing rate assumption', 'نرخ وام (فرضی)')} value={inputs.rate} min={0} max={15} step={0.25} display={`${number.format(inputs.rate)}%`} onChange={(value) => update('rate', value)} />
          <div className="field-grid">
            <label className="field-label">{t('Risk tolerance', 'تحمل ریسک')}
              <select value={inputs.risk} onChange={(event) => update('risk', event.target.value)}><option value="Conservative">{t('Conservative', 'محافظه‌کار')}</option><option value="Balanced">{t('Balanced', 'متعادل')}</option><option value="High">{t('High', 'زیاد')}</option></select>
            </label>
            <label className="field-label">{t('Liquidity requirement', 'نیاز به نقدشوندگی')}
              <select value={inputs.liquidity} onChange={(event) => update('liquidity', event.target.value)}><option value="Low">{t('Low', 'کم')}</option><option value="Medium">{t('Medium', 'متوسط')}</option><option value="High">{t('High', 'زیاد')}</option></select>
            </label>
          </div>
          <aside className="live-report-box">
            <span>{t('LIVE PROJECT EVALUATION', 'ارزیابی اختصاصی پروژه')}</span>
            <p>{t('Contact us for a live report on any project : residential, commercial etc. for a live evaluation before investing, we will give you the investor thesis', 'پروژه مسکونی، تجاری یا هر دارایی دیگری که در نظر دارید را پیش از سرمایه‌گذاری با ما در میان بگذارید. ارزیابی آن و منطق سرمایه‌گذاری را در یک گزارش روشن به شما ارائه می‌کنیم.')}</p>
          </aside>
        </section>

        <section className="lab-results" aria-live="polite" aria-label={t('Scenario outputs', 'خروجی‌های سناریو')}>
          <div className="result-primary">
            <span>{t('ILLUSTRATIVE NET YIELD', 'بازده خالص نمایشی')}</span>
            <strong>{number.format(results.netYield)}%</strong>
            <small>{language === 'fa' ? `${SCENARIO_FA[scenario]} · ${category}` : `${scenario.toUpperCase()} · ${inputs.category}`}</small>
          </div>
          <div className="result-grid">
            <Result label={t('Gross rental yield', 'بازده ناخالص اجاره')} value={`${number.format(results.grossYield)}%`} />
            <Result label={t('Net operating income', 'درآمد عملیاتی خالص')} value={money(results.noi)} />
            <Result label={t('Initial capital requirement', 'سرمایه اولیه مورد نیاز')} value={money(results.initialCapital)} />
            <Result label={t('Annual debt service', 'اقساط سالانه وام')} value={money(results.debtService)} />
            <Result label={t('Annual post-debt cash flow', 'جریان نقدی سالانه پس از اقساط')} value={money(results.cashFlow)} tone={results.cashFlow < 0 ? 'negative' : undefined} />
            <Result label={language === 'fa' ? `ارزش تخمینی پس از ${inputs.years} سال` : `Estimated value after ${inputs.years} yrs`} value={money(results.projectedValue)} />
            <Result label={t('Illustrative equity outcome', 'نتیجه نهایی سرمایه (نمایشی)')} value={money(results.equityOutcome)} tone={results.equityOutcome < 0 ? 'negative' : undefined} />
            <Result label={t('Simple cash-flow payback', 'مدت بازگشت سرمایه از جریان نقدی')} value={results.payback ? (language === 'fa' ? `${number.format(results.payback)} سال` : `${number.format(results.payback)} yrs`) : t('Not positive', 'جریان نقدی مثبت نیست')} />
          </div>
          <div className={`lab-watch ${results.cashFlow < 0 ? 'negative' : ''}`}>
            <Info size={18} />
            <p><strong>{results.cashFlow < 0 ? t('Cash-flow pressure', 'کسری جریان نقدی') : t('Review the assumptions', 'ورودی‌ها را دوباره بررسی کنید')}</strong>{results.cashFlow < 0 ? t(' Estimated net operating income does not cover annual debt service in this scenario.', ' در این سناریو، درآمد عملیاتی خالص تخمینی برای پرداخت اقساط سالانه کافی نیست.') : language === 'fa' ? ` نتیجه به قیمت خرید، اجاره، هزینه‌ها و شرایط وام بسیار وابسته است. نیاز شما به نقدشوندگی «${liquidity}» و میزان تحمل ریسک «${risk}» باید جداگانه بررسی شود.` : ` The result is highly sensitive to entry price, rent, expenses and financing. Your ${inputs.liquidity.toLowerCase()} liquidity requirement and ${inputs.risk.toLowerCase()} risk tolerance should be assessed separately.`}</p>
          </div>
        </section>
      </div>

      <section className="sensitivity-section">
        <h3>{t('Capital appreciation sensitivity', 'اثر تغییر رشد سالانه ارزش ملک')}</h3>
        <p>{t('Equity outcome when the base-case annual appreciation assumption changes. All other inputs remain constant.', 'این مقایسه نشان می‌دهد تغییر رشد سالانه ارزش ملک، نتیجه نهایی سرمایه را در سناریوی پایه چگونه تغییر می‌دهد. باقی ورودی‌ها ثابت می‌مانند.')}</p>
        <div className="sensitivity-grid">
          {sensitivity.map(({ delta, result }) => (
            <div key={delta}>
              <span>{delta > 0 ? '+' : ''}{delta}{t(' pts', ' واحد درصد')}</span>
              <strong>{money(result.equityOutcome)}</strong>
              <small>{language === 'fa' ? `فرض سالانه ${number.format(inputs.appreciation + delta)} درصد` : `${number.format(inputs.appreciation + delta)}% annual assumption`}</small>
            </div>
          ))}
        </div>
      </section>

      <button type="button" className="formula-toggle" onClick={() => setShowFormulas((value) => !value)} aria-expanded={showFormulas}>
        <Calculator size={17} /> {showFormulas ? t('Hide formulas & limitations', 'بستن فرمول‌ها و محدودیت‌ها') : t('Show formulas & limitations', 'نمایش فرمول‌ها و محدودیت‌ها')}
      </button>
      {showFormulas && (
        <div className="formula-panel">
          <p><strong>{t('NOI', 'درآمد عملیاتی خالص')}</strong>{t(' = annual rent − annual expenses.', ' = اجاره سالانه − هزینه‌های سالانه.')}</p>
          <p><strong>{t('Net yield', 'بازده خالص')}</strong>{t(' = NOI ÷ purchase price × 100.', ' = درآمد عملیاتی خالص ÷ قیمت خرید × ۱۰۰.')}</p>
          <p><strong>{t('Debt service', 'اقساط وام')}</strong>{t(' = amortising monthly payment over 30 years × 12; zero when 100% equity is used.', ' = قسط ماهانه وام با بازپرداخت ۳۰ساله × ۱۲؛ اگر خرید کاملاً با سرمایه خودتان انجام شود، این مبلغ صفر است.')}</p>
          <p><strong>{t('Initial capital', 'سرمایه اولیه')}</strong>{t(' = buyer equity + an illustrative 4% acquisition allowance.', ' = سرمایه خریدار + ۴٪ فرضی برای هزینه‌های خرید.')}</p>
          <p><strong>{t('Projected value', 'ارزش تخمینی آینده')}</strong>{t(' = price × (1 + appreciation)', ' = قیمت × (۱ + رشد ارزش)')}<sup>{t('years', 'سال')}</sup>.</p>
          <p><strong>{t('Equity outcome', 'نتیجه نهایی سرمایه')}</strong>{t(' = projected sale value − estimated remaining loan + cumulative post-debt cash flow − initial capital. Selling costs, taxes, vacancies, changing rates, maintenance shocks and transaction timing are not modelled.', ' = ارزش تخمینی فروش − وام باقی‌مانده + جریان نقدی انباشته پس از اقساط − سرمایه اولیه. هزینه فروش، مالیات، دوره‌های خالی بودن ملک، تغییر نرخ وام، هزینه‌های غیرمنتظره نگهداری و زمان‌بندی معامله در این مدل حساب نشده‌اند.')}</p>
        </div>
      )}
    </div>
  )
}

function RangeField({ id, label, value, min, max, step, display, onChange }: { id: string; label: string; value: number; min: number; max: number; step: number; display: string; onChange: (value: number) => void }) {
  return (
    <div className="range-field">
      <label htmlFor={id}><span>{label}</span><strong>{display}</strong></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </div>
  )
}

function Result({ label, value, tone }: { label: string; value: string; tone?: 'negative' }) {
  return <div className={`result-item ${tone ?? ''}`}><span>{label}</span><strong>{value}</strong></div>
}

function calculate(inputs: LabInputs, scenario: Scenario, appreciationDelta = 0) {
  const scenarioAppreciation = scenario === 'stress' ? -3 : scenario === 'upside' ? 2 : 0
  const scenarioExpenses = scenario === 'stress' ? 1.1 : 1
  const appreciation = (inputs.appreciation + scenarioAppreciation + appreciationDelta) / 100
  const expenses = inputs.expenses * scenarioExpenses
  const noi = inputs.rent - expenses
  const grossYield = inputs.price > 0 ? (inputs.rent / inputs.price) * 100 : 0
  const netYield = inputs.price > 0 ? (noi / inputs.price) * 100 : 0
  const loan = inputs.price * (1 - inputs.deposit / 100)
  const initialCapital = inputs.price - loan + inputs.price * 0.04
  const monthlyRate = inputs.rate / 100 / 12
  const payments = 360
  const monthlyPayment = loan <= 0 ? 0 : monthlyRate === 0 ? loan / payments : loan * monthlyRate / (1 - Math.pow(1 + monthlyRate, -payments))
  const debtService = monthlyPayment * 12
  const cashFlow = noi - debtService
  const paidPayments = Math.min(payments, inputs.years * 12)
  const remainingLoan = loan <= 0 ? 0 : monthlyRate === 0
    ? Math.max(0, loan - monthlyPayment * paidPayments)
    : loan * Math.pow(1 + monthlyRate, paidPayments) - monthlyPayment * ((Math.pow(1 + monthlyRate, paidPayments) - 1) / monthlyRate)
  const projectedValue = inputs.price * Math.pow(1 + appreciation, inputs.years)
  const equityOutcome = projectedValue - remainingLoan + cashFlow * inputs.years - initialCapital
  const payback = cashFlow > 0 ? initialCapital / cashFlow : null
  return { noi, grossYield, netYield, loan, initialCapital, debtService, cashFlow, remainingLoan, projectedValue, equityOutcome, payback }
}
