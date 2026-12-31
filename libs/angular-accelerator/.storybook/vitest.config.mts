import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// Runs every story in Chromium, followed by the accessibility gate of vitest.setup.ts.
export default defineConfig({
  plugins: [storybookTest({ configDir: import.meta.dirname })],
  test: {
    name: 'angular-accelerator-storybook',
    setupFiles: [resolve(import.meta.dirname, 'vitest.setup.ts')],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      // The viewport of the test-runner, so that both gates see the same layout.
      viewport: { width: 1280, height: 720 },
    },
  },
})
