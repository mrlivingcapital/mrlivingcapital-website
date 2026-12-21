import { test, expect, type Page } from '@playwright/test'

const ORDER = [
  'founder-letter', 'architecture', 'investor-intelligence', 'intelligence-layers',
  'market-intelligence', 'decision-lab', 'corridors', 'mansionr', 'lets-talk', 'inquiry',
]

const FARSI_MARKERS: Record<string, string> = {
  'founder-letter': 'سرمایه زنده از معامله',
  architecture: 'ملک، دارایی است.',
  'investor-intelligence': 'اطمینان، قدم‌به‌قدم',
  'intelligence-layers': 'یک تصویر کامل برای تصمیم‌گیری',
  'market-intelligence': 'تصویر بازار',
  'decision-lab': 'ورودی‌های متفاوت.',
  corridors: 'سه بازار.',
  mansionr: 'تجربه مفهومی مستقل',
  'lets-talk': 'یک گفتگو · چهار راه برای آغاز',
  inquiry: 'گفتگوی همکاری · خصوصی و مستقیم',
}

test.use({
  browserName: 'chromium',
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
  },
})

async function open(page: Page, path: string) {
  await page.route(/http:\/\/127\.0\.0\.1:4199\/(?:\?.*)?$/, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace(' upgrade-insecure-requests;', '') })
  })
  await page.goto(path, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__SCENE_READY__ === true)
}

async function changeHash(page: Page, id: string) {
  await page.evaluate(() => new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  }))
  await page.evaluate((scene) => { window.location.hash = scene }, id)
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-active-scene', id)
  await expect(page.locator(`[data-slide="${id}"]`)).toHaveAttribute('data-active', 'true')
  await expect.poll(() => page.evaluate((scene) => {
    const root = document.querySelector<HTMLElement>('.walkthrough')!
    const target = document.getElementById(`scene-${scene}`)!
    return Math.abs(root.scrollTop - target.offsetTop)
  }, id)).toBeLessThan(12)
}

function collectBrowserErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('response', (response) => { if (response.status() === 404) errors.push(`404 ${response.url()}`) })
  return errors
}

