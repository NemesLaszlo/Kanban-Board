// The browsers that `npm run test:e2e` uses.
import { defineConfig, devices } from '@playwright/test'

// The production build, in the same folder as on GitHub Pages: service worker and content security policy included.
const URL = 'http://localhost:4173/Kanban-Board/'

const PHONE = /phone\.spec\.ts/

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 20_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: URL, trace: 'on-first-retry' },
  projects: [
    { name: 'chromium', testIgnore: PHONE, use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testIgnore: PHONE, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testIgnore: PHONE, use: { ...devices['Desktop Safari'] } },
    { name: 'phone', use: { ...devices['iPhone 15'] }, testMatch: PHONE },
    { name: 'android', use: { ...devices['Pixel 7'] }, testMatch: PHONE },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --base /Kanban-Board/ --port 4173 --strictPort',
    url: URL,
    reuseExistingServer: !process.env.CI,
  },
})
