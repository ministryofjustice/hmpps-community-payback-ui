import { defineConfig, devices } from '@playwright/test'
import { config } from 'dotenv'
import { TestOptions } from './e2e-tests/fixtures/testOptions'

config({
  path: `.e2e.env`,
  override: true,
})

export default defineConfig<TestOptions>({
  testDir: './e2e-tests/tests',
  outputDir: './e2e-tests/test_results',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 1,
  maxFailures: 2,
  workers: process.env.CI ? 4 : undefined,
  reporter: [['html', { outputFolder: './e2e-tests/playwright-report/index.html' }]],
  timeout: process.env.CI ? 5 * 60 * 1000 : 2 * 60 * 1000,
  use: {
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'setupDev',
      testMatch: /.*\.setup\.ts/,
      use: { baseURL: 'https://community-payback-dev.hmpps.service.justice.gov.uk' },
    },
    {
      name: 'dev',
      testIgnore: /seed-data\/delete_offenders\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://community-payback-dev.hmpps.service.justice.gov.uk',
      },
      dependencies: ['setupDev'],
    },
    {
      name: 'setupLocal',
      testMatch: /.*\.setup\.ts/,
      use: {
        baseURL: 'http://localhost:3000',
      },
    },
    {
      name: 'local',
      testIgnore: /seed-data\/delete_offenders\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://localhost:3000',
      },
      dependencies: ['setupLocal'],
    },
    {
      name: 'project-allocations',
      testMatch: /seed-data\/project_allocations\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://localhost:3000',
      },
      dependencies: ['setupDev'],
    },
    {
      name: 'course-completions',
      testMatch: /seed-data\/course_completions\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://localhost:3000',
      },
      dependencies: ['setupDev'],
    },
    {
      name: 'incentives-scheme',
      testMatch: /seed-data\/incentives-scheme\/incentives_scheme\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'https://community-payback-dev.hmpps.service.justice.gov.uk',
      },
      dependencies: ['setupDev'],
    },
    {
      name: 'delete-offenders',
      testMatch: /seed-data\/delete_offenders\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
})