async function expectNoHorizontalOverflow(page: Page, id: string, width: number, state = 'default') {
  const label = `${state} overflow at ${width} / ${id}`
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Document ${label}`).toBe(true)
  expect(await page.locator('.walkthrough').evaluate((node) => node.scrollWidth <= node.clientWidth + 1), `Root ${label}`).toBe(true)
  expect(await page.locator(`[data-slide="${id}"]`).evaluate((node) => node.scrollWidth <= node.clientWidth + 1), `Scene ${label}`).toBe(true)
}

async function expectSingleRenderedLine(page: Page, selector: string) {
  const lines = await page.locator(selector).evaluate((node) => {
    const range = document.createRange()
    range.selectNodeContents(node)
    return range.getClientRects().length
  })
  expect(lines, `${selector} should not leave an orphaned word on another line`).toBe(1)
}

async function expectClearOfFixedControls(page: Page, selector: string, label: string) {
  const target = page.locator(selector).first()
  await target.scrollIntoViewIfNeeded()
  await expect(target).toBeVisible()
  const overlaps = await target.evaluate((node) => {
    const targetRect = node.getBoundingClientRect()
    return Array.from(document.querySelectorAll<HTMLElement>('.walkthrough-social-rail, .walk-progress, .gesture-cue'))
      .filter((control) => {
        const style = getComputedStyle(control)
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false
        const rect = control.getBoundingClientRect()
        return targetRect.left < rect.right && targetRect.right > rect.left && targetRect.top < rect.bottom && targetRect.bottom > rect.top
      })
      .map((control) => control.className)
  })
  expect(overlaps, `${label} must not be obscured by fixed controls`).toEqual([])
}

test('all ten Farsi scenes render in RTL and the switch preserves draft URLs', async ({ page }) => {
  test.setTimeout(180000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  const errors = collectBrowserErrors(page)
  await open(page, '/?cinematic-review=1&capture=1&lang=fa#founder-letter')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa')
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-language', 'fa')
  await expect(page).toHaveTitle(/سرمایه‌گذاری هوشمند ملکی/)
  await page.getByRole('button', { name: 'گفتگوی خصوصی با مسعود', exact: true }).click()
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-active-scene', 'inquiry')
  await changeHash(page, 'founder-letter')

  for (const id of ORDER) {
    await changeHash(page, id)
    const scene = page.locator(`[data-slide="${id}"]`)
    await expect(scene).toHaveAttribute('dir', 'rtl')
    await expect(scene).toContainText(FARSI_MARKERS[id])
    expect(await scene.locator('h1, h2').first().evaluate((node) => getComputedStyle(node).fontFamily)).toContain('MRLC Vazirmatn')
    if (id === 'architecture') await expectSingleRenderedLine(page, '[data-slide="architecture"] .opening-title em')
    if (id === 'investor-intelligence') await expectSingleRenderedLine(page, '[data-slide="investor-intelligence"] .slide-title em')
    if (id === 'market-intelligence') {
      await expect(scene.locator('.ledger-topline')).toContainText('تصویر بازار / نوامبر ۲۰۲۶')
      await expect(scene.locator('.ledger-row').nth(0)).toContainText('31.6 میلیارد درهم')
      await expect(scene.locator('.ledger-row').nth(2)).toContainText('رشد ۳٫۷٪ نسبت به اکتبر ۲۰۲۶')
      await expect(scene.locator('.ledger-note')).toContainText('شاخص قیمت مسکن نیست')
      await expect(scene.locator('.ledger-topline a')).toContainText('منبع و روش')
    }
    if (id === 'mansionr') {
      await expect(page.locator('.mansionr-progress')).toContainText('نمای ثابت و کامل · پیمایش آزاد')
      await page.getByRole('button', { name: 'استخر و باغ‌ها', exact: true }).click()
      await expect(page.locator('.mansionr-facility h3')).toHaveText('استخر و باغ‌ها')
      await page.getByRole('button', { name: 'بستن نمای امکانات' }).click()
    }
    await page.screenshot({ path: `test-results/audited/farsi-${id}-desktop.png`, fullPage: false })
  }

  await expect(page.locator('.direct-contact')).toContainText('فرم درخواست خصوصی')
  expect(await page.locator('[data-slide="inquiry"]').textContent()).not.toMatch(/Masoud@mrlivingcapital\.com|971585899112/i)
  await page.locator('[data-language-toggle]').click()
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-language', 'en')
  await expect(page.locator('[data-slide="inquiry"]')).toContainText('THE PARTNERSHIP CONVERSATION')
  expect(new URL(page.url()).searchParams.get('cinematic-review')).toBe('1')
  expect(new URL(page.url()).searchParams.has('lang')).toBe(false)
  expect(new URL(page.url()).hash).toBe('#inquiry')

  await page.locator('[data-language-toggle]').click()
  await expect(page.locator('.walkthrough')).toHaveAttribute('data-language', 'fa')
  expect(new URL(page.url()).searchParams.get('lang')).toBe('fa')
  expect(new URL(page.url()).hash).toBe('#inquiry')
  await changeHash(page, 'founder-letter')
  await page.screenshot({ path: 'test-results/farsi-founder-desktop.png', fullPage: false })
  expect(errors).toEqual([])
})

test('Farsi Decision Lab keeps English data keys and localizes only automatic summaries', async ({ page }) => {
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?cinematic-review=1&capture=1&lang=fa#decision-lab')
  await expect(page.locator('.field-label select').first()).toHaveValue('Residential apartment')
  await expect(page.locator('.field-label select').first()).toContainText('آپارتمان مسکونی')
  await expect(page.locator('#lab-illustrative-purchase-price')).toHaveValue('2500000')
  const yieldBefore = await page.locator('.result-primary > strong').textContent()
  await page.getByRole('button', { name: 'سخت', exact: true }).click()
  expect(await page.locator('.result-primary > strong').textContent()).not.toBe(yieldBefore)
  await page.getByRole('button', { name: 'نمایش فرمول‌ها و محدودیت‌ها' }).click()
  await expect(page.locator('.formula-panel')).toContainText('هزینه فروش')
  await page.screenshot({ path: 'test-results/farsi-decision-lab-desktop.png', fullPage: false })

  await changeHash(page, 'inquiry')
  const message = page.locator('textarea[name="message"]')
  await expect(message).toHaveValue(/سناریوی شرایط سخت/)
  await page.locator('[data-language-toggle]').click()
  await expect(message).toHaveValue(/Stress/)
  await page.locator('[data-language-toggle]').click()
  await expect(message).toHaveValue(/سناریوی شرایط سخت/)
  await message.fill('یادداشت شخصی من')
  await page.locator('[data-language-toggle]').click()
  await expect(message).toHaveValue('یادداشت شخصی من')
  await page.locator('[data-language-toggle]').click()
  await expect(message).toHaveValue('یادداشت شخصی من')
})

test('Farsi form validation stays local and contact destinations remain unchanged', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  let submissions = 0
  await page.route('https://formspree.io/**', async (route) => {
    submissions += 1
    await route.abort()
  })
  await open(page, '/?cinematic-review=1&capture=1&lang=fa#inquiry')
  await expect(page.locator('select[name="interest"] option').nth(1)).toHaveAttribute('value', 'Off-plan acquisition')
  await page.getByRole('button', { name: 'ارسال درخواست خصوصی' }).click()
  expect(await page.locator('.contact-form :invalid').count()).toBeGreaterThanOrEqual(3)
  await expect(page.locator('.contact-success')).toHaveCount(0)
  expect(submissions).toBe(0)
  await expect(page.locator('.walkthrough-social-rail a[data-network="whatsapp"]')).toHaveAttribute('href', 'https://wa.me/mrlivingcapital')
  await expect(page.locator('.booking-link')).toHaveAttribute('href', /^https:\/\/wa\.me\/mrlivingcapital\?text=/)
  await page.screenshot({ path: 'test-results/farsi-inquiry-desktop.png', fullPage: false })
})

test('Farsi mobile and desktop layouts stay within every required viewport', async ({ page }) => {
  test.setTimeout(240000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = collectBrowserErrors(page)
  await page.setViewportSize({ width: 402, height: 874 })
  await open(page, '/?cinematic-review=1&capture=1&lang=fa#founder-letter')
  await expect.poll(() => page.evaluate(() => document.fonts.check('12px "MRLC Vazirmatn"'))).toBe(true)

  for (const width of [375, 402, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 874 : 900 })
    for (const id of ORDER) {
      await changeHash(page, id)
      await expectNoHorizontalOverflow(page, id, width)
      if (width === 402) {
        await page.screenshot({ path: `test-results/audited/farsi-${id}-mobile.png`, fullPage: false })
      }
      if (width < 768 && id === 'decision-lab') {
        await expectClearOfFixedControls(page, '.decision-lab-actions a', `Decision Lab booking at ${width}px`)
      }
      if (width < 768 && id === 'inquiry') {
        await expectClearOfFixedControls(page, '.submit-inquiry', `Inquiry submit at ${width}px`)
        await expectClearOfFixedControls(page, '.contact-form > small', `Inquiry privacy note at ${width}px`)
      }
      if (id === 'decision-lab' && width === 402) {
        for (const panel of ['نتایج', 'حساسیت', 'فرضیات']) {
          await page.getByRole('button', { name: panel, exact: true }).click()
          await expectNoHorizontalOverflow(page, id, width, panel)
          if (panel !== 'فرضیات') await page.screenshot({ path: `test-results/audited/farsi-decision-lab-${panel}-mobile.png`, fullPage: false })
        }
        await page.getByRole('button', { name: 'نمایش فرمول‌ها و محدودیت‌ها' }).click()
        await expectNoHorizontalOverflow(page, id, width, 'expanded formulas')
        await page.screenshot({ path: 'test-results/audited/farsi-decision-lab-formulas-mobile.png', fullPage: false })
        await page.getByRole('button', { name: 'بستن فرمول‌ها و محدودیت‌ها' }).click()
      }
      if (id === 'lets-talk') {
        for (let index = 0; index < 4; index += 1) {
          await page.locator('.faq-item').nth(index).getByRole('button').click()
          await expectNoHorizontalOverflow(page, id, width, `FAQ ${index + 1}`)
        }
      }
    }
  }
  await page.setViewportSize({ width: 402, height: 874 })
  await changeHash(page, 'founder-letter')
  await page.screenshot({ path: 'test-results/farsi-founder-mobile.png', fullPage: false })
  await changeHash(page, 'decision-lab')
  await page.screenshot({ path: 'test-results/farsi-decision-lab-mobile.png', fullPage: false })
  expect(errors).toEqual([])
})


test('every Farsi corridor tab and FAQ answer is clear and interactive', async ({ page }) => {
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  const errors = collectBrowserErrors(page)
  await open(page, '/?cinematic-review=1&capture=1&lang=fa#corridors')

  const corridors = [
    { tab: 'دبی', title: 'نقدشوندگی و اتصال جهانی', body: 'عمق معاملات، وضعیت هر منطقه و تفاوت وعده‌های زیرساختی با اجرای واقعی را بررسی می‌کنیم.' },
    { tab: 'ابوظبی', title: 'نهادها و برنامه‌ریزی بلندمدت', body: 'پروژه‌های فرهنگی، کیفیت زندگی در جوامع و فرصت‌های سرمایه‌گذاری بلندمدت را با هم می‌سنجیم.' },
    { tab: 'رأس‌الخیمه', title: 'گردشگری و رشد مناطق ساحلی', body: 'پتانسیل گردشگری را همراه با عرضه، قیمت ورود و نقدشوندگی واقع‌بینانه هنگام خروج می‌سنجیم.' },
  ]
  for (const corridor of corridors) {
    await page.getByRole('tab', { name: corridor.tab, exact: true }).click()
    await expect(page.locator('.corridor-detail h3')).toHaveText(corridor.title)
    await expect(page.locator('.corridor-detail p')).toHaveText(corridor.body)
  }

  await changeHash(page, 'lets-talk')
  const faqs = [
    ['مشاوره مستقل در اینجا به چه معناست؟', 'گفتگو با هدف‌های شما، شواهد و بررسی زیان احتمالی شروع می‌شود؛ نه با یک منطقه از پیش انتخاب‌شده یا فهرست عمومی از املاک.'],
    ['آیا هم املاک روی نقشه و هم املاک آماده را بررسی می‌کنید؟', 'بله. شرایط ورود، ریسک تحویل، زمان شروع درآمد، نقدشوندگی و وضعیت خود ملک را کنار هم مقایسه می‌کنیم.'],
    ['آیا با سرمایه‌گذاران بین‌المللی همکاری می‌کنید؟', 'بله. مشاوره به فارسی و انگلیسی ارائه می‌شود. مسائل مالیاتی و حقوقی فرامرزی را باید با مشاوران متخصص در کشورهای مربوط بررسی کنید.'],
    ['از کجا شروع کنم؟', 'هدف‌ها، محدوده سرمایه، زمان‌بندی و نیازتان به نقدشوندگی را برای ما بنویسید. هر درخواست پیش از اولین گفتگو بررسی می‌شود.'],
  ]
  for (let index = 0; index < faqs.length; index += 1) {
    const [question, answer] = faqs[index]
    const item = page.locator('.faq-item').nth(index)
    await item.getByRole('button', { name: new RegExp(question) }).click()
    await expect(item.getByRole('button')).toHaveAttribute('aria-expanded', 'true')
    await expect(item.locator('.faq-answer p')).toHaveText(answer)
    await expect(item.locator('.faq-answer p')).toBeVisible()
    await page.screenshot({ path: `test-results/audited/farsi-faq-${index + 1}-desktop.png`, fullPage: false })
  }
  expect(errors).toEqual([])
})

test('Farsi inquiry error and success states use only mocked submissions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  const errors = collectBrowserErrors(page)
  let submissions = 0
  let succeed = false
  await page.route('https://formspree.io/**', async (route) => {
    submissions += 1
    await route.fulfill({
      status: succeed ? 200 : 500,
      contentType: 'application/json',
      body: JSON.stringify({ ok: succeed }),
    })
  })
  await open(page, '/?cinematic-review=1&capture=1&lang=fa#inquiry')
  await page.locator('input[name="name"]').fill('مراجع آزمایشی')
  await page.locator('input[name="email"]').fill('review@example.com')
  await page.locator('select[name="interest"]').selectOption('Off-plan acquisition')
  await page.getByRole('button', { name: 'ارسال درخواست خصوصی' }).click()
  await expect(page.locator('.form-error')).toContainText('متأسفانه درخواست ارسال نشد')
  await expect(page.locator('.contact-success')).toHaveCount(0)
  await page.screenshot({ path: 'test-results/audited/farsi-inquiry-error-desktop.png', fullPage: false })

  succeed = true
  await page.getByRole('button', { name: 'ارسال درخواست خصوصی' }).click()
  await expect(page.locator('.contact-success')).toContainText('درخواست شما ارسال شد و پیش از گفتگو توسط MR Living Capital بررسی می‌شود.')
  await expect(page.locator('.contact-form')).toHaveCount(0)
  expect(submissions).toBe(2)
  await page.screenshot({ path: 'test-results/audited/farsi-inquiry-success-desktop.png', fullPage: false })

  await page.setViewportSize({ width: 402, height: 874 })
  await page.evaluate(() => new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  }))
  await changeHash(page, 'founder-letter')
  await changeHash(page, 'inquiry')
  await expectNoHorizontalOverflow(page, 'inquiry', 402, 'success')
  await page.screenshot({ path: 'test-results/audited/farsi-inquiry-success-mobile.png', fullPage: false })
  await page.getByRole('button', { name: 'ارسال درخواست دیگر' }).click()
  await expect(page.locator('.contact-form')).toBeVisible()
  await expect(page.locator('input[name="name"]')).toHaveValue('')
  const expectedMockFailure = 'Failed to load resource: the server responded with a status of 500 (Internal Server Error)'
  expect(errors.filter((error) => error === expectedMockFailure)).toHaveLength(1)
  expect(errors.filter((error) => error !== expectedMockFailure)).toEqual([])
})
