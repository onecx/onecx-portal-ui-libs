import { readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { storybookAngularVitest } from '@storybook/angular-vite/vitest'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const workspaceRoot = path.resolve(dirname, '../..')

// Reuse the Storybook build options so the tests render the stories exactly like the published Storybook.
// The paths in project.json are workspace-relative.
const storybookOptions = JSON.parse(readFileSync(path.join(dirname, 'project.json'), 'utf8')).targets['build-storybook']
  .options

// The browser server that runs the stories serves setup files like `@angular/compiler` (pushed by `storybookAngularVitest`)
// over HTTP. Vitest builds that server's `server.fs.allow` list itself, so entries added via the `config` hook or the
// static config never reach it; `configureServer` is the only channel that does. In checkouts whose `node_modules` is a
// symlink into another directory (CI clones that share dependencies), setup files resolve to their real paths there,
// which no default allow entry covers and Vite answers with 403 ("Failed to fetch dynamically imported module").
// Allow the `node_modules` root those files resolve under.
function nodeModulesRoot(modulePath: string): string {
  let dir = path.dirname(modulePath)
  while (path.basename(dir) !== 'node_modules') {
    const parent = path.dirname(dir)
    if (parent === dir) {
      throw new Error(`Could not find the node_modules root of ${modulePath}`)
    }
    dir = parent
  }
  return dir
}

function allowSharedNodeModules(): import('vite').Plugin {
  return {
    name: 'allow-shared-node-modules',
    configureServer(server) {
      const resolve = createRequire(import.meta.url).resolve
      for (const specifier of ['@angular/compiler', '@storybook/addon-vitest/vitest-plugin']) {
        for (const modulePath of [resolve(specifier), realpathSync(resolve(specifier))]) {
          const root = nodeModulesRoot(modulePath)
          if (!server.config.server.fs.allow.includes(root)) {
            server.config.server.fs.allow.push(root)
          }
        }
      }
    },
  }
}

// Renders every story in Chromium and runs the a11y addon (axe-core) against it, see `parameters.a11y` in .storybook/preview.ts.
// Run with `npx nx run angular-accelerator:test-a11y` or `npm run test:a11y`.
export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          allowSharedNodeModules(),
          storybookAngularVitest({
            zoneless: storybookOptions.zoneless,
            styles: storybookOptions.styles.map((style: string) => path.resolve(workspaceRoot, style)),
          }),
          storybookTest({ configDir: path.join(dirname, '.storybook') }),
        ],
        test: {
          name: 'angular-accelerator-storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
