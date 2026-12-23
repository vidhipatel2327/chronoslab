import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',

  fullyParallel: true,

  timeout: 30000,

  reporter: 'list',

  use: {
    baseURL: 'http://127.0.0.1:5173',
    browserName: 'chromium',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },

  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
    timeout: 60000,
  },
})
