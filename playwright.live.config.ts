import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: ['final-usability.spec.ts', 'social-rail.spec.ts', 'final-journey.spec.ts', 'final-research.spec.ts', 'research-theme.spec.ts', 'farsi-review.spec.ts', 'cinematic-review.spec.ts', 'conversion-release.spec.ts'],
  timeout: 60000,
  expect: { timeout: 15000 },
  workers: 1,
  use: {
    baseURL: 'https://mrlivingcapital.com',
    browserName: 'chromium',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
      args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
    },
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 1,
    screenshot: 'only-on-failure',
  },
})
