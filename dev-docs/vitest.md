# Vitest setup for the libs

This document records how the libs in this repository run their tests under Vitest. Follow it literally when you migrate a lib. Where an issue text and this document differ, this document applies (see [Where this document overrides the migration issues](#where-this-document-overrides-the-migration-issues)).

Statements marked **(not verified)** were not run. Everything else was run with Node 24, npm 11.21.3, Angular 22.2 and a proof of concept that is not committed.

## Decisions

| Point                                        | Decision                                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Test runner                                  | Vitest 4.1.12. Vitest 5 is not used: `@nx/vitest` 23.2.1 accepts only Vitest 3 or 4.                                                             |
| Angular compile                              | `@analogjs/vite-plugin-angular` (compiles templates and styles) and `@analogjs/vitest-angular` (zone and TestBed helpers).                       |
| Nx target                                    | `nx:run-commands` that calls `vitest run`, with `forwardAllArgs: false`.                                                                         |
| Not used: `@nx/vitest:test`                  | Deprecated (removed in Nx 24). In the proof of concept it could not load a setup file from the workspace root (`Cannot find module '/@fs/...'`). |
| Not used: `@nx/vitest/plugin`                | It infers targets from config files and would compete with the explicit `test` targets **(not verified)**.                                       |
| Zone                                         | zone-based change detection, `fakeAsync` and `waitForAsync` keep working.                                                                        |
| Environments                                 | `happy-dom`, `jsdom` or `node` per lib, same as Jest today (see the table).                                                                      |
| `@onecx/*` imports                           | Aliases read from `tsconfig.base.json` by the config factory.                                                                                    |
| `@openng/optimus-ui-themes`                  | No mapping needed. The Jest `moduleNameMapper` entries have no Vitest equivalent: Vite resolves the ESM build and its `/aura` subpath itself.    |
| Other `moduleNameMapper` entry (`^d3-(.*)$`) | Not needed **(not verified for `angular-remote-components`)**.                                                                                   |
| `import.meta.url`                            | Replaced with `'https://www.url.com'` by a small plugin in the factory, the same value `ts-jest-mock-import-meta` uses.                          |
| ESM dependencies                             | No general inlining. Only `@angular/cdk` is inlined, so that it can be compiled down for `fakeAsync`.                                            |
| Canvas mock                                  | `vitest-canvas-mock` replaces `jest-canvas-mock`.                                                                                                |
| Linter rule tests                            | Keep `RuleTester.afterAll = afterAll`; it works with `globals: true`.                                                                            |
| Coverage                                     | v8 provider, all source files of the lib, also files no test imports.                                                                            |
| lcov                                         | `['lcov', { projectRoot: '/' }]`; `normalize-lcov.sh` works unchanged.                                                                           |
| Sonar test report                            | `vitest-sonar-reporter` writes `reports/<lib>/sonarqube_report.xml`, the same path as `jest-sonar`.                                              |

## Dependencies

Use npm 11. `npm ci` with npm 10 fails on the current lockfile (`npm ci can only install packages when your package.json and package-lock.json ... are in sync`).

```bash
npx --yes npm@11.21.3 install --save-dev --save-exact \
  vitest@4.1.12 \
  @vitest/coverage-v8@4.1.12 \
  @analogjs/vite-plugin-angular@3.2.1 \
  @analogjs/vitest-angular@3.2.1 \
  vitest-sonar-reporter@3.0.0 \
  vitest-canvas-mock@1.2.0 \
  jsdom@26.1.0
```

- Keep every Jest package.
- Already installed and used as they are: `vite` (8.3), `happy-dom` (21.0), `esbuild` (0.25), `zone.js` (0.16.3).
- `jsdom` must be 26.1.0 (the version Jest uses today). The root `jsdom` without this pin is 29.1.1, which needs `undici` 7, but `package.json` `overrides` forces `undici` 6. Vitest then stops with `Cannot find module 'undici/lib/handler/wrap-handler.js'`.
- `@nx/vitest` and `vite-tsconfig-paths` are not needed.
- After the install, `nx test ngrx-accelerator` and `nx test accelerator` still pass under Jest (76 and 122 tests).

## Shared files (workspace root)

Create these four files exactly as shown.

### `vitest-config-factory.ts`

```ts
import angular from '@analogjs/vite-plugin-angular'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { transformWithEsbuild, type Plugin } from 'vite'
import type { ViteUserConfig } from 'vitest/config'

const SOURCE_DIRS = '{src,testing,mocks,guards,cdk,style,theme,scripts}'
const SUPPORT_FILES = [
  '**/*.{spec,test}.{ts,tsx}',
  '**/*.{spec-setup,setup,assertions}.ts',
  '**/test-{setup,env-flags}.ts',
]

type TestOptions = NonNullable<ViteUserConfig['test']>

export interface VitestProjectOptions {
  projectName: string
  projectRoot: string
  environment: 'happy-dom' | 'jsdom' | 'node'
  angular?: boolean
  strictTemplates?: boolean
  setupFiles?: string[]
  include?: string[]
  // false: the lib has no sonar-project.properties; write nothing into reports/.
  sonar?: boolean
}

// zone.js cannot follow native async/await. The CDK harness code must be downlevelled for fakeAsync.
function downlevelCdk(): Plugin {
  return {
    name: 'onecx-downlevel-cdk',
    enforce: 'post',
    async transform(code, id) {
      if (!/@angular\/cdk\/fesm2022/.test(id) || !code.includes('async ')) return
      return transformWithEsbuild(code, id, { loader: 'js', format: 'esm', target: 'es2016', sourcemap: true })
    },
  }
}

// Same value as the ts-jest-mock-import-meta replacement used by Jest.
function replaceImportMetaUrl(): Plugin {
  return {
    name: 'onecx-import-meta-url',
    enforce: 'post',
    transform(code, id) {
      if (id.includes('/node_modules/') || !code.includes('import.meta.url')) return
      return { code: code.replaceAll('import.meta.url', "'https://www.url.com'"), map: null }
    },
  }
}

// Resolves the `@onecx/*` path aliases of tsconfig.base.json for every importing file.
function createAliases() {
  const { compilerOptions } = JSON.parse(readFileSync(resolve(import.meta.dirname, 'tsconfig.base.json'), 'utf8'))
  return Object.entries(compilerOptions.paths as Record<string, string[]>).map(([name, [target]]) => ({
    find: new RegExp(`^${name}$`),
    replacement: resolve(import.meta.dirname, target),
  }))
}

function createPlugins(options: VitestProjectOptions, tsconfig: string) {
  return options.angular ? [replaceImportMetaUrl(), angular({ tsconfig }), downlevelCdk()] : []
}

function createCoverage(reportsDirectory: string): TestOptions['coverage'] {
  return {
    enabled: true,
    provider: 'v8' as const,
    include: [`${SOURCE_DIRS}/**/*.{ts,tsx,js,jsx,cjs,mjs}`],
    exclude: [...SUPPORT_FILES, '**/*.d.ts', '**/generated/**'],
    reportsDirectory,
    reporter: ['json', ['lcov', { projectRoot: '/' }], 'text', 'text-summary', 'html'],
  }
}

function createReporters(reportsRoot: string): TestOptions['reporters'] {
  const outputFile = `${reportsRoot}/sonarqube_report.xml`
  const onWritePath = (path: string) => resolve(path)
  return ['default', ['vitest-sonar-reporter', { outputFile, onWritePath }]]
}

function createSetupFiles(options: VitestProjectOptions) {
  const flags = options.environment === 'happy-dom' ? ['vitest-setup-env-flags.ts'] : []
  const shared = options.angular ? [...flags, 'vitest-setup-angular.ts'] : []
  return [...shared.map((file) => resolve(import.meta.dirname, file)), ...(options.setupFiles ?? [])]
}

function createReportOptions({ projectName, sonar = true }: VitestProjectOptions) {
  const root = import.meta.dirname
  if (!sonar) return { coverage: createCoverage(resolve(root, 'coverage/libs', projectName)), reporters: ['default'] }
  const reportsRoot = resolve(root, 'reports', projectName)
  return { coverage: createCoverage(`${reportsRoot}/coverage`), reporters: createReporters(reportsRoot) }
}

function createTestOptions(options: VitestProjectOptions): TestOptions {
  return {
    name: options.projectName,
    pool: 'forks',
    maxWorkers: 2,
    globals: true,
    environment: options.environment,
    env: { ONECX_STRICT_TEMPLATES: String(options.strictTemplates ?? false) },
    setupFiles: createSetupFiles(options),
    include: options.include ?? ['src/lib/**/*.spec.ts'],
    passWithNoTests: true,
    server: { deps: { inline: options.angular ? [/@angular\/cdk/] : [] } },
    ...createReportOptions(options),
  }
}

export function createVitestConfig(options: VitestProjectOptions): ViteUserConfig {
  const tsconfig = resolve(options.projectRoot, 'tsconfig.spec.json')
  return {
    root: options.projectRoot,
    plugins: createPlugins(options, tsconfig),
    resolve: { alias: createAliases() },
    test: createTestOptions(options),
  }
}
```

### `vitest-setup-env-flags.ts`

```ts
// Must run before zone.js is loaded. zone.js wraps MutationObserver and drops the class methods of
// happy-dom's implementation ("observe is not a function"), which breaks axe-core.
;(globalThis as Record<string, unknown>)['__Zone_disable_MutationObserver'] = true
```

### `vitest-setup-angular.ts`

Angular 22 TestBed is zoneless unless `provideZoneChangeDetection()` is provided. `jest-preset-angular` provides it today, so this file must too.

```ts
import '@analogjs/vitest-angular/setup-zone'
import '@analogjs/vitest-angular/setup-serializers'
import { provideZoneChangeDetection } from '@angular/core'
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed'

const strict = process.env['ONECX_STRICT_TEMPLATES'] === 'true'

setupTestBed({
  zoneless: false,
  providers: [provideZoneChangeDetection()],
  errorOnUnknownElements: strict,
  errorOnUnknownProperties: strict,
})
```

### `vitest-config-factory.spec.ts`

```ts
import { resolve } from 'node:path'
import { createVitestConfig } from './vitest-config-factory'

describe('createVitestConfig', () => {
  const config = createVitestConfig({
    projectName: 'demo',
    projectRoot: resolve(import.meta.dirname, 'libs/demo'),
    environment: 'node',
  })
  const coverage = config.test?.coverage as {
    include: string[]
    exclude: string[]
    reportsDirectory: string
    reporter: unknown[]
  }

  it('covers every source directory of the project', () => {
    expect(coverage.include).toEqual([
      '{src,testing,mocks,guards,cdk,style,theme,scripts}/**/*.{ts,tsx,js,jsx,cjs,mjs}',
    ])
  })

  it('excludes no modules, harnesses, testing helpers or index files', () => {
    expect(coverage.exclude.join(' ')).not.toMatch(/module|harness|testing|index/)
  })

  it('writes coverage into reports/<project>/coverage', () => {
    expect(coverage.reportsDirectory).toBe(resolve(import.meta.dirname, 'reports/demo/coverage'))
  })

  it('reports lcov and the Sonar test execution report', () => {
    expect(coverage.reporter).toContainEqual(['lcov', { projectRoot: '/' }])
    expect(config.test?.reporters).toContainEqual(['vitest-sonar-reporter', expect.anything()])
  })
})
```

Run it with:

```bash
npx vitest run vitest-config-factory.spec.ts --globals
```

No CI job runs this spec.

Vite prints a warning about `configLoader: 'native'` and, for Angular libs, that `transformWithEsbuild` is deprecated. Both are warnings only; do not change the files because of them.

### `nx.json`

Add to `namedInputs.production`:

```json
"!{projectRoot}/vitest.config.mts",
"!{projectRoot}/src/vitest.setup.[jt]s",
```

Without the first line, `nx lint <lib>` fails in `@nx/dependency-checks` with `missing from "peerDependencies": vitest`.

Add these entries to `targetDefaults.test.inputs`, and add a `targetDefaults["test-vitest"]` with `"inputs": ["default", "^production"]` plus the same entries **(not verified)**:

```json
"{workspaceRoot}/vitest-config-factory.ts",
"{workspaceRoot}/vitest-setup-env-flags.ts",
"{workspaceRoot}/vitest-setup-angular.ts",
"{workspaceRoot}/tsconfig.base.json"
```

## Per-lib settings

| Lib                             | `environment` | `angular` | `strictTemplates` | Other options                                                                                                                     |
| ------------------------------- | ------------- | --------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `accelerator`                   | `node`        | no        | no                |                                                                                                                                   |
| `angular-accelerator`           | `happy-dom`   | yes       | no                | own setup file                                                                                                                    |
| `angular-auth`                  | `jsdom`       | yes       | yes               |                                                                                                                                   |
| `angular-integration-interface` | `jsdom`       | yes       | no                | own setup file                                                                                                                    |
| `angular-linter-rules`          | `node`        | no        | no                | `sonar: false`, `include: ['src/**/*.spec.ts']`                                                                                   |
| `angular-remote-components`     | `jsdom`       | yes       | no                | own setup file                                                                                                                    |
| `angular-standalone-shell`      | `jsdom`       | yes       | yes               | `sonar: false`, `include: ['src/**/*.spec.ts']`                                                                                   |
| `angular-testing`               | `happy-dom`   | yes       | yes               |                                                                                                                                   |
| `angular-utils`                 | `jsdom`       | yes       | yes               | `include`, see below                                                                                                              |
| `angular-webcomponents`         | `jsdom`       | yes       | yes               |                                                                                                                                   |
| `build-utils`                   | `node`        | no        | no                |                                                                                                                                   |
| `integration-interface`         | `node`        | no        | no                |                                                                                                                                   |
| `ngrx-accelerator`              | `jsdom`       | yes       | yes               |                                                                                                                                   |
| `ngrx-integration-interface`    | `jsdom`       | yes       | yes               |                                                                                                                                   |
| `ngrx-linter-rules`             | `node`        | no        | no                | `sonar: false`, `include: ['src/**/*.spec.ts']`                                                                                   |
| `react-auth`                    | `jsdom`       | no        | no                |                                                                                                                                   |
| `react-integration-interface`   | `jsdom`       | no        | no                | `include: ['src/lib/**/*.test.{ts,tsx}']`                                                                                         |
| `react-remote-components`       | `jsdom`       | no        | no                | `include: ['src/lib/**/*.{spec,test}.{ts,tsx}']`                                                                                  |
| `react-utils`                   | `jsdom`       | no        | no                | `include: ['src/lib/**/*.{spec,test}.{ts,tsx}']`, ``setupFiles: [`${import.meta.dirname}/src/test-setup.ts`]`` **(not verified)** |
| `react-webcomponents`           | `jsdom`       | no        | no                | `include: ['src/lib/**/*.{spec,test}.{ts,tsx}']`                                                                                  |
| `shell-auth`                    | `jsdom`       | yes       | yes               |                                                                                                                                   |

`react-webcomponents` has only a `.test.ts` file, which its Jest `testMatch` does not match, so Jest runs no test there today. The `include` above makes Vitest run it.

`sonar: false` is for libs without `sonar-project.properties`. The Sonar workflows start one scan per directory in `reports/`, so these libs must not write there.

`include` for `angular-utils` (the same files Jest runs):

```ts
include: [
  'src/lib/**/*.spec.ts',
  'guards/**/*.spec.ts',
  'cdk/**/*.spec.ts',
  'theme/optimus/src/preset/**/*.spec.ts',
  'theme/optimus/src/utils/**/*.spec.ts',
  'theme/optimus/src/services/theme-config.service.spec.ts',
  'theme/optimus/src/services/theme-config.service.contrast-guard.spec.ts',
],
```

### `libs/<lib>/vitest.config.mts`

Example for `ngrx-accelerator`. For another lib, change `projectName` and the options from the table. Leave out `angular`, `strictTemplates`, `sonar`, `include` and `setupFiles` when the table says "no" or nothing.

```ts
import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'ngrx-accelerator',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    strictTemplates: true,
  })
)
```

### Own setup file `libs/<lib>/src/vitest.setup.ts`

Only for the three libs marked "own setup file". Keep `src/test-setup.ts` unchanged while Jest still runs in the lib.

For `angular-integration-interface` and `angular-remote-components`:

```ts
import { vi } from 'vitest'

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})
```

For `angular-accelerator`, generate the file with:

```bash
sed 's/\bjest\.fn\b/vi.fn/g; /jest-preset-angular/d; /^setupZoneTestEnv/d' \
  libs/angular-accelerator/src/test-setup.ts > libs/angular-accelerator/src/vitest.setup.ts
```

`portal-dialog.service.spec.ts` imports `withDocumentUndefined` from `'../../test-setup'`. When you convert that spec, change the import to `'../../vitest.setup'`.

For each lib with an own setup file:

1. Add ``setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],`` to `vitest.config.mts`.
2. Add `"src/vitest.setup.ts"` to `files` in `tsconfig.spec.json`.
3. Add `"src/vitest.setup.ts"` to `exclude` in `tsconfig.lib.json`.

## Migrating a lib

### While Jest and Vitest both run in the lib

Do this when a lib is migrated in several batches.

1. In `vitest.config.mts`, set `include` to the list of converted spec files (paths relative to the lib folder). Add each batch's files to it. Without this, Vitest runs unconverted specs and fails.
2. In `project.json`, add the target `test-vitest` and make `test` depend on it. CI runs only `test`, so without `dependsOn` no CI job runs the converted specs.

   ```json
   "test-vitest": {
     "executor": "nx:run-commands",
     "outputs": ["{workspaceRoot}/reports/accelerator"],
     "options": {
       "command": "vitest run -c libs/accelerator/vitest.config.mts",
       "forwardAllArgs": false
     },
     "configurations": { "ci": {} }
   }
   ```

   Add `"dependsOn": ["test-vitest"],` to the existing `test` target.

3. In `jest.config.ts`, exclude the converted specs. Put this line after `...createReportsConfig(...)`:

   ```ts
   testPathIgnorePatterns: ['/node_modules/', '<rootDir>/src/lib/declarations.spec.ts'],
   ```

4. Do not change `tsconfig.spec.json` types yet.
5. A helper file that uses `jest.` must be converted in the same batch as all specs that import it. These helpers are:
   - `libs/angular-accelerator/src/lib/components/filter-view/filter-view.spec-setup.ts`
   - `libs/angular-accelerator/src/lib/components/filter-view/filter-view-spec-support/filter-view-test-module.ts`
   - `libs/angular-accelerator/src/lib/directives/loading-indicator.a11y.setup.ts`
   - `libs/angular-accelerator/src/lib/services/export-data.spec-setup.ts`
   - `libs/react-utils/src/lib/guards/hooks/guard-deactivation.spec-helpers.ts`
   - `libs/shell-auth/src/lib/auth_services/keycloak-auth.test-helpers.ts`

While both run, `test` runs Vitest first and Jest second. Both write `reports/<lib>/`, so Jest's files win and Sonar sees only the specs that are still on Jest. The Sonar coverage of the lib drops until the switch.

### The switch (last step of a lib)

1. Replace the `test` target with this one, delete `test-vitest` and `dependsOn`:

   ```json
   "test": {
     "executor": "nx:run-commands",
     "outputs": ["{workspaceRoot}/reports/ngrx-accelerator"],
     "options": {
       "command": "vitest run -c libs/ngrx-accelerator/vitest.config.mts",
       "forwardAllArgs": false
     },
     "configurations": { "ci": {} }
   }
   ```

   For a lib with `sonar: false`, the output is `{workspaceRoot}/coverage/libs/<lib>`.

2. In `vitest.config.mts`, replace the batch `include` with the `include` from the table (or remove it).
3. Delete `jest.config.ts` (`build-utils`: `jest.config.cts`), `src/test-setup.ts` (not in `react-utils`) and `src/test-env-flags.ts`. Remove references to them from `tsconfig.spec.json`, `tsconfig.lib.json` and `eslint.config.mjs`.
4. In `tsconfig.spec.json`, replace `"jest"` with `"vitest/globals"` in `types`. Keep `"target": "es2016"` in Angular libs. Result for `ngrx-accelerator`:

   ```json
   {
     "extends": "./tsconfig.json",
     "compilerOptions": {
       "outDir": "../../dist/out-tsc",
       "target": "es2016",
       "types": ["vitest/globals", "node"],
       "isolatedModules": true
     },
     "include": ["src/**/*.test.ts", "src/**/*.spec.ts", "src/**/*.d.ts"]
   }
   ```

5. `sonar-project.properties` needs no change.
6. Run `npx nx lint <lib>`. If `@nx/dependency-checks` reports `vitest` for a helper file under `src`, add that file to `ignoredFiles` in the lib's `eslint.config.mjs` **(not verified)**.

## Converting specs

Do not change test names, test logic or the number of tests.

| Jest                                                                                                                                                                                                    | Vitest                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `jest.fn`, `jest.spyOn`, `jest.mocked`, `jest.clearAllMocks`, `jest.resetAllMocks`, `jest.restoreAllMocks`, `jest.resetModules`, `jest.useFakeTimers`, `jest.useRealTimers`, `jest.advanceTimersByTime` | the same name on `vi`                                                                           |
| `jest.Mock`, `jest.Mocked`, `jest.SpyInstance`                                                                                                                                                          | `Mock`, `MockedObject`, `MockInstance`, with `import type { ... } from 'vitest'`                |
| `jest.setTimeout(60000)`                                                                                                                                                                                | `vi.setConfig({ testTimeout: 60000 })`                                                          |
| `jest.mock(path, factory)`                                                                                                                                                                              | `vi.mock(path, factory)`                                                                        |
| `jest.requireActual(x)` inside a factory                                                                                                                                                                | make the factory `async` and use `await vi.importActual<typeof import(x)>(x)`                   |
| a factory that returns a function or class as the module                                                                                                                                                | return `{ default: value }` **(not verified)**                                                  |
| `jest.requireMock(x)`                                                                                                                                                                                   | `import * as xMock from x` at the top, then use `xMock`                                         |
| `jest.isolateModules(() => require('./a'))`                                                                                                                                                             | make the test `async`: `vi.resetModules()`, then `await import('./a')`                          |
| `require('./a')` of a TypeScript file                                                                                                                                                                   | make the test `async` and use `await import('./a')` (`require` fails with `Cannot find module`) |
| `it('...', (done) => ...)`                                                                                                                                                                              | `async` test that awaits a promise                                                              |
| `jest.fn(() => x)` or `mockImplementation(() => x)` that is called with `new`                                                                                                                           | use `function () { return x }` (an arrow fails with `is not a constructor`)                     |
| `@jest-environment node` / `jsdom` comment                                                                                                                                                              | `@vitest-environment node` / `jsdom`                                                            |
| `import 'jest-canvas-mock'`                                                                                                                                                                             | `import 'vitest-canvas-mock'`                                                                   |

After converting, this command must print nothing for the converted files (`jest` can be on its own line before `.spyOn`, so do not search for `jest.` only):

```bash
grep -nwE "jest" <converted files>
```

Further rules:

- `toEqual` is stricter for arrays. Jest treats `[undefined]` as equal to `[]`; Vitest does not. One test is affected: in `libs/accelerator/src/lib/topic/topic.spec.ts`, test `should have no value if message is undefined`, change `expect(values3).toEqual([])` to `expect(values3).toEqual([undefined])`. Do not change the other `values3` assertions in that file. This changes the text of an assertion, not what the code does.
- `vi.spyOn` on a module of this repository works. On an external ESM package it throws; use `vi.mock` there **(not verified)**.

### `require()` inside a `.cjs` file (`build-utils`)

`vi.mock` does not intercept `require()` calls made by `libs/build-utils/src/lib/plugins/tailwind-postcss.cjs`. In `tailwind-postcss.spec.ts`, replace everything from the first `jest.mock(` call up to (not including) `function makeRoot` with:

```ts
// `vi.mock` cannot intercept `require()` inside a `.cjs` file: Node resolves it, not Vite.
// Replace Node's module loader for the two mocked ids while this file runs.
const { mocks, originalLoad, NodeModule } = vi.hoisted(() => {
  const NodeModule = require('node:module')
  const tailwindFactory = vi.fn((opts: unknown) => ({ kind: 'onecx-mock-tailwind', opts }))
  // `process` is shared per pipeline call; it is exposed on the object returned by postcss(plugins).
  const process = vi.fn(async () => undefined)
  const postcss = vi.fn(function (plugins: unknown[]) {
    return { plugins, process }
  })
  const mocks: Record<string, unknown> = { '@tailwindcss/postcss': tailwindFactory, postcss }
  const originalLoad = NodeModule._load
  NodeModule._load = function (request: string, ...rest: unknown[]) {
    return request in mocks ? mocks[request] : originalLoad.call(this, request, ...rest)
  }
  return { mocks, originalLoad, NodeModule }
})

afterAll(() => {
  NodeModule._load = originalLoad
})

const createAppTailwindPostCssPlugin: any = require('./tailwind-postcss.cjs')
const postcssMock: any = mocks['postcss']
const tailwindMockFactory: any = mocks['@tailwindcss/postcss']
```

`require()` of a `.cjs` file in a spec works, and v8 coverage includes the `.cjs` files.

## Zone and `fakeAsync`

- `setup-zone` from `@analogjs/vitest-angular` runs every `it`, `beforeEach` and `describe` in the zones that `fakeAsync` needs.
- zone.js cannot follow native `async`/`await`. Specs and libs are compiled to ES2016 because `tsconfig.spec.json` says so, and the factory compiles `@angular/cdk` down too. Without that, component harness calls fail inside `fakeAsync` with `The code should be running in the fakeAsync zone to call this function`.
- `happy-dom` libs load `vitest-setup-env-flags.ts` before zone.js, as Jest's `test-env-flags.ts` does.

## Coverage and Sonar

- Coverage includes `src`, `testing`, `mocks`, `guards`, `cdk`, `style`, `theme` and `scripts` of the lib. It excludes only specs, spec setup files, declaration files and generated code. `index.ts`, `version.ts`, `logger.utils.ts`, modules, harnesses, testing helpers and stories are included.
- Vitest counts differently from Jest (v8, not istanbul) and over more files, so percentages of the two cannot be compared directly. `ngrx-accelerator`: Jest 100 % lines (142/142), Vitest 97.34 % (110/113). `accelerator`: Jest 100 % (311/311), Vitest 99.28 % (279/281).
- To check "coverage is not lower", compare per file: every file in the Jest `lcov.info` must not have more uncovered lines in the Vitest one.
- No coverage report is written when a test fails.
- `lcov.info` has `SF:workspace/...` lines without the leading slash, like Jest's. `bash normalize-lcov.sh` turns them into absolute paths that exist on disk.
- `sonarqube_report.xml` is the Sonar generic test execution format with absolute file paths. Test names join `describe` and `it` with `-` (`jest-sonar` uses a space).
- A Sonar upload was not run **(not verified)**.
- `sonar.sources` is `src`, so Sonar ignores coverage of folders outside `src`.

## Facts for CI

- `test.yml` runs `nx affected -t test test-migrations --watch=false --browsers=ChromeHeadless --coverage`. `vitest run` stops on `--browsers` with `CACError: Unknown option`. `forwardAllArgs: false` keeps these flags away from Vitest; Jest targets still receive them.
- `ci.yml` and `release.yml` use `--configuration=ci`; the targets above define an empty `ci` configuration.
- No project defines `test-migrations`; Nx skips it.
- The factory limits Vitest to 2 `forks` workers. With Analog's default pool `vmThreads`, the `angular-accelerator` run did not finish within 30 minutes on a loaded machine; with `forks` it took under 15 minutes.

## Commands

```bash
# all tests of a lib (after the switch: npx nx test <lib>)
npx vitest run -c libs/<lib>/vitest.config.mts

# only some specs (part of the file name)
npx vitest run -c libs/<lib>/vitest.config.mts tooltip

# without coverage
npx vitest run -c libs/<lib>/vitest.config.mts --coverage.enabled=false

# lcov paths for Sonar
bash normalize-lcov.sh
```

## What the proof of concept ran

| Run                                                                                | Result                                                         |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `ngrx-accelerator`                                                                 | 11 files, 76 tests passed (Jest: 76)                           |
| `accelerator`                                                                      | 16 files, 122 tests passed (Jest: 122)                         |
| `build-utils` (includes the `jest.requireActual` conversion and the CJS case)      | 4 files, 68 tests passed (Jest: 68)                            |
| `ngrx-linter-rules`                                                                | 19 tests passed                                                |
| `ngrx-accelerator`, one spec converted, both runners (`dependsOn`, Jest exclusion) | 13 tests under Vitest, 63 under Jest                           |
| `ngrx-accelerator`, the switch as written above                                    | `nx test` with the CI flags: 76 tests passed; `nx lint` passed |
| `angular-linter-rules`                                                             | 226 tests passed                                               |
| `angular-accelerator` (happy-dom, `fakeAsync`, canvas, axe)                        | 106 files, 1674 tests, 1663 passed                             |
| `angular-utils` theme preset specs                                                 | 23 tests passed                                                |
| `react-webcomponents`                                                              | 5 tests passed                                                 |
| `react-remote-components`                                                          | partly: tests failed on arrow constructor mocks                |

The failures in `angular-accelerator` were arrow functions used with `new` (`dialog-content.component.spec.ts`), and timeouts on a heavily loaded machine; the files with timeouts passed when run again without coverage (570 of 570). The run also reported unhandled errors from `done` callbacks. The default `testTimeout` of 5000 ms is kept.

Not run: `angular-auth`, `angular-integration-interface`, `angular-remote-components`, `angular-standalone-shell`, `angular-testing`, `angular-webcomponents`, `integration-interface`, `ngrx-integration-interface`, `react-auth`, `react-integration-interface`, `react-utils`, `shell-auth`.

## Where this document overrides the migration issues

- **The spec file lists in the issues are incomplete.** Specs added after the issues were written are not listed. Before you start a lib, list its specs with `git ls-files libs/<lib> | grep -E '\.(spec|test)\.tsx?$'` and convert all of them that Jest runs. Do this before the switch, also for libs an issue calls "spec-less".
- "Same outputs as `test`": use `{workspaceRoot}/reports/<lib>` as shown above. The current `coverage/{projectRoot}` output does not match where the reports are written.
- "Add a `test-vitest` target": also add the `dependsOn`, the batch `include` and the Jest exclusion.
- "Remove Jest types": also keep `"target": "es2016"`.
