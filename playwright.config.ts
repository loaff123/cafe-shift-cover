import { defineConfig } from '@playwright/test'

const live = process.env.DEMO_URL
const baseURL = live || 'http://127.0.0.1:4173/cafe-shift-cover/'

export default defineConfig({
  testDir: './tests',
  testMatch: 'roster.spec.ts',
  reporter: 'list',
  timeout: live ? 90_000 : 30_000,
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    storageState: { cookies: [], origins: [] },
    reducedMotion: 'no-preference',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: live
    ? undefined
    : {
        command: 'pnpm preview --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
        url: baseURL,
        reuseExistingServer: false,
      },
})
