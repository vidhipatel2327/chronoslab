import { defineConfig } from '@playwright/test'

const production = process.env.CHRONOSLAB_E2E_PRODUCTION === '1'

const baseURL = production
  ? 'http://127.0.0.1:4173'
  : 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: './e2e',

  fullyParallel: true,

  timeout: 30000,

  reporter: 'list',

  use: {
    baseURL,
    browserName: 'chromium',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },

  webServer: {
    command: production ? 'npm run preview' : 'npm run dev',
    url: baseURL,
    reuseExistingServer: !production,
    timeout: 60000,
  },
})
