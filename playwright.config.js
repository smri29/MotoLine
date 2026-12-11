import {defineConfig,devices} from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: {timeout: 5_000},
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? [['dot'],['html',{open:'never'}]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4175',
    ...devices['Desktop Chrome'],
    launchOptions: {args: ['--use-gl=swiftshader', '--disable-gpu-sandbox']},
    trace: 'retain-on-failure',
  },
  webServer: {command: 'npx vite preview --host=127.0.0.1 --port=4175',url: 'http://127.0.0.1:4175',reuseExistingServer: !process.env.CI,timeout: 120_000},
});
