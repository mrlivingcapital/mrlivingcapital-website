import { test, expect } from '@playwright/test'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const UNAPPROVED_PERSONAL_DETAILS = /Masoud\s+Rahemi|مسعود\s+رحیمی|رحیمی|Thirty[- ]five years|35 years in Dubai|two decades|three countries|three continents|own-money (?:investing|investor)|own money in the market|my own (?:money|capital|residence)|age fourteen|started working at fourteen|forty days old|surgeon|RERA-registered advisory|creative background spanning|private portfolio stewardship|manage my own family portfolio|my clients|I partnered|I did not join|I joined to|personal advisory practice|handled personally|reviews each inquiry personally|no assistants, no call centers|I always tell my clients|I verify this for every client|I['’]ve worked with|I work with|I answer personally|I review every submission personally|Every investor I work with|I grew up|I speak Farsi|I['’]ve walked|I['’]ve met with|\bpersonally\b|شخصاً/i

test('AI-facing and brand content uses current conservative wording', () => {
  const llms = read('public/llms.txt')
  expect(llms).toContain('independent real estate investment advisory')
  expect(llms).toContain('https://mrlivingcapital.com/#inquiry')
  expect(llms).not.toMatch(/Masoud@mrlivingcapital\.com|971585899112|\+971 58 589 9112/i)
  expect(llms).not.toMatch(/ANY purchase|mrlivingcapital@gmail\.com|RERA-registered advisory|Two decades|two decades|35 years|own-money/)
  expect(read('index.html')).toContain('Independent UAE real estate investment intelligence')
  expect(read('index.html')).not.toMatch(/Two decades|two decades|Thirty-five years|own-money|age fourteen/)
  expect(read('public/blog/index.html')).not.toContain('Any Property Purchase Now Qualifies')
})

test('website source and public content contain no unapproved personal details', () => {
  const files = ['index.html', 'llms.txt', 'README.md']
  const extensions = new Set(['.tsx', '.ts', '.js', '.jsx', '.html', '.txt', '.json', '.xml'])
  const walk = (directory: string) => {
    for (const entry of readdirSync(new URL(`../${directory}/`, import.meta.url))) {
      const path = `${directory}/${entry}`
      if (path.includes('superpowers')) continue
      const stat = statSync(new URL(`../${path}`, import.meta.url))
      if (stat.isDirectory()) walk(path)
      else if (extensions.has(path.slice(path.lastIndexOf('.')))) files.push(path)
    }
  }
  ;['src', 'public', 'docs'].forEach(walk)
  for (const file of files) {
    expect(file, 'Unapproved surname found in a public file path').not.toMatch(/rahemi|رحیمی/i)
    const content = read(file)
    expect(content, `Removed personal contact identifier found in ${file}`).not.toMatch(/Masoud@mrlivingcapital\.com|mrlivingcapital@gmail\.com|971585899112|\+971 58 589 9112/i)
    expect(content, `Unapproved personal or biographical detail found in ${file}`).not.toMatch(UNAPPROVED_PERSONAL_DETAILS)
    for (const url of content.match(/https:\/\/wa\.me\/[A-Za-z0-9]+/g) ?? []) {
      expect(url, `Unexpected WhatsApp destination in ${file}`).toBe('https://wa.me/mrlivingcapital')
    }
  }
})

test('POA wording distinguishes representation from payment receipt', () => {
  const files = [read('index.html'), read('public/blog/farsi-diaspora-dubai-investment-guide-2026.html')]
  for (const content of files) {
    expect(content).not.toMatch(/power-of-attorney sales are banned|POA\) is standard/)
    expect(content).toMatch(/sale proceeds/i)
    expect(content).toMatch(/registered owner|title.deed holder/i)
  }
})

test('security contact file exists with branded contact and expiry', () => {
  const path = 'public/.well-known/security.txt'
  expect(existsSync(new URL(`../${path}`, import.meta.url))).toBe(true)
  const security = read(path)
  expect(security).toContain('Contact: https://mrlivingcapital.com/#inquiry')
  expect(security).not.toMatch(/Masoud@mrlivingcapital\.com|971585899112/i)
  expect(security).toContain('Expires: 2027-11-19T00:00:00+04:00')
  expect(security).toContain('Canonical: https://mrlivingcapital.com/.well-known/security.txt')
})

test('GitHub Pages preserves dot-directory security resources', () => {
  for (const path of ['public/.nojekyll', 'docs/.nojekyll']) {
    expect(existsSync(new URL(`../${path}`, import.meta.url))).toBe(true)
  }
})

test('homepage loads external analytics without unsafe-inline scripts or CSP errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', message => {
    if (message.type() === 'error' && message.text().includes('Content Security Policy')) errors.push(message.text())
  })
  await page.route(/http:\/\/127\.0\.0\.1:4199\/(?:\?.*)?$/, async route => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace(' upgrade-insecure-requests;', '') })
  })
  await page.goto('/#architecture')
  await expect(page.locator('[data-slide="architecture"]')).toHaveAttribute('data-active', 'true')
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
  expect(csp?.split(';').find(part => part.trim().startsWith('script-src'))).not.toContain("'unsafe-inline'")
  expect(await page.locator('script[src="/analytics.js"]').count()).toBe(1)
  const jsonTypes = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.map(node => JSON.parse(node.textContent || '{}')['@type']))
  expect(jsonTypes).toEqual(['FAQPage', 'Organization', 'ProfessionalService'])
  expect(errors).toEqual([])
})


test('private War Room content and route references are absent', () => {
  for (const path of ['public/warroom', 'docs/warroom']) {
    expect(existsSync(new URL(`../${path}`, import.meta.url)), path).toBe(false)
  }
  expect(read('README.md')).not.toContain('/warroom/')
  for (const path of ['public/robots.txt', 'docs/robots.txt']) {
    expect(read(path)).not.toMatch(/warroom/i)
  }
})


test('robots allow discovery and block selected training crawlers', () => {
  const discovery = ['OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User']
  const restricted = ['GPTBot', 'Google-Extended', 'anthropic-ai', 'Claude-Web', 'ClaudeBot', 'CCBot', 'AhrefsBot', 'SemrushBot']
  for (const path of ['public/robots.txt', 'docs/robots.txt']) {
    const robots = read(path)
    for (const agent of discovery) expect(robots).toMatch(new RegExp(`User-agent: ${agent}\\nAllow: /`))
    for (const agent of restricted) expect(robots).toMatch(new RegExp(`User-agent: ${agent}\\nDisallow: /`))
    expect(robots).toContain('Sitemap: https://mrlivingcapital.com/sitemap.xml')
  }
})
