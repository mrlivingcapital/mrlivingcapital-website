import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
const llms = readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8')
const homepage = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

test('sitemap is current and covers every canonical public route', () => {
  expect(sitemap).not.toContain('2026-11-16')
  expect(sitemap).toContain('<lastmod>2026-12-23</lastmod>')
  const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), match => match[1])
  expect(urls).toHaveLength(23)
  expect(new Set(urls).size).toBe(23)
  expect(urls).toContain('https://mrlivingcapital.com/')
  expect(urls).toContain('https://mrlivingcapital.com/blog/')
  expect(urls).toContain('https://mrlivingcapital.com/corridors/')
})

test('crawler, social, language and answer-engine signals remain present', () => {
  expect(llms).toContain('Last updated: 2026-12-23')
  expect(llms).toContain('https://mrlivingcapital.com/sitemap.xml')
  expect(homepage).toContain('rel="canonical"')
  expect(homepage).toContain('hreflang="en"')
  expect(homepage).toContain('hreflang="fa"')
  expect(homepage).toContain('hreflang="x-default"')
  expect(homepage).toContain('property="og:image:width"')
  expect(homepage).toContain('name="twitter:image"')
  expect(homepage).toContain('"@type": "FAQPage"')
  expect(homepage).toContain('"@type": "Organization"')
  expect(homepage).toContain('"@type": "ProfessionalService"')
})
