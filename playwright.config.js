import { defineConfig, devices } from '@playwright/test'
import { createBrowserLibrary } from './tests/e2e/fixtures.js'

process.env.PORTFOLIO_E2E_ASSET_DIR ||= createBrowserLibrary()
const port = Number(process.env.E2E_PORT || 4178)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid E2E_PORT')
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'development',
      // Always exercise the optional account and history UI against a local
      // Playwright fixture. Developer credentials must stay outside test runs.
      VITE_SUPABASE_URL: baseURL + '/__arcade_fixture',
      VITE_SUPABASE_ANON_KEY: 'arcade-browser-test-only',
      VITE_REWARD_FUNCTIONS_URL: baseURL + '/__arcade_fixture/functions/v1',
      VITE_REWARD_TOKEN_ADDRESS: '0x0000000000000000000000000000000000000001',
      PORTFOLIO_ASSET_DIR: process.env.PORTFOLIO_E2E_ASSET_DIR,
      // Public test fixtures only; never used in a deployment.
      PORTFOLIO_PASSWORD: 'portfolio-e2e-fixture-only',
      PORTFOLIO_SESSION_SECRET: 'portfolio-e2e-signing-fixture-not-for-deployment-123456',
    },
  },
})
