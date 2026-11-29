import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read from environment or .env file
dotenv.config({ path: path.join(__dirname, '.env') });

const ciIgnore = process.env.CI ? [/visual/] : [];

/**
 * See https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  // Directory where tests are located
  testDir: './e2e/specs',

  // Maximum time one test can run
  timeout: 30 * 1000,

  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,

  // Skip visual regression tests in CI — baselines are OS-specific (macOS vs Ubuntu)
  // Run locally with: npm run test:e2e:visual
  testIgnore: process.env.CI ? /visual/ : undefined,

  // Retry tests on CI
  retries: 0,

  // Opt out of parallel tests on CI
  workers: process.env.CI ? 1 : undefined,

  // Reporter to use
  reporter: [['html', { open: 'always' }], ['list']],

  // Global setup for the entire test suite
  globalSetup: './e2e/config/global-setup.ts',

  // Output directories
  outputDir: 'test-results/',

  // Shared settings for all projects
  use: {
    // Base URL for all tests
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3000',

    // Capture screenshot only on failure
    screenshot: 'only-on-failure',

    // Record video only on failure
    video: 'on-first-retry',

    // Record trace only on failure
    trace: 'on-first-retry',

    // Set actionability checks
    actionTimeout: 10 * 1000,

    // Browser viewport size
    viewport: { width: 1280, height: 720 }
  },

  // Configure projects for essential browsers
  projects: [
    {
      name: 'chrome',
      testIgnore: ['**/specs/mobile/**', ...ciIgnore],
      use: { ...devices['Desktop Chrome'], channel: 'chrome' }
    },

    {
      name: 'firefox',
      testIgnore: ['**/specs/mobile/**', ...ciIgnore],
      use: { ...devices['Desktop Firefox'], channel: 'moz-firefox' }
    },

    {
      name: 'webkit',
      testIgnore: ['**/specs/mobile/**', ...ciIgnore],
      use: { ...devices['Desktop Safari'] }
    },

    // Mobile emulation projects — only run the mobile specs
    {
      name: 'iphone',
      testMatch: '**/specs/mobile/**/*.spec.ts',
      testIgnore: ciIgnore,
      use: { ...devices['iPhone 14'] }
    },

    {
      name: 'pixel',
      testMatch: '**/specs/mobile/**/*.spec.ts',
      // Mobile visual baselines exist for iphone only
      testIgnore: ['**/mobile-visual.spec.ts', ...ciIgnore],
      use: { ...devices['Pixel 7'] }
    }
  ],

  // Run your local dev server before starting the tests (only for local development)
  webServer: process.env.CI
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://127.0.0.1:3001/api/health',
        reuseExistingServer: !process.env.CI || process.env.REUSE_SERVER === 'true',
        timeout: 120 * 1000
      }
});
