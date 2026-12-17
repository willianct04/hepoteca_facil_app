import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', testMatch: '**/*.spec.ts', workers: 1, retries: 0,
  reporter: [['list'],['html',{open:'never'}],['json',{outputFile:'test-results/report.json'}]],
  use: { browserName:'chromium', timezoneId:'America/Lima', screenshot:'on', trace:'retain-on-failure' }
});
