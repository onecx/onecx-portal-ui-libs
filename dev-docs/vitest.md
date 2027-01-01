# Vitest setup for the libs

> **Migration finished.** All libs run their tests under Vitest and Jest is removed from the repository (onecx/internal-tasks#1914). The migration steps and Jest comparisons below are a historical record; do not run them again.

This document records how the libs in this repository run their tests under Vitest. Follow it literally when you migrate a lib. Where an issue text and this document differ, this document applies (see [Where this document overrides the migration issues](#where-this-document-overrides-the-migration-issues)).

Statements marked **(not verified)** were not run. Everything else was run with Node 24, npm 11.21.3, Angular 22.2 and a proof of concept. The factory and the `ngrx-accelerator` migration from it are in the repository.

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

**A lib migration skips this section and [Shared files](#shared-files-workspace-root).** The packages, the four shared files and the `nx.json` entries are already in the repository (onecx/internal-tasks#1872). Do not run the install command below and do not create or change those files. Continue with [Migrating a lib](#migrating-a-lib).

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
- Do not add `@nx/vitest` or `vite-tsconfig-paths`. `@nx/vitest` 23.2.1 is already in `node_modules` as a dependency of `@nx/plugin`; its executor is not used.
- When the packages were added, `nx test ngrx-accelerator` and `nx test accelerator` passed under Jest (76 and 122 tests).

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
  '**/*.{spec-helpers,test-helpers}.ts',
  '**/filter-view-spec-support/**',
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

// A fixed, valid URL: the specs do not depend on where the module file lies.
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

// Analog compiles only the files of the lib's tsconfig.spec.json. A source file outside it that no spec
// imports fails to parse and drops out of coverage, so its `include` must list every source directory.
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
    // Every lib that uses this factory has specs: an `include` that matches nothing must fail.
    passWithNoTests: false,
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
  const options = {
    projectName: 'demo',
    projectRoot: resolve(import.meta.dirname, 'libs/demo'),
    environment: 'node' as const,
  }
  const config = createVitestConfig(options)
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

  it('excludes the spec-only helpers', () => {
    expect(coverage.exclude).toContain('**/*.{spec-helpers,test-helpers}.ts')
    expect(coverage.exclude).toContain('**/filter-view-spec-support/**')
  })

  it('excludes declaration files and generated code', () => {
    expect(coverage.exclude).toContain('**/*.d.ts')
    expect(coverage.exclude).toContain('**/generated/**')
  })

  it('runs the specs of src/lib unless an include list is given', () => {
    const include = ['src/**/*.spec.ts']
    expect(config.test?.include).toEqual(['src/lib/**/*.spec.ts'])
    expect(createVitestConfig({ ...options, include }).test?.include).toEqual(include)
  })

  it('fails when the include list matches no spec', () => {
    expect(config.test?.passWithNoTests).toBe(false)
  })

  it('writes coverage into reports/<project>/coverage', () => {
    expect(coverage.reportsDirectory).toBe(resolve(import.meta.dirname, 'reports/demo/coverage'))
  })

  it('writes all coverage formats', () => {
    expect(coverage.reporter).toEqual(['json', ['lcov', { projectRoot: '/' }], 'text', 'text-summary', 'html'])
  })

  it('writes the Sonar test execution report into reports/<project>', () => {
    const outputFile = resolve(import.meta.dirname, 'reports/demo/sonarqube_report.xml')
    expect(config.test?.reporters).toEqual([
      'default',
      ['vitest-sonar-reporter', { outputFile, onWritePath: expect.any(Function) }],
    ])
  })

  it('writes nothing into reports/ with sonar: false', () => {
    const test = createVitestConfig({ ...options, sonar: false }).test
    expect(test?.coverage).toMatchObject({ reportsDirectory: resolve(import.meta.dirname, 'coverage/libs/demo') })
    expect(test?.reporters).toEqual(['default'])
  })

  it('loads the env flags, the Angular setup and then the own setup files', () => {
    const setupFiles = ['own-setup.ts']
    const angular = createVitestConfig({ ...options, environment: 'happy-dom', angular: true, setupFiles })
    expect(angular.test?.setupFiles).toEqual([
      resolve(import.meta.dirname, 'vitest-setup-env-flags.ts'),
      resolve(import.meta.dirname, 'vitest-setup-angular.ts'),
      'own-setup.ts',
    ])
  })

  it('loads no shared setup file without Angular', () => {
    expect(createVitestConfig({ ...options, environment: 'happy-dom' }).test?.setupFiles).toEqual([])
  })
})
```

Run it with:

```bash
npx vitest run vitest-config-factory.spec.ts --globals
```

It must print `Tests  12 passed (12)`. No CI job runs this spec. The issue that adds the factory (#1872) runs this command and pastes the output into its PR, and so does every later PR that changes the factory.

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

| Lib                             | `environment` | `angular` | `strictTemplates` | Other options                                                                                                  |
| ------------------------------- | ------------- | --------- | ----------------- | -------------------------------------------------------------------------------------------------------------- |
| `accelerator`                   | `node`        | no        | no                |                                                                                                                |
| `angular-accelerator`           | `happy-dom`   | yes       | no                | own setup file                                                                                                 |
| `angular-auth`                  | `jsdom`       | yes       | yes               |                                                                                                                |
| `angular-integration-interface` | `jsdom`       | yes       | no                | own setup file                                                                                                 |
| `angular-linter-rules`          | `node`        | no        | no                | `include: ['src/**/*.spec.ts']`                                                                                |
| `angular-remote-components`     | `jsdom`       | yes       | no                | own setup file                                                                                                 |
| `angular-standalone-shell`      | `jsdom`       | yes       | yes               | `include: ['src/**/*.spec.ts']`                                                                                |
| `angular-testing`               | `happy-dom`   | yes       | yes               |                                                                                                                |
| `angular-utils`                 | `jsdom`       | yes       | yes               | `include`, see below                                                                                           |
| `angular-webcomponents`         | `jsdom`       | yes       | yes               | own setup file                                                                                                 |
| `build-utils`                   | `node`        | no        | no                |                                                                                                                |
| `integration-interface`         | `node`        | no        | no                |                                                                                                                |
| `ngrx-accelerator`              | `jsdom`       | yes       | yes               |                                                                                                                |
| `ngrx-integration-interface`    | `jsdom`       | yes       | yes               |                                                                                                                |
| `ngrx-linter-rules`             | `node`        | no        | no                | `include: ['src/**/*.spec.ts']`                                                                                |
| `react-auth`                    | `jsdom`       | no        | no                |                                                                                                                |
| `react-integration-interface`   | `jsdom`       | no        | no                | `include: ['src/lib/**/*.test.{ts,tsx}']`                                                                      |
| `react-remote-components`       | `jsdom`       | no        | no                | `include: ['src/lib/**/*.{spec,test}.{ts,tsx}']`                                                               |
| `react-utils`                   | `jsdom`       | no        | no                | `include: ['src/lib/**/*.{spec,test}.{ts,tsx}']`, ``setupFiles: [`${import.meta.dirname}/src/test-setup.ts`]`` |
| `react-webcomponents`           | `jsdom`       | no        | no                | `include: ['src/lib/**/*.{spec,test}.{ts,tsx}']`                                                               |
| `shell-auth`                    | `jsdom`       | yes       | yes               |                                                                                                                |

`react-webcomponents` has only a `.test.ts` file, which its Jest `testMatch` does not match, so Jest runs no test there today. The `include` above makes Vitest run it.

`sonar: false` is for libs without `sonar-project.properties`. The Sonar workflows start one scan per directory in `reports/`, so these libs must not write there.

Jest runs these files of `angular-utils` today:

```text
src/lib/**/*.spec.ts
guards/**/*.spec.ts
cdk/**/*.spec.ts
theme/optimus/src/preset/**/*.spec.ts
theme/optimus/src/utils/**/*.spec.ts
theme/optimus/src/services/theme-config.service.spec.ts
theme/optimus/src/services/theme-config.service.contrast-guard.spec.ts
```

The two specs `theme/optimus/src/services/custom-use-style.no-options.spec.ts` and `custom-use-style.service.spec.ts` are not run by any target today (they are not in the Jest `testMatch`). Under Vitest both pass (22 tests) after the changes in [Converting specs](#converting-specs). Convert them with the other specs, but add them to `include` only in [The switch](#the-switch-last-step-of-a-lib), even if an issue lists them earlier. In the switch, `include` is:

```ts
include: ['src/lib/**/*.spec.ts', 'guards/**/*.spec.ts', 'cdk/**/*.spec.ts', 'theme/**/*.spec.ts'],
```

### `libs/<lib>/tsconfig.spec.json` (libs with `angular: yes`)

Do this for every lib with `angular: yes`, before its first Vitest run. Analog compiles only the files of `tsconfig.spec.json`. A source file outside it that no spec imports cannot be parsed: Vitest prints `Excluding it from coverage`, still passes, and the file is missing from coverage.

This command prints the entries for the lib:

```bash
for d in src testing mocks guards cdk style theme scripts; do if [ -d "libs/<lib>/$d" ]; then echo "\"$d/**/*.ts\""; fi; done
```

Add every printed entry that is not there yet to `include` in `libs/<lib>/tsconfig.spec.json`. Keep the existing entries.

In `angular-utils`, the specs for `cdk`, `guards` and `theme` also need these entries: without them they fail with `Failed to resolve import "@oxc-project/runtime/helpers/decorate"`. Jest still passes with them (328 tests).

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

Only for the libs marked "own setup file", and for a lib that case 1 of the `BroadcastChannel` rule in this section applies to. Keep `src/test-setup.ts` unchanged while Jest still runs in the lib.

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

**`BroadcastChannel` rule.** Jest's `jsdom` environment has no `BroadcastChannel`, Vitest keeps the one of Node. The rule has two cases. Both apply also if the table does not mark the lib "own setup file".

**Case 1: setup file.** This case applies only if the lib is `angular-webcomponents`, or a Vitest run reports `InvalidStateError: BroadcastChannel is closed`. Do it for `angular-webcomponents` before its first Vitest run, and for every other lib as soon as a run reports the error. Lines that case 2 already added to specs stay. Then `libs/<lib>/src/vitest.setup.ts` must contain these three lines:

```ts
// Jest's jsdom environment has no BroadcastChannel, Vitest keeps the one of Node. With it, a delayed topic
// message is posted to a channel that `destroy()` already closed, which Vitest reports as an unhandled error.
Reflect.deleteProperty(globalThis, 'BroadcastChannel')
```

If `libs/<lib>/src/vitest.setup.ts` does not exist, create it with these three lines, then do the numbered steps 1, 2 and 3 below. If the file exists, do not overwrite it: add these three lines at its end, unless they are there already.

**Case 2: specs that replace `window.postMessage`.** Run this command after you converted specs. It prints the specs to change. It prints nothing if the setup file of the lib already has the line from case 1.

```bash
grep -qs "deleteProperty(globalThis, 'BroadcastChannel')" libs/<lib>/src/vitest.setup.ts || git grep -lE 'window\.postMessage *=' -- 'libs/<lib>/*.spec.ts' 'libs/<lib>/*.test.ts' 'libs/<lib>/*.test.tsx' | xargs -r grep -L 'BroadcastChannel'
```

In each printed spec, add these two lines after the end of the last `import` statement (the line with `from '...'` or `import '...'`). Do not create or change `vitest.setup.ts` for this case. Without the `Reflect.deleteProperty` line, the `Topic`s of the spec do not send their messages to the replaced `window.postMessage`, and tests fail with `expected [] to deeply equal [...]`.

```ts
// Vitest keeps Node's BroadcastChannel (Jest had none): with it, topics skip the replaced window.postMessage.
Reflect.deleteProperty(globalThis, 'BroadcastChannel')
```

For `angular-accelerator`, generate `libs/angular-accelerator/src/vitest.setup.ts` with:

```bash
sed 's/\bjest\.fn\b/vi.fn/g; s/Jest runtime/Vitest runtime/; /jest-preset-angular/d; /^setupZoneTestEnv/d' \
  libs/angular-accelerator/src/test-setup.ts > libs/angular-accelerator/src/vitest.setup.ts
```

`portal-dialog.service.spec.ts` imports `withDocumentUndefined` from `'../../test-setup'`. When you convert that spec, change the import to `'../../vitest.setup'`.

For each lib with an own setup file:

1. Add ``setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],`` to `vitest.config.mts`. If `vitest.config.mts` already has `setupFiles`, add `` `${import.meta.dirname}/src/vitest.setup.ts` `` to that list and keep the other entries.
2. Add `"src/vitest.setup.ts"` to `files` in `tsconfig.spec.json`. If there is no `files` key, create it.
3. Add `"src/vitest.setup.ts"` to `exclude` in `tsconfig.lib.json`.

## Migrating a lib

Do these steps before the first command of a migration:

1. Run `node -v`. If it does not print `v24.` and a number, stop and report it.
2. Run `npm -v`.
3. Install in the repository root. It must pass:
   - If step 2 printed `11.` and a number, run `npm ci`.
   - If step 2 printed anything else, run `npx --yes npm@11.21.3 ci`.
4. Both commands must list files. If one prints `No such file`, stop and report it:

   ```bash
   ls vitest-config-factory.ts vitest-config-factory.spec.ts vitest-setup-angular.ts vitest-setup-env-flags.ts
   ls node_modules/.bin/vitest
   ```

Then look at the title of your issue and follow the one row that matches it. In `batch <n> of <m>`, `<n>` and `<m>` are numbers.

| Title of the issue                                                                      | Do these sections, in this order                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| contains `batch 1 of <m>`                                                               | 1. [Before you change anything](#before-you-change-anything-in-a-lib). 2. [While Jest and Vitest both run](#while-jest-and-vitest-both-run-in-the-lib).                                                                                                                                                                                                                                                                                     |
| contains `batch <n> of <m>`, `<n>` is greater than 1 and smaller than `<m>`             | 1. [Check the baseline](#check-the-baseline-before-a-later-batch-and-before-the-switch). 2. [While Jest and Vitest both run](#while-jest-and-vitest-both-run-in-the-lib).                                                                                                                                                                                                                                                                   |
| contains `batch <n> of <m>`, `<n>` equals `<m>` (the title decides, not the issue text) | 1. [Check the baseline](#check-the-baseline-before-a-later-batch-and-before-the-switch). 2. [While Jest and Vitest both run](#while-jest-and-vitest-both-run-in-the-lib), for the specs the issue lists and for every file that this command prints (the specs still on Jest; for `build-utils` use `jest.config.cts`), plus the helper files of step 5 (the command is under this table). 3. [The switch](#the-switch-last-step-of-a-lib). |
| does not contain `batch`                                                                | 1. [Before you change anything](#before-you-change-anything-in-a-lib). 2. [The switch](#the-switch-last-step-of-a-lib). Never create a `test-vitest` target.                                                                                                                                                                                                                                                                                |

The command for the last batch (`<n>` equals `<m>`) prints the specs still on Jest. For `build-utils`, use `jest.config.cts`.

```bash
npx jest -c libs/<lib>/jest.config.ts --listTests | grep -E '\.(spec|test)\.tsx?$'
```

If the issue names several libs, do all sections of the row for one lib, then for the next lib.

The `batch 1 of <m>` row was run in onecx/onecx-portal-ui-libs#2079. In every batch, report in the PR description every step that did not work as written.

### Before you change anything in a lib

`react-webcomponents` skips this whole section: Jest runs no test there, so there is no baseline. In [The switch](#the-switch-last-step-of-a-lib), step 11 expects 1 file and 5 tests there, and you skip step 12.

Replace `<lib>` in every command. The results go into `libs/<lib>/jest-baseline.txt`. A lib migrated in batches commits this file with the first batch; later batches and the switch read it, and the switch deletes it. A lib migrated in one issue never commits it: step 13 of the switch deletes it before the commit. Run these steps only once per lib, while all its specs still run under Jest.

1. Run the tests. This must print `exit 0`. If it does not, stop:

   ```bash
   rm -rf reports/<lib> coverage/libs/<lib>
   npx nx test <lib> --skip-nx-cache --coverage --coverageReporters=lcov > /tmp/jest-<lib>.log 2>&1; echo "exit $?"
   ```

2. Write the number of spec files Jest runs (`JEST_FILES`) and the number of tests (`JEST_TESTS`). For `build-utils` the config is `jest.config.cts`:

   ```bash
   echo "JEST_FILES $(npx jest -c libs/<lib>/jest.config.ts --listTests | grep -cE '\.(spec|test)\.tsx?$')" > libs/<lib>/jest-baseline.txt
   echo "JEST_TESTS $(grep 'Tests:' /tmp/jest-<lib>.log | grep -oE '[0-9]+ total' | cut -d' ' -f1)" >> libs/<lib>/jest-baseline.txt
   ```

3. Append the uncovered lines per file:

   ```bash
   awk -F: '/^SF:/{f=$2; sub(/^.*libs\//,"libs/",f)} /^LF:/{lf=$2} /^LH:/{print f, lf-$2}' \
     $(find reports/<lib> coverage/libs/<lib> -name lcov.info 2>/dev/null) /dev/null | sort >> libs/<lib>/jest-baseline.txt
   ```

4. Check the file with `head -n 3 libs/<lib>/jest-baseline.txt`. It must look like this, with your own numbers:

   ```text
   JEST_FILES 11
   JEST_TESTS 76
   libs/ngrx-accelerator/src/lib/utils/effects/create-fragment-params-effect.ts 0
   ```

   If there is no number after `JEST_FILES` or `JEST_TESTS`, or that number is `0`, or there is no third line, delete the file and stop: something did not run or no `lcov.info` was written. A `0` at the end of the third or a later line is good: it means that file has no uncovered line.

### Check the baseline before a later batch and before the switch

Do this once at the start of every batch after the first, **before you change any file**. `main` may have gained or lost tests since the baseline was written.

0. This must print the two lines `JEST_FILES <number>` and `JEST_TESTS <number>`. If it prints `No such file`, stop and report it. Do not create the file:

   ```bash
   head -n 2 libs/<lib>/jest-baseline.txt
   ```

1. Run the tests:

   ```bash
   npx nx test <lib> --skip-nx-cache > /tmp/now-<lib>.log 2>&1; echo "exit $?"
   ```

   Follow the first of these three cases that matches what this command printed:
   1. It printed `exit 0`. Add the number in parentheses in Vitest's `Tests` line in `/tmp/now-<lib>.log` and the number before `total` in Jest's `Tests:` line (if Jest prints `No tests found`, Jest's number is 0). This is `NOW_TESTS`.
   2. It did not print `exit 0`, and this command prints at least one line:

      ```bash
      grep -E 'Exceeded timeout of|Test timed out in|Hook timed out in' /tmp/now-<lib>.log
      ```

      Run both runners again with longer timeouts. Do not pass these options to `nx test`: it does not forward them to Vitest. For `build-utils` the Jest config is `jest.config.cts`:

      ```bash
      npx jest -c libs/<lib>/jest.config.ts --passWithNoTests --testTimeout=90000 > /tmp/now-jest-<lib>.log 2>&1; echo "jest exit $?"
      npx vitest run -c libs/<lib>/vitest.config.mts --testTimeout=90000 --hookTimeout=90000 > /tmp/now-vitest-<lib>.log 2>&1; echo "vitest exit $?"
      ```

      If they print `jest exit 0` and `vitest exit 0`, add the two test numbers in these two logs as in case 1. This is `NOW_TESTS`. If not, run `tail -n 30 /tmp/now-jest-<lib>.log /tmp/now-vitest-<lib>.log`, then stop and report the printed lines.

   3. Every other result: run `tail -n 30 /tmp/now-<lib>.log`, then stop and report the printed lines.

2. Count the spec files both runners run now, and add the two numbers. This is `NOW_FILES`. For `build-utils` the Jest config is `jest.config.cts`:

   ```bash
   npx jest -c libs/<lib>/jest.config.ts --listTests | grep -cE '\.(spec|test)\.tsx?$'
   npx vitest list -c libs/<lib>/vitest.config.mts --filesOnly | grep -cE '\.(spec|test)\.tsx?$'
   ```

3. If `NOW_TESTS` equals `JEST_TESTS` and `NOW_FILES` equals `JEST_FILES`, continue with your batch or switch.
4. If one differs, run the tests at the commit that last changed the baseline, in a second worktree. Do not count test lines with `git diff` or `grep`: one `it.each` line runs several tests. Run these commands in the repository root:

   ```bash
   git log --oneline "$(git log -1 --format=%H -- libs/<lib>/jest-baseline.txt)"..HEAD -- libs/<lib>
   rm -f /tmp/base-<lib>.log /tmp/base-ci-<lib>.log
   git worktree add --detach /tmp/base-<lib> "$(git log -1 --format=%H -- libs/<lib>/jest-baseline.txt)" && (cd /tmp/base-<lib> && npx --yes npm@11.21.3 ci > /tmp/base-ci-<lib>.log 2>&1 && npx nx test <lib> --skip-nx-cache > /tmp/base-<lib>.log 2>&1); echo "exit $?"
   ```

   Follow the first of these five cases that matches what the last command printed:
   1. It printed `fatal:`. The worktree was not created. Stop and report that line. Do not run `git worktree remove`.
   2. It printed `exit 0`. Add the two test numbers in `/tmp/base-<lib>.log` as in step 1. This is `BASE_TESTS`. Then go to "Compare" below.
   3. It did not print `exit 0`, and this command prints `No such file`:

      ```bash
      ls /tmp/base-<lib>.log
      ```

      `npm ci` failed. Run `tail -n 30 /tmp/base-ci-<lib>.log`, then `git worktree remove --force /tmp/base-<lib>`, then stop and report the printed lines.

   4. It did not print `exit 0`, and this command prints at least one line:

      ```bash
      grep -E 'Exceeded timeout of|Test timed out in|Hook timed out in' /tmp/base-<lib>.log
      ```

      Run both runners again with longer timeouts. Do not pass these options to `nx test`: it does not forward them to Vitest. For `build-utils` the Jest config is `jest.config.cts`:

      ```bash
      (cd /tmp/base-<lib> && npx jest -c libs/<lib>/jest.config.ts --passWithNoTests --testTimeout=90000 > /tmp/base-jest-<lib>.log 2>&1); echo "jest exit $?"
      (cd /tmp/base-<lib> && npx vitest run -c libs/<lib>/vitest.config.mts --testTimeout=90000 --hookTimeout=90000 > /tmp/base-vitest-<lib>.log 2>&1); echo "vitest exit $?"
      ```

      If they print `jest exit 0` and `vitest exit 0`, add the two test numbers in these two logs as in step 1. This is `BASE_TESTS`. Then go to "Compare" below. If not, run `tail -n 30 /tmp/base-jest-<lib>.log /tmp/base-vitest-<lib>.log`, then `git worktree remove --force /tmp/base-<lib>`, then stop and report the printed lines.

   5. Every other result: run `tail -n 30 /tmp/base-ci-<lib>.log /tmp/base-<lib>.log`, then `git worktree remove --force /tmp/base-<lib>`, then stop and report the printed lines.

   **Compare.** Run `git worktree remove --force /tmp/base-<lib>`. If `BASE_TESTS` does not equal `JEST_TESTS`, stop and report `JEST_TESTS`, `BASE_TESTS` and `NOW_TESTS`. If `NOW_TESTS` is lower than `BASE_TESTS`, tests were lost on `main`: stop and report `NOW_TESTS` and `BASE_TESTS`. Otherwise do step 5.

5. Do this step only after step 4. Run these two commands. The first prints the number of added spec files, the second the number of removed spec files. A printed `0` is not an error:

   ```bash
   git diff --no-renames --name-only --diff-filter=A "$(git log -1 --format=%H -- libs/<lib>/jest-baseline.txt)"..HEAD -- 'libs/<lib>/*.spec.ts' 'libs/<lib>/*.test.ts' 'libs/<lib>/*.spec.tsx' 'libs/<lib>/*.test.tsx' | grep -c .
   git diff --no-renames --name-only --diff-filter=D "$(git log -1 --format=%H -- libs/<lib>/jest-baseline.txt)"..HEAD -- 'libs/<lib>/*.spec.ts' 'libs/<lib>/*.test.ts' 'libs/<lib>/*.spec.tsx' 'libs/<lib>/*.test.tsx' | grep -c .
   ```

   The first number minus the second number must equal `NOW_FILES` minus `JEST_FILES`. If it does not, stop and report all four numbers. If it does, replace the two numbers in the first two lines of `jest-baseline.txt` with `NOW_FILES` and `NOW_TESTS`, leave all other lines, and write in the PR description the commits that `git log` printed and the numbers `NOW_TESTS` and `BASE_TESTS`.

### Parse gate (libs with `angular: yes`)

Run this where a step tells you to:

```bash
npx vitest run -c libs/<lib>/vitest.config.mts > /tmp/parse-<lib>.log 2>&1; echo "exit $?"
grep -c 'Excluding it from coverage' /tmp/parse-<lib>.log
```

It must print `exit 0` and then `0`. (`grep -c` ends with exit code 1 when it prints `0`; that is the pass.) A `0` does not count without `exit 0`: Vitest writes no coverage report when a test fails.

- If it does not print `exit 0`, do not commit. Run `grep -E 'Test timed out in|Hook timed out in' /tmp/parse-<lib>.log`.
  - If it prints nothing, fix the failing tests and run the gate again.
  - If it prints at least one line, run these two commands. Type the two timeout options on the command line only; do not change `vitest.config.mts`:

    ```bash
    npx vitest run -c libs/<lib>/vitest.config.mts --testTimeout=90000 --hookTimeout=90000 > /tmp/parse-<lib>.log 2>&1; echo "exit $?"
    grep -c 'Excluding it from coverage' /tmp/parse-<lib>.log
    ```

    The result of these two commands replaces the result of the first run. If they print `exit 0` and then `0`, the gate passed. If they print `exit 0` and then a number that is not `0`, follow the bullet "If the second number is not `0`" below. If they do not print `exit 0`, do not commit and run `grep -E 'Test timed out in|Hook timed out in' /tmp/parse-<lib>.log` again: if it prints at least one line, stop and report the printed lines; if it prints nothing, fix the failing tests and run the gate again.
- If the second number is not `0`, do not commit. `grep -B3 'Excluding it from coverage' /tmp/parse-<lib>.log` shows the files. Add the missing entries as in [`tsconfig.spec.json`](#libslibtsconfigspecjson-libs-with-angular-yes) and run the gate again. If all entries are there already, stop and report the files.

Do not change coverage settings and do not delete files to reach `0`.

### While Jest and Vitest both run in the lib

If `libs/<lib>/vitest.config.mts` does not exist, first do steps 1, 2 and 4 of the "do these things first" list at the start of [The switch](#the-switch-last-step-of-a-lib). Do not do The switch itself.

In every batch, next convert the spec files your issue lists, as described in [Converting specs](#converting-specs). In the last batch (`<n>` equals `<m>`), convert the files that the table in [Migrating a lib](#migrating-a-lib) names for it. In the steps below, "converted specs" means these files.

1. In `vitest.config.mts`, set `include` to the list of converted spec files (one path per file, relative to the lib folder, no `*`). Add each batch's files to it. Without this, Vitest runs unconverted specs and fails.
2. If `project.json` has no target `test-vitest`, add it and make `test` depend on it. CI runs only `test`, so without `dependsOn` no CI job runs the converted specs.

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

   Replace `accelerator` with `<lib>` (two places). For a lib with `sonar: false`, the output is `{workspaceRoot}/coverage/libs/<lib>`. Add `"dependsOn": ["test-vitest"],` to the existing `test` target.

3. In `jest.config.ts` (`build-utils`: `jest.config.cts`), exclude the converted specs. If `testPathIgnorePatterns` already exists, add this batch's specs to its list; do not add a second `testPathIgnorePatterns`. Otherwise put this line after `...createReportsConfig(...)` and list every converted spec:

   ```ts
   testPathIgnorePatterns: ['/node_modules/', '<rootDir>/src/lib/declarations.spec.ts'],
   ```

4. Do not change the `types` in `tsconfig.spec.json` yet. Until the switch, an editor, and `tsc` without the `--types` option of step 8, report `Cannot find name 'vi'` in a converted spec. This is expected: do not add an import for `vi`.
5. A helper file that uses `jest.` must be converted in the same batch as all specs that import it. This command prints these helpers. If it prints nothing, skip the rest of this step:

   ```bash
   git grep -lwE 'jest' -- 'libs/<lib>/*.spec-setup.ts' 'libs/<lib>/*.spec-helpers.ts' 'libs/<lib>/*.test-helpers.ts' 'libs/<lib>/*spec-support/*.ts'
   ```

   For every printed helper, run the command in [Find the specs that import a helper](#find-the-specs-that-import-a-helper). It prints the specs that import the helper, directly or through other files. If it prints `NO SPEC`, stop and report the helper.

   The command prints paths that start with `libs/<lib>/`, the same form as the spec list of your issue: compare with that list as printed. `include` in `vitest.config.mts` lists paths without `libs/<lib>/` (they start with `src/`): to compare with `include`, first remove `libs/<lib>/` from the start of the printed path. If no printed line is one of your converted specs, do nothing for this helper. If at least one printed line is one of your converted specs, convert the helper and every printed spec that is not in `include` of `vitest.config.mts` in this batch, also specs that your issue does not list. Now add each of these specs to `include` (step 1) and to `testPathIgnorePatterns` (step 3), but do not add the helper to either; from here on, these specs and the helper are converted specs too. Name the specs that your issue does not list in the PR description. If this step added a spec, run the commands of [S8754: two tests with the same title](#s8754-two-tests-with-the-same-title) again with all converted specs of your batch as `<converted files>`.

   When you convert a helper file in a folder whose name ends in `-spec-support` and the file name does not end in `.spec-setup.ts`, also rename it with `git mv` from `<name>.ts` to `<name>.spec-setup.ts`, and rename the other `.ts` files of that folder in the same way. CI's `sonar.coverage.exclusions` lists `spec-setup` files, not these folders: without the rename, the changed lines count as uncovered new code. Then change the imports of the renamed files. This command must print nothing:

   ```bash
   git ls-files 'libs/<lib>/*-spec-support/*.ts' | grep -v '\.spec-setup\.ts$'
   ```

   When you convert a helper file whose name ends in `.spec-helpers.ts`, also rename it with `git mv` to the same name ending in `.spec-setup.ts` (CI's `sonar.coverage.exclusions` lists `spec-setup` files, not `spec-helpers` files). Then replace `.spec-helpers` with `.spec-setup` in every line this command prints (imports, `tsconfig*.json`, `eslint.config.mjs`), and run the command again. It must print nothing:

   ```bash
   git grep -n '\.spec-helpers' -- 'libs/<lib>' ':!*jest-baseline.txt'
   ```

6. Format all files you changed or created. The commit hook rejects unformatted files, also for lines you did not change, so reformatted lines in the diff are expected:

   ```bash
   { git diff --name-only --diff-filter=d HEAD; git ls-files --others --exclude-standard; } | xargs npx prettier --write --ignore-unknown
   ```

   Then run `npx nx lint <lib>`. It must pass. Fix every reported error in the files you changed; do not disable a rule or add `eslint-disable`. If an error is in a file you did not change, stop and report it; the only exception is `@nx/dependency-checks` reporting that `vitest` is missing, which you handle as step 10 of [The switch](#the-switch-last-step-of-a-lib) says for that error.

7. Test count gate. All of it is mandatory:
   - This command must print the number of entries in `include`:

     ```bash
     npx vitest list -c libs/<lib>/vitest.config.mts --filesOnly | grep -cE '\.(spec|test)\.tsx?$'
     ```

   - Run the tests:

     ```bash
     npx nx test <lib> --skip-nx-cache > /tmp/gate-<lib>.log 2>&1; echo "exit $?"
     ```

     Follow the first of these three cases that matches what this command printed:
     1. It printed `exit 0`. The number in parentheses in Vitest's `Tests` line in `/tmp/gate-<lib>.log` plus the number before `total` in Jest's `Tests:` line (0 if Jest prints `No tests found`) must equal `JEST_TESTS` (second line of `libs/<lib>/jest-baseline.txt`).
     2. It did not print `exit 0`, and this command prints at least one line:

        ```bash
        grep -E 'Exceeded timeout of|Test timed out in|Hook timed out in' /tmp/gate-<lib>.log
        ```

        Run both runners again with longer timeouts. For `build-utils` the Jest config is `jest.config.cts`:

        ```bash
        npx jest -c libs/<lib>/jest.config.ts --passWithNoTests --testTimeout=90000 > /tmp/gate-jest-<lib>.log 2>&1; echo "jest exit $?"
        npx vitest run -c libs/<lib>/vitest.config.mts --testTimeout=90000 --hookTimeout=90000 > /tmp/gate-vitest-<lib>.log 2>&1; echo "vitest exit $?"
        ```

        If they print `jest exit 0` and `vitest exit 0`, add the two test numbers in these two logs as in case 1. The sum must equal `JEST_TESTS`. If they do not, do not commit.

     3. Every other result: do not commit. `tail -n 30 /tmp/gate-<lib>.log` shows the failure.

   - In a lib with `angular: yes`, the [parse gate](#parse-gate-libs-with-angular-yes) must pass.

   If a number differs, do not commit: find the spec that is missing or runs twice. Never change `JEST_TESTS` here; the only place it may change is step 5 of [Check the baseline](#check-the-baseline-before-a-later-batch-and-before-the-switch), before you change any file. Never delete or skip a test to make the numbers match.

8. Only in `accelerator`, `angular-linter-rules`, `build-utils`, `integration-interface`, `ngrx-linter-rules`, `react-auth`, `react-integration-interface`, `react-remote-components`, `react-utils` and `shell-auth`: Jest type-checks the specs there, Vitest does not. This command must print nothing:

   ```bash
   npx tsc -p libs/<lib>/tsconfig.spec.json --noEmit --types vitest/globals,jest,node
   ```

   If it prints an error, fix it in the spec without changing what the test does (for an error code (`TS…`) that a row or rule in [Converting specs](#converting-specs) names, do what that row or rule says), then do steps 6 and 7 again and run this command again. Do not commit while it prints anything. In every other lib, skip this step.

While both run, `test` runs Vitest first and Jest second. Both write `reports/<lib>/`, so Jest's files win and Sonar sees only the specs that are still on Jest. The Sonar coverage of the lib drops until the switch. Vitest does not type-check specs (see step 8 above and step 9 of [The switch](#the-switch-last-step-of-a-lib)).

### Find the specs that import a helper

Run this command in the repository root. Replace `<lib>`, and replace `<helper>` with the file name of the helper without `.ts`, for example `keycloak-auth.spec-setup`:

```bash
python3 -I - <lib> <helper> <<'EOF'
import re, subprocess, sys
lib, queue = sys.argv[1], [sys.argv[2]]
seen, specs = set(), set()
while queue:
    name = queue.pop()
    if name in seen:
        continue
    seen.add(name)
    command = ['git', 'grep', '-lE', '/%s[\'"]' % re.escape(name), '--', 'libs/%s/*.ts' % lib, 'libs/%s/*.tsx' % lib]
    for path in subprocess.run(command, capture_output=True, text=True).stdout.split():
        if re.search(r'\.(spec|test)\.tsx?$', path):
            specs.add(path)
        else:
            queue.append(re.sub(r'\.tsx?$', '', path.rsplit('/', 1)[1]))
print('\n'.join(sorted(specs)) or 'NO SPEC')
EOF
```

### The switch (last step of a lib)

If the title of your issue does not contain `batch`, do these things first; otherwise skip to the steps that follow this list:

1. Create `libs/<lib>/vitest.config.mts` as shown in [`libs/<lib>/vitest.config.mts`](#libslibvitestconfigmts).
2. Only if the table says "own setup file": create `libs/<lib>/src/vitest.setup.ts` as shown in [Own setup file](#own-setup-file-libslibsrcvitestsetupts) (for `angular-webcomponents`: the three lines of case 1 of the `BroadcastChannel` rule), then do the numbered steps 1, 2 and 3 of that section (`setupFiles` in `vitest.config.mts`, `files` in `tsconfig.spec.json`, `exclude` in `tsconfig.lib.json`).
3. Convert, as described in [Converting specs](#converting-specs), every file the command prints, and every helper that the first command in step 5 of [While Jest and Vitest both run](#while-jest-and-vitest-both-run-in-the-lib) prints. In an issue whose title does not contain `batch`, every file that the command prints is a converted spec. Use the command, not the file list of the issue:

   ```bash
   git ls-files libs/<lib> | grep -E '\.(spec|test)\.tsx?$'
   ```

4. Only for a lib with `angular: yes`: add the source directories to `include` in `libs/<lib>/tsconfig.spec.json`, as described in [`tsconfig.spec.json`](#libslibtsconfigspecjson-libs-with-angular-yes).

Then do these steps:

1. Replace the `test` target with this one, delete `test-vitest` and `dependsOn` if they exist:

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

   Replace `ngrx-accelerator` with `<lib>` (two places). For a lib with `sonar: false`, the output is `{workspaceRoot}/coverage/libs/<lib>`.

2. In `vitest.config.mts`, use the `include` from the table (`angular-utils`: the switch `include` above). If the table gives none, remove `include`.
3. Delete `jest.config.ts` (`build-utils`: `jest.config.cts`), `src/test-setup.ts` (not in `react-utils`) and `src/test-env-flags.ts`, where they exist.
4. Only for `angular-utils`, in its sub-folders:
   - Delete `cdk/jest.config.ts`, `style/jest.config.ts` and `theme/optimus/jest.config.ts`.
   - In each of `cdk`, `guards`, `style` and `theme/optimus`: delete `src/test-setup.ts` and `tsconfig.spec.json`, and remove `{ "path": "./tsconfig.spec.json" }` from `references` in that folder's `tsconfig.json`.
5. In every `tsconfig*.json` and `eslint.config.mjs` of the lib, remove the entries that name `jest.config.ts`, `jest.config.cts`, `src/test-setup.ts` (or `**/test-setup.ts`) or `src/test-env-flags.ts`. This covers `files`, `include`, `exclude` and `ignoredFiles`. If you removed the last entry from `files` in `tsconfig.spec.json`, delete the `files` key there. Do not change a `"files": []` that was already empty before this step (for example in `tsconfig.json`). If `ignoredFiles` in `eslint.config.mjs` becomes empty, keep `ignoredFiles: []`. If `exclude` in a `tsconfig*.json` becomes empty, keep `"exclude": []` and do not delete the key. (`react-utils` keeps its `src/test-setup.ts`.)
6. Remove the Jest types:
   - In `tsconfig.spec.json`, replace `"jest"` with `"vitest/globals"` in `types`. Keep the existing `target` value (most Angular libs have `es2016`; `angular-auth` and `shell-auth` have `es2022`).
   - `angular-accelerator/tsconfig.lib.json`: remove `"jest"` from `types` and add `"**/filter-view-spec-support/**"` to `exclude` (without the exclude, `tsc` reports `Cannot find name`).
   - `angular-testing/tsconfig.json`: remove `"jest"` from `types`. Do not add `vitest/globals` there.

   Result of `tsconfig.spec.json` for `ngrx-accelerator`:

   ```json
   {
     "extends": "./tsconfig.json",
     "compilerOptions": {
       "outDir": "../../dist/out-tsc",
       "target": "es2016",
       "types": ["vitest/globals", "node"],
       "isolatedModules": true
     },
     "include": ["src/**/*.test.ts", "src/**/*.spec.ts", "src/**/*.d.ts", "src/**/*.ts"]
   }
   ```

7. Both commands must print nothing:

   ```bash
   git grep -nE 'jest|test-setup\.ts|test-env-flags' -- 'libs/<lib>/*tsconfig*.json' 'libs/<lib>/*.mjs' 'libs/<lib>/*project.json'
   find libs/<lib> \( -name 'jest.config.*' -o -name test-setup.ts -o -name test-env-flags.ts \) -not -path 'libs/react-utils/src/test-setup.ts'
   ```

   Files outside the lib can name a deleted file. This command must print nothing:

   ```bash
   git grep -nE 'libs/<lib>/(jest\.config|src/test-setup|src/test-env-flags)' -- . ':!dev-docs/vitest.md'
   ```

   In each printed line, replace `libs/<lib>/src/test-env-flags.ts` with `vitest-setup-env-flags.ts`. If a printed line names another of these files, stop and report it. After you changed a line, run the command again.

8. Do not change `sonar-project.properties` in a lib migration (see [CI and Sonar](#ci-and-sonar)).
9. Only in `accelerator`, `angular-linter-rules`, `build-utils`, `integration-interface`, `ngrx-linter-rules`, `react-auth`, `react-integration-interface`, `react-remote-components`, `react-utils` and `shell-auth`: Jest type-checks the specs there, Vitest does not. This command must print nothing:

   ```bash
   npx tsc -p libs/<lib>/tsconfig.spec.json --noEmit
   ```

   Fix each error in the spec without changing what the test does. For an error code (`TS…`) that a row or rule in [Converting specs](#converting-specs) names, do what that row or rule says. Then run the command again. Do not continue while it prints anything.

   In every other lib, skip this step. Do not fix type errors that an editor or `tsc` shows in its specs: neither Jest nor Vitest checks them there.

10. Format all files you changed or created. The commit hook rejects unformatted files, for example a list that became shorter in step 5:

    ```bash
    { git diff --name-only --diff-filter=d HEAD; git ls-files --others --exclude-standard; } | xargs npx prettier --write --ignore-unknown
    ```

    Then run `npx nx lint <lib>`. It must pass. Fix every reported error in the files you changed; do not disable a rule or add `eslint-disable`. If an error is in a file you did not change, stop and report it; the only exception is `@nx/dependency-checks` reporting that `vitest` is missing.

    For that error, run this command:

    ```bash
    git grep -l "from 'vitest'" -- 'libs/<lib>/src' ':!*.spec.ts' ':!*.test.ts' ':!*.spec.tsx' ':!*.test.tsx' ':!*/vitest.setup.ts'
    ```

    If this `git grep` command prints nothing, stop and report the lint error.

    Put all printed paths into the one `ignoredFiles` array of `@nx/dependency-checks` in the lib's `eslint.config.mjs`, and keep the entries that are there. If the rule there is only `'error'`, replace `'error'` with `['error', { ignoredFiles: ['<printed path 1>', '<printed path 2>'] }]`, with one entry per printed path. Run the lint command again.

    Then build the lib. This must pass; for a lib without a `build` target it runs nothing:

    ```bash
    npx nx run-many -t build -p <lib> --skip-nx-cache
    git checkout -- 'libs/*/assets/tailwind.css'
    ```

    The second command undoes the CSS files that a build rewrites. If it prints `did not match any file(s)`, ignore that.

11. Test count gate. All of it is mandatory:
    - This command must print `JEST_FILES` (first line of `libs/<lib>/jest-baseline.txt`; `JEST_TESTS` is the second line):

      ```bash
      npx vitest list -c libs/<lib>/vitest.config.mts --filesOnly | grep -cE '\.(spec|test)\.tsx?$'
      ```

    - Run `rm -rf reports/<lib> coverage/libs/<lib> && npx nx test <lib> --skip-nx-cache; echo "exit $?"`. It must print `exit 0`, and the `Tests` line must not contain `failed`. If it does not, do not commit: fix the failing spec as described in [Converting specs](#converting-specs) and run again. The number in parentheses in the `Tests` line must equal `JEST_TESTS`. The warnings about `configLoader: 'native'` and `transformWithEsbuild` are not errors.
    - In a lib with `angular: yes`, the [parse gate](#parse-gate-libs-with-angular-yes) must pass.
    - Two libs have other expected numbers. `angular-utils`: `JEST_FILES` + 2 files and `JEST_TESTS` + 22 tests (the `custom-use-style` specs). `react-webcomponents`: 1 file and 5 tests.

    If a number differs, do not commit: find the spec that is missing. Never delete or skip a test to make the numbers match.

12. Compare the coverage with the baseline (`react-webcomponents` skips this step):

    ```bash
    awk -F: '/^SF:/{f=$2; sub(/^.*libs\//,"libs/",f)} /^LF:/{lf=$2} /^LH:/{print f, lf-$2}' \
      $(find reports/<lib> coverage/libs/<lib> -name lcov.info 2>/dev/null) /dev/null | sort > /tmp/vitest-<lib>.txt
    awk 'NR==FNR{if ($1 ~ /^libs\//) j[$1]=$2; next} {v[$1]=$2} END{for (f in j) if (!(f in v)) print "MISSING", f; else if (v[f]+0>j[f]+0) print "MORE-UNCOVERED", f, "jest=" j[f], "vitest=" v[f]}' \
      libs/<lib>/jest-baseline.txt /tmp/vitest-<lib>.txt
    ```

    Write every printed line into the PR description; if the command prints nothing, write that no file has more uncovered lines than under Jest. For each `MISSING <path>` line whose path ends in `.spec-helpers.ts`, run `ls <path>` with `.spec-helpers.ts` replaced by `.spec-setup.ts`. If `ls` prints the file, that line is expected: continue. A `MISSING <path>` line is also expected if `<path>` ends in `.setup.ts`, `.spec-setup.ts` or `.assertions.ts`, or contains `/filter-view-spec-support/` (the factory leaves these test support files out of coverage): continue. For every other `MISSING` line, stop and report it. Do not change source files or coverage settings to make lines disappear. If `awk` prints `cannot open`, stop and report it. Never create `jest-baseline.txt` again from the current Jest run: after the first batch Jest no longer runs all specs.

13. Delete the baseline. The `find` command must print nothing afterwards:

    ```bash
    rm -f libs/<lib>/jest-baseline.txt
    find libs/<lib> -name jest-baseline.txt
    ```

## Converting specs

Do not change test names, test logic or the number of tests, except where this section says so.

| Jest                                                                                                                                                                                                                            | Vitest                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jest.fn`, `jest.spyOn`, `jest.mocked`, `jest.clearAllMocks`, `jest.resetAllMocks`, `jest.restoreAllMocks`, `jest.resetModules`, `jest.useFakeTimers`, `jest.useRealTimers`, `jest.advanceTimersByTime`                         | the same name on `vi`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `jest.Mock`, `jest.Mocked`, `jest.SpyInstance`                                                                                                                                                                                  | `Mock`, `MockedObject`, `MockInstance`, with `import type { ... } from 'vitest'`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `jest.setTimeout(60000)`                                                                                                                                                                                                        | `vi.setConfig({ testTimeout: 60000, hookTimeout: 60000 })` (both keys, with the number of the Jest call: `jest.setTimeout` also covers `beforeEach` and the other hooks)                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `jest.mock(path, factory)`                                                                                                                                                                                                      | `vi.mock(path, factory)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `jest.doMock(path, factory)`                                                                                                                                                                                                    | `vi.doMock(path, factory)`, then load the module with `await import(...)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `jest.dontMock(path)`                                                                                                                                                                                                           | `vi.doUnmock(path)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `mockImplementation()` without an argument                                                                                                                                                                                      | `mockImplementation(() => undefined)` (else Vitest runs the original, for example it prints; `() => {}` fails lint with `no-empty-function`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `expect(x.length).toBe(n)` or `.toEqual(n)` in a converted spec (find them with `grep -nF -e '.length).toBe(' -e '.length).toEqual(' <converted files>`)                                                                        | `expect(x).toHaveLength(n)` (SonarCloud rule S5906 fails the quality gate otherwise)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `jest.runAllTimers()`                                                                                                                                                                                                           | `vi.runAllTimers()`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `await jest.advanceTimersByTimeAsync(ms)`                                                                                                                                                                                       | `await vi.advanceTimersByTimeAsync(ms)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `jest.MockedFunction<typeof f>`                                                                                                                                                                                                 | `MockedFunction<typeof f>`, with `import type { MockedFunction } from 'vitest'`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `jest.fn()` passed where a function type is expected (`tsc` reports `Mock<Procedure \| Constructable>`)                                                                                                                         | give it the type, for example `vi.fn<(value: string) => void>()`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `jest.fn(function ...)` or `.mock.instances.forEach((m) => ...)`, when `tsc` reports `'this' implicitly has type 'any'` or `'m' is of type 'unknown'`                                                                           | add `this: any` as the first parameter of the `function` and `: any` after each other parameter, also after `m`: `vi.fn(function name(this: any, a: any) { ... })`, `myMock.mock.instances.forEach((m: any) => ...)`. Keep all names and the function body                                                                                                                                                                                                                                                                                                                                                                       |
| `jest.requireActual(x)` inside a factory                                                                                                                                                                                        | make the factory `async` and use `await vi.importActual<typeof import(x)>(x)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `jest.requireActual(x)` outside a factory, inside a test                                                                                                                                                                        | make the test `async` and use `await vi.importActual<typeof import(x)>(x)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `jest.requireActual(x)` in a `describe` block, outside every test and hook, in every lib except `build-utils`, `angular-linter-rules`, `ngrx-linter-rules` and `react-utils`                                                    | write `const xActual = await vi.importActual<typeof import(x)>(x)` after the imports, outside every `describe`; use `xActual` in the `describe` block                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `jest.requireActual(x)` in a `describe` block, outside every test and hook, in `build-utils`, `angular-linter-rules`, `ngrx-linter-rules` or `react-utils` (`tsc` reports `TS1378` for an `await` outside every function there) | make that `describe` callback `async` and write `const xActual = await vi.importActual<typeof import(x)>(x)` as its first line; use `xActual` in the `describe` block                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| a factory that returns a function or class as the module                                                                                                                                                                        | return `{ default: value }` **(not verified)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `jest.requireMock(x)`, or `require(x)` of a path that the spec passes to `jest.mock`                                                                                                                                            | `import * as xMock from x` at the top, then use `xMock`; wrap a mocked export in `vi.mocked(...)` before calling mock methods on it, for example `vi.mocked(xMock.f).mockReturnValue(v)`; exceptions: the two rules under this table                                                                                                                                                                                                                                                                                                                                                                                             |
| when `tsc` reports `TS2339` (`Property '<name>' does not exist`) for a name that only the factory returns                                                                                                                       | in the statement `tsc` points to, replace only `xMock` with `(xMock as typeof xMock & { <name>: <type> })` and keep the rest of the statement. `<type>` is `Mock` for a `vi.fn()`, and `{ <key1>: Mock; <key2>: Mock }` for an object of `vi.fn()`, with every key of that object. If the value in the factory is a variable name, use the value assigned to that variable inside the factory. For any other value, stop and report it. Add one `<name>: <type>` entry for each name `tsc` reports. Import `Mock` with `import type { Mock } from 'vitest'`, or add `Mock` to an existing import from `vitest`. Do not use `any` |
| `jest.isolateModules(() => require('./a'))`                                                                                                                                                                                     | make the test `async`: `vi.resetModules()`, then `await import('./a')`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `let x!: T` that only `jest.isolateModules` assigns                                                                                                                                                                             | `const x: T = (await import('./a')).x` (`let` fails lint with `prefer-const`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `require('./a')` inside a test or hook, of a TypeScript file that the spec does not pass to `jest.mock`                                                                                                                         | make the test or hook `async` and use `await import('./a')` (`require` fails with `Cannot find module`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `require('./a') as typeof import('./a')` outside every test and hook, of a TypeScript file not passed to `jest.mock`                                                                                                            | replace it with `await import('./a')` (without the `as` part); keep the left side of the `=`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `it('...', (done) => ...)`                                                                                                                                                                                                      | see [`done` callbacks](#done-callbacks)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `jest.fn(() => x)` or `mockImplementation(() => x)` that is called with `new`                                                                                                                                                   | use `function () { return x }` (an arrow fails with `is not a constructor`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `@jest-environment node` / `jsdom` comment                                                                                                                                                                                      | `@vitest-environment node` / `jsdom`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `%p` in an `it.each`, `test.each` or `describe.each` title (find it with `grep -nF '%p' <converted files>`)                                                                                                                     | see the `%p` rule under this table                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `import 'jest-canvas-mock'`                                                                                                                                                                                                     | `import 'vitest-canvas-mock'`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

The `%p` rule: Vitest prints `%p` literally, so all tests of that call get the same title. It applies to `it.each`, `test.each` and `describe.each`. Follow the first of these three cases that matches the values that `%p` prints:

1. Every value is a plain string or a finite number (not `NaN`, `Infinity` or `-Infinity`): replace `%p` with `%j`.
2. Every entry is a single class (not an array): write each entry as `[title, value]`, where `title` is the whole old title with `%p` replaced by `[Function <class name>]`. Write `'%s'` as the whole title of the call and add `_title` as the first parameter of the callback (of the test for `it.each` and `test.each`, of the `describe` callback for `describe.each`).
3. Anything else (for example a boolean, `null`, `undefined`, an object or an array): stop and report it.

Two rules add to the `require(x)` row of a mocked path (the row that starts with `jest.requireMock(x)`):

- If the spec casts the result of `jest.requireMock(x)` or `require(x)`, for example `require(x) as { f: jest.Mock }`, write `xMock as unknown as <type>` in its place and do not use `vi.mocked`. `<type>` is the spec's own cast type, with each `jest.` type replaced as the `jest.Mock`, `jest.Mocked`, `jest.SpyInstance` row of the table says (a `jest.MockedFunction` as its own row says).
- If `tsc` reports `TS2345`, `TS2322`, `TS2739`, `TS2740` or `TS2741` for a value passed to a mock method of `vi.mocked(xMock.f)` (the mock returns only part of the real type), replace `vi.mocked(xMock.f)` with `(xMock.f as Mock)` in the statement `tsc` points to. If that statement uses a variable that holds `vi.mocked(xMock.f)`, make the replacement in the line that declares the variable. If `tsc` then reports `TS2352` for that statement, write `(xMock.f as unknown as Mock)` there. If there are only spaces before the new `(` on its line, write `;(` instead of `(`: without the `;`, the line is joined to the statement above it.

If the new code of one of these rules contains the type `Mock`, import it with `import type { Mock } from 'vitest'`, or add `Mock` to an existing import from `vitest`.

After converting, run this command on the converted files (`jest` can be on its own line before `.spyOn`, so do not search for `jest.` only):

```bash
grep -nwE "jest" <converted files>
```

It may print only these lines:

- In `libs/angular-linter-rules/src/lib/rules/no-focused-or-skipped-tests.rule.spec.ts`, the line with `from "@jest/globals"`. It is test input for the lint rule. Do not change it.

For every other printed line that is a comment, first replace each `jest.` in the comment with `vi.`, then replace each remaining word `jest` with `vitest`. Change only the comment text. Every other printed line is code that is not converted yet.

Then run this command on the same files:

```bash
grep -nwE "Jest" <converted files>
```

In every printed line that is a comment, replace `Jest` with `Vitest`. Do not change a printed line that is not a comment. Exception: do not change a line in a `vitest.setup.ts` file, and do not change a comment line that already contains `Vitest`.

### SonarCloud rules in converted specs

SonarCloud counts old lines of a converted spec as new code **(not verified)**, and one code smell fails the quality gate. Fix these cases in every converted spec now, after the `Jest` commands above and before you go on with the next step of your section; only the commands of S8754 run later, at the step that S8754 names. For the rules in the table, change only the assertion. Do not add, remove or rename a test, except as the rules [S5976](#s5976-three-tests-that-differ-only-in-strings) and [S8754](#s8754-two-tests-with-the-same-title) below say.

| Rule  | Code in the spec                                               | Write instead                                                        |
| ----- | -------------------------------------------------------------- | -------------------------------------------------------------------- |
| S5906 | `expect(a === b).toBe(true)`                                   | `expect(a).toBe(b)`                                                  |
| S5906 | `expect(a === b).toBe(false)`                                  | `expect(a).not.toBe(b)`                                              |
| S5906 | `expect(a).toBe(null)`                                         | `expect(a).toBeNull()`                                               |
| S5906 | `expect(a).toBe(undefined)`                                    | `expect(a).toBeUndefined()`                                          |
| S5906 | `expect(a !== b).toBe(true)`                                   | `expect(a).not.toBe(b)`                                              |
| S5906 | `expect(a !== b).toBe(false)`                                  | `expect(a).toBe(b)`                                                  |
| S5906 | `expect(a).not.toBe(null)`                                     | `expect(a).not.toBeNull()`                                           |
| S5906 | `expect(a).not.toBe(undefined)`                                | `expect(a).toBeDefined()`                                            |
| S2699 | a test whose only check is `await expectNoAxeViolations(args)` | `await expect(expectNoAxeViolations(args)).resolves.toBeUndefined()` |

This command prints the S5906 lines. It must print nothing:

```bash
grep -nE 'expect\(([^()]|\(([^()]|\([^()]*\))*\))* (===|!==) ([^()]|\([^()]*\))*\)\.toBe\((true|false)\)|\.toBe\((null|undefined)\)' <converted files>
```

This command prints every `expectNoAxeViolations` call that is not inside `expect(...)` on the same line:

```bash
grep -nE '^\s*await expectNoAxeViolations\(' <converted files>
```

For each printed line, read the whole `it(...)` or `test(...)` block that contains it. If the block has no line with `expect(`, apply the S2699 row. If it has one, leave the line.

#### S5976: three tests that differ only in strings

Run this command with the converted spec files in place of `<converted files>`:

```bash
python3 -I - <converted files> <<'EOF'
import re,sys,collections
for path in sys.argv[1:]:
    src=open(path).read()
    groups=collections.defaultdict(list)
    for m in re.finditer(r"^( *)it\([^\n]*\{\n(.*?)^\1\}\)\n",src,re.M|re.S):
        body=re.sub(r"^\s*//.*\n","",m.group(2),flags=re.M)
        scope=max([d.start() for d in re.finditer(r"^( *)describe\b",src,re.M) if d.start()<m.start() and len(d.group(1))<len(m.group(1))],default=0)
        groups[scope,re.sub(r"'[^'\n]*'","X",body)].append(src.count("\n",0,m.start())+1)
    for lines in groups.values():
        if len(lines)>=3: print(path,lines)
EOF
```

It must print nothing; after you change a spec, run it again until it prints nothing. Each printed line names a file and the first lines of tests that differ only in strings. Replace these tests with one `it.each` at the place of the first one. Write one array entry per old test: first its whole old title, then each string that differs in its body. Write `'%s'` as the whole `it.each` title, so that every test keeps its old title. That is the form of a new `it.each`. An `it.each` that is already in the spec may have `%s` inside a longer title, as in `search-header.component.spec.ts` (`'should search exactly once on %s on the search button'`): both forms are allowed, do not change it. If a string that differs is an object key, write `[name]:` in its place, where `name` is the parameter of that string. Keep every other statement and assertion.

```ts
// Before (the first of three tests like this)
it('should not search on Enter in a textarea', async () => {
  el('#area').focus()
  await user.keyboard('{Enter}')
  expect(host.searched).not.toHaveBeenCalled()
})

// After (replaces all three)
it.each([
  ['should not search on Enter in a textarea', '#area'],
  ['should not search on Enter in a combobox with an open popup', '#combo'],
  ['should not search on Enter in an input inside a listbox', '#multi'],
])('%s', async (_title, selector) => {
  el(selector).focus()
  await user.keyboard('{Enter}')
  expect(host.searched).not.toHaveBeenCalled()
})
```

#### S8754: two tests with the same title

Do not run these commands during conversion. In a batch, run them right after step 1 of [While Jest and Vitest both run](#while-jest-and-vitest-both-run-in-the-lib). In an issue whose title does not contain `batch`, run them right after step 2 of the numbered steps of [The switch](#the-switch-last-step-of-a-lib). In a batch of `angular-utils`, leave the two `custom-use-style` specs out of `<converted files>`. Run:

```bash
npx vitest list -c libs/<lib>/vitest.config.mts <converted files> > /tmp/titles-<lib>.log 2>/dev/null; echo "exit $?"
grep ' > ' /tmp/titles-<lib>.log | sort | uniq -d
```

It must print `exit 0` and then nothing. Then run `grep ' > ' /tmp/titles-<lib>.log | sed 's/ > .*//' | sort -u | wc -l`. It must print the number of files in `<converted files>` whose names end in `.spec.ts`, `.test.ts`, `.spec.tsx` or `.test.tsx`; if it prints a smaller number, add the missing specs to `include` and run all commands again. If it does not print `exit 0`, run the first command again without `2>/dev/null`, fix the printed error and repeat. Each line that the `grep ... | uniq -d` command prints is `file > describe > title` of two or more tests with the same title. If it printed at least one line, do steps A to C. Do not delete any of these tests.

Step A. Run this command in the repository root. Replace only `<lib>`:

```bash
python3 -I - <lib> <<'EOF'
import collections, re, sys
lib = sys.argv[1]
listed = [l.split('] ', 1)[-1] for l in open('/tmp/titles-%s.log' % lib).read().splitlines() if ' > ' in l]
CALL = re.compile(r"""^([ \t]*)(describe|it|test)(?:\.only|\.skip)?\(\s*(['"`])((?:\\.|(?!\3).)*)\3""", re.M | re.S)

def body(source, match):
    indent = len(match.group(1))
    lines = source[match.end():].split('\n')
    for i, line in enumerate(lines[1:], 1):
        if line.strip() and len(line) - len(line.lstrip()) <= indent:
            if len(line) - len(line.lstrip()) == indent and line.lstrip()[0] in '})':
                return '\n'.join(x.strip() for x in lines[: i + 1])
            return None
    return None

for key, count in collections.Counter(listed).items():
    if count < 2:
        continue
    print('DUPLICATE', key)
    path = key.split(' > ')[0]
    source = open('libs/%s/%s' % (lib, path)).read()
    describes, found = [], []
    for match in CALL.finditer(source):
        indent, kind, title = len(match.group(1)), match.group(2), re.sub(r'\\(.)', r'\1', match.group(4))
        describes = [d for d in describes if d[0] < indent]
        if kind == 'describe':
            describes.append((indent, title))
        elif ' > '.join([path] + [d[1] for d in describes] + [title]) == key:
            found.append((source.count('\n', 0, match.start()) + 1, body(source, match)))
    if len(found) != count or any(b is None for _, b in found):
        print('  CANNOT-COMPARE')
        continue
    seen = []
    for k, (line, text) in enumerate(found, 1):
        action = 'KEEP' if k == 1 else 'ADD (copy %d)' % k if text in seen else 'RENAME'
        print('  %s:%d %s' % (path, line, action))
        seen.append(text)
EOF
```

For each `DUPLICATE` line it prints either `CANNOT-COMPARE`, or one line per test: the file, the line number and then `KEEP`, `ADD (copy <k>)` or `RENAME`.

Step B. If it prints `CANNOT-COMPARE` anywhere, stop and report that `DUPLICATE` line. Otherwise do what each line says:

- `KEEP`: do not change the test.
- `ADD (copy <k>)`: add ` (copy <k>)` to the end of the title of the test that starts in that line.
- `RENAME`: change the title of the test that starts in that line so that it says what that test checks.

Step C. Run the two commands at the start of this section again. They must print `exit 0` and then nothing. Write each old and new title in the PR description.

### Specs that replace `window.postMessage`

After converting, follow case 2 of the `BroadcastChannel` rule in [Own setup file](#own-setup-file-libslibsrcvitestsetupts).

### Factories that use outside variables

`vi.mock` is moved to the top of the file. Only if a run prints `There was an error when mocking a module`, declare the variable that the factory uses with `vi.hoisted`:

```ts
// Jest
const mockLogger = { debug: jest.fn() }
jest.mock('./logger', () => ({ createLogger: () => mockLogger }))

// Vitest
const { mockLogger } = vi.hoisted(() => ({ mockLogger: { debug: vi.fn() } }))
vi.mock('./logger', () => ({ createLogger: () => mockLogger }))
```

Only if a run prints that message, the same applies to a variable declared with `let` and assigned inside the factory (`let spy: jest.Mock`, then `spy = jest.fn()` in the factory). Replace the `let` with `const { spy } = vi.hoisted(() => ({ spy: vi.fn() }))` and delete the assignment in the factory.

### Lazy `import()` under `fakeAsync` (`angular-utils`)

`tick()` cannot flush an `import()` that the code under test runs, so calls after it never happen and tests fail with `to be called` errors. Jest compiled `import()` to a resolved promise. Do not change the specs or the source file. In `libs/angular-utils/vitest.config.mts`, keep the function `importEagerly` and pass it as a plugin with `mergeConfig(createVitestConfig({ ... }), { plugins: [importEagerly('/theme/optimus/src/services/theme-config.service.ts')] })`. If a test of another lib fails for the same reason, stop and report it.

### `done` callbacks

Vitest stops with `done() callback is deprecated`. onecx/onecx-portal-ui-libs#2071 removes the existing callbacks while the libs still run on Jest. This command prints the specs of a lib that still have one:

```bash
git grep -lE '\(done\) *=>' -- 'libs/<lib>/*.spec.ts'
```

Change each callback in the printed files like this:

```ts
// Jest
it('should get translations', (done) => {
  loader.getTranslation('en').subscribe((t) => {
    expect(t).toEqual(translation)
    done()
  })
})

// Vitest
it('should get translations', async () => {
  await new Promise<void>((done) => {
    loader.getTranslation('en').subscribe((t) => {
      expect(t).toEqual(translation)
      done()
    })
  })
})
```

### The axe-core lazy load test (`angular-testing`)

In `expect-no-axe-violations.spec.ts`, replace the test `does not load axe-core until the helper is called` (it uses `require`) with:

```ts
it('does not load axe-core until the helper is called', async () => {
  vi.resetModules()
  let loaded = false
  vi.doMock('axe-core', () => {
    loaded = true
    return {}
  })
  await import('./expect-no-axe-violations')
  expect(loaded).toBe(false)
  vi.doUnmock('axe-core')
  vi.resetModules()
})
```

Further rules:

- Vitest fails a run with `Unhandled Errors` even when all tests pass; Jest did not. Do not set `dangerouslyIgnoreUnhandledErrors` and do not change source code. Follow the line that matches the error:
  - `TypeError: ... is not iterable` thrown by the code under test: add the missing property (for example `children: []`) to the mock object in the spec.
  - `InvalidStateError: BroadcastChannel is closed`: follow case 1 of the `BroadcastChannel` rule in [Own setup file](#own-setup-file-libslibsrcvitestsetupts).
  - An error whose message this document quotes in another place (for example `done() callback is deprecated` or `is not a constructor`): do what that place says.
  - `[vitest-pool]: Failed to start forks worker`: the machine is overloaded, no spec is wrong. Run the same command again. If it fails three times with this error, stop and report it. Do not change `maxWorkers` or a timeout.
  - Any other unhandled error: stop and report it.
- `toEqual` is stricter for arrays. Jest treats `[undefined]` as equal to `[]`; Vitest does not. One test is affected: in `libs/accelerator/src/lib/topic/topic.spec.ts`, test `should have no value if message is undefined`, change `expect(values3).toEqual([])` to `expect(values3).toEqual([undefined])`. Do not change the other `values3` assertions in that file. This changes the text of an assertion, not what the code does.
- `vi.spyOn` on a module of this repository or on `rxjs/operators` works. On another external ESM package it throws; use `vi.mock` there **(not verified)**.

### `require()` inside a `.cjs` file (`build-utils`)

`vi.mock` does not intercept `require()` calls made by `libs/build-utils/src/lib/plugins/tailwind-postcss.cjs`. In `tailwind-postcss.spec.ts`, replace everything from the line that starts with `// Registered (hoisted) before the plugin is required` up to (not including) `function makeRoot` with:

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
- zone.js cannot follow native `async`/`await`. Specs and libs are compiled to the `target` of `tsconfig.spec.json`; most Angular libs say ES2016. The factory compiles `@angular/cdk` down to ES2016 too. Without that, component harness calls fail inside `fakeAsync` with `The code should be running in the fakeAsync zone to call this function`.
- `angular-auth` and `shell-auth` say `es2022`, which keeps native `async`. `fakeAsync` with it is **(not verified)** there. If one of their tests fails with the error above, stop and report it.
- `happy-dom` libs load `vitest-setup-env-flags.ts` before zone.js, as Jest's `test-env-flags.ts` does.

## Coverage and Sonar

- Coverage includes `src`, `testing`, `mocks`, `guards`, `cdk`, `style`, `theme` and `scripts` of the lib. It excludes only specs, spec setup files and spec helpers (`*.spec-helpers.ts`, `*.test-helpers.ts`, `filter-view-spec-support/`), declaration files and generated code. `index.ts`, `version.ts`, `logger.utils.ts`, modules, harnesses, testing helpers and stories are included.
- Vitest counts differently from Jest (v8, not istanbul) and over more files, so percentages of the two cannot be compared directly. `ngrx-accelerator`: Jest 100 % lines (142/142), Vitest 97.34 % (110/113). `accelerator`: Jest 100 % (311/311), Vitest 99.28 % (279/281).
- To check "coverage is not lower", compare the uncovered lines per file (step 12 of [The switch](#the-switch-last-step-of-a-lib)).
- No coverage report is written when a test fails.
- `lcov.info` has `SF:workspace/...` lines without the leading slash, like Jest's. `bash normalize-lcov.sh` turns them into absolute paths that exist on disk.
- `sonarqube_report.xml` is the Sonar generic test execution format with absolute file paths. Test names join `describe` and `it` with `-` (`jest-sonar` uses a space).
- The SonarCloud analysis of the `ngrx-accelerator` migration passed (onecx/onecx-portal-ui-libs#2076).
- Before onecx/internal-tasks#1913, Sonar hid files that Vitest measures: folders outside `src`, and the files matched by `sonar.coverage.exclusions`. See [CI and Sonar](#ci-and-sonar).

## CI and Sonar

onecx/internal-tasks#1913 applies the changes in this section. It applies them once, after **all** libs finished [The switch](#the-switch-last-step-of-a-lib). A lib migration changes none of the files of steps 1 to 4. The factory issue (onecx/internal-tasks#1872) changes `nx.json` earlier, as described in [`nx.json`](#nxjson).

Steps 1 to 5 were run for onecx/internal-tasks#1913. In step 5, `angular-accelerator` hit test timeouts on a heavily loaded machine; it passed with `--testTimeout=30000 --hookTimeout=60000`.

### Facts about the test targets

- `ci.yml` and `release.yml` use `--configuration=ci`; the Vitest targets above define an empty `ci` configuration.
- `tools/release` is a 22nd Jest project, without specs. Do not create a Vitest config for it. When Jest is removed (#1914), delete its `test` target, `jest.config.ts` and `tsconfig.spec.json`, and remove `{ "path": "./tsconfig.spec.json" }` from its `tsconfig.json`.
- The factory limits Vitest to 2 `forks` workers. With Analog's default pool `vmThreads`, the `angular-accelerator` run did not finish within 30 minutes on a loaded machine; with `forks` it took under 15 minutes.

### Before you start

Both commands must print nothing. If one prints a file, that lib has not finished the switch: stop and report it.

```bash
git grep -l '@nx/jest:jest' -- 'libs/*project.json'
git grep -l '"test-vitest"' -- 'libs/*project.json'
```

Do the steps in this order, from the repository root. If a command fails or prints something else than shown, stop and report it. Do not edit a file by hand to get the shown output.

### Step 1: `test.yml` and `ci.yml`

| File                         | Old line                                                                                     | New line                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `.github/workflows/test.yml` | `npx nx affected -t test test-migrations --watch=false --browsers=ChromeHeadless --coverage` | `npx nx affected -t test`                         |
| `.github/workflows/ci.yml`   | `run: npx nx affected -t test test-migrations --configuration=ci`                            | `run: npx nx affected -t test --configuration=ci` |

The factory switches coverage on itself, so `--coverage` is not needed.

```bash
sed -i 's|npx nx affected -t test test-migrations --watch=false --browsers=ChromeHeadless --coverage$|npx nx affected -t test|' .github/workflows/test.yml
sed -i 's|npx nx affected -t test test-migrations --configuration=ci$|npx nx affected -t test --configuration=ci|' .github/workflows/ci.yml
grep -rnE 'test-migrations|--browsers|--watch=false' .github
grep -rn 'nx affected -t test' .github/workflows
```

The third command prints nothing. The fourth prints these two lines (the order may differ):

```text
.github/workflows/test.yml:20:          npx nx affected -t test
.github/workflows/ci.yml:30:        run: npx nx affected -t test --configuration=ci
```

### Step 2: `sonar.yml` and `sonar-pr.yml`

The report paths (`reports/<lib>/coverage/lcov.info`, `reports/<lib>/sonarqube_report.xml`), the matrix over `reports/` and the `sed` that normalizes `lcov.info` do not change. Only four `-D` arguments change, the same in both files. They replace the values of `sonar-project.properties` in CI **(not verified)**.

In `sonar-pr.yml`, which runs from `main` for pull requests to every base branch, the new values apply only when the base ref is `main` and every other base ref (`v6`, `v7` and `v8` still use Jest) keeps the old values; the command block below does not add this condition.

The old values hide code that is not generated: `*.ts` and `src/*.ts` (`index.ts`, `version.ts`), `**/*.module.ts`, `**/*.harness.ts`, `**/*.stories.ts` and the logger files. The new `coverage.exclusions` is the `exclude` list of the factory, written without `{}`.

| Argument                    | Old value                                                                                                             | New value                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `sonar.exclusions`          | `src/assets/**/*,src/migrations/**/*,src/mocks/**/*,**/logger.utils.ts,**/*logger.utils.ts,**/logger*.utils.ts`       | `src/assets/**/*,src/migrations/**/*,src/mocks/**/*` |
| `sonar.cpd.exclusions`      | `src/**/*.ts,src/**/*.html`                                                                                           | `**/*.ts,**/*.html`                                  |
| `sonar.coverage.exclusions` | the value of the default file in [step 3](#step-3-sonar-projectproperties-18-libs-and-defaultsonar-projectproperties) | `COVERAGE` in the command below                      |
| `sonar.test.inclusions`     | `src/**/*.spec.ts,src/**/*.spec.tsx,src/**/*.test.ts,src/**/*.test.tsx`                                               | `TESTS` in the command below                         |

Run steps 2 and 3 as **one** command block, because step 3 uses `COVERAGE` and `TESTS`.

```bash
COVERAGE='**/*.spec.ts,**/*.spec.tsx,**/*.test.ts,**/*.test.tsx,**/*.spec-setup.ts,**/*.setup.ts,**/*.assertions.ts,**/*.spec-helpers.ts,**/*.test-helpers.ts,**/filter-view-spec-support/**,**/test-setup.ts,**/test-env-flags.ts,**/*.d.ts,**/generated/**'
TESTS='**/*.spec.ts,**/*.spec.tsx,**/*.test.ts,**/*.test.tsx'

# step 2: workflows
sed -i \
  -e "s#\"-Dsonar.coverage.exclusions=[^\"]*\"#\"-Dsonar.coverage.exclusions=$COVERAGE\"#" \
  -e "s#\"-Dsonar.test.inclusions=[^\"]*\"#\"-Dsonar.test.inclusions=$TESTS\"#" \
  -e 's#,\*\*/logger\.utils\.ts,\*\*/\*logger\.utils\.ts,\*\*/logger\*\.utils\.ts"#"#' \
  -e 's#"-Dsonar.cpd.exclusions=[^"]*"#"-Dsonar.cpd.exclusions=**/*.ts,**/*.html"#' \
  .github/workflows/sonar.yml .github/workflows/sonar-pr.yml

# step 3: properties files
sed -i \
  -e "s#^sonar\.coverage\.exclusions=.*#sonar.coverage.exclusions=$COVERAGE#" \
  -e "s#^sonar\.test\.inclusions=.*#sonar.test.inclusions=$TESTS#" \
  libs/*/sonar-project.properties default.sonar-project.properties
for entry in angular-accelerator:src,testing angular-integration-interface:src,mocks angular-remote-components:src,mocks,testing angular-utils:src,cdk,guards,mocks,scripts,style,theme; do
  file="libs/${entry%%:*}/sonar-project.properties"
  sed -i \
    -e "s#^sonar\.sources=.*#sonar.sources=${entry#*:}#" \
    -e "s#^sonar\.tests=.*#sonar.tests=${entry#*:}#" \
    -e 's#^sonar\.cpd\.exclusions=.*#sonar.cpd.exclusions=**/*.ts,**/*.html#' \
    "$file"
done
```

### Step 3: `sonar-project.properties` (18 libs) and `default.sonar-project.properties`

The command block of step 2 makes these changes. `default.sonar-project.properties` is the template for new libs. Without this step, local scans (`npm run sonar:lib`, `npm run sonar:all`) still hide code, and folders outside `src` are not scanned in CI either, because the workflows do not set `sonar.sources`.

`sonar.coverage.exclusions`, all 19 files, becomes `COVERAGE`. The old values are listed here; each comment line names the files that have the value below it:

```text
# accelerator, angular-auth, angular-integration-interface, angular-remote-components, angular-testing, angular-utils, build-utils, integration-interface, ngrx-accelerator, ngrx-integration-interface
*.ts,*.js,src/*.ts,**/*.spec.ts,**/*.test.ts,**/*.stories.ts,**/*.harness.ts,**/logger.utils.ts,**/environments/**,**/assets/**,**/generated/**,**/*.module.ts,**/*.main.ts
# angular-accelerator
*.ts,*.js,src/*.ts,**/*.spec.ts,**/*.spec-setup.ts,**/*.test.ts,**/*.stories.ts,**/*.harness.ts,**/logger.utils.ts,**/environments/**,**/assets/**,**/generated/**,**/*.module.ts,**/*.main.ts
# angular-webcomponents
*.ts,*.js,src/*.ts,**/*.spec.ts,**/*.test.ts,**/*.stories.ts,**/*.harness.ts,**/logger.utils.ts,**/*logger.utils.ts,**/logger*.utils.ts,**/environments/**,**/assets/**,**/generated/**,**/*.module.ts,**/*.main.ts
# react-auth, react-integration-interface, react-remote-components, react-utils, react-webcomponents
**/*.spec.ts,**/*.spec.tsx,**/*.test.ts,**/*.test.tsx,**/*.stories.ts,**/*.stories.tsx,**/environments/**,**/assets/**,**/generated/**
# shell-auth
*.ts,*.js,src/*.ts,**/*.spec.ts,**/*.test.ts,**/*.stories.ts,**/*.harness.ts,**/environments/**,**/assets/**,**/generated/**,**/*.module.ts,**/*.main.ts
# default.sonar-project.properties
*.ts,*.js,*.tsx,src/*.ts,**/*.spec.ts,**/*.spec.tsx,**/*.spec-setup.ts,**/*.test.ts,**/*.test.tsx,**/*.stories.ts,**/*.stories.tsx,**/*.harness.ts,**/logger.utils.ts,**/*logger.utils.ts,**/logger*.utils.ts,**/environments/**,**/assets/**,**/generated/**,**/*.module.ts,**/*.main.ts
```

The value of `default.sonar-project.properties` is also the old value in `sonar.yml` and `sonar-pr.yml`.

`sonar.test.inclusions`, all 19 files, becomes `TESTS`. The old values are:

```text
# accelerator, angular-accelerator, angular-auth, angular-integration-interface, angular-remote-components, angular-testing, angular-utils, angular-webcomponents, build-utils, integration-interface, ngrx-accelerator, ngrx-integration-interface, shell-auth
src/**/*.spec.ts, src/**/*.test.ts
# react-auth, react-integration-interface, react-remote-components, react-utils, react-webcomponents, default.sonar-project.properties
src/**/*.spec.ts,src/**/*.spec.tsx,src/**/*.test.ts,src/**/*.test.tsx
```

Four libs have source folders outside `src`:

| Lib                             | Old `sonar.sources` and `sonar.tests` | New `sonar.sources` and `sonar.tests`      |
| ------------------------------- | ------------------------------------- | ------------------------------------------ |
| `angular-accelerator`           | `src`                                 | `src,testing`                              |
| `angular-integration-interface` | `src`                                 | `src,mocks`                                |
| `angular-remote-components`     | `src`                                 | `src,mocks,testing`                        |
| `angular-utils`                 | `src`                                 | `src,cdk,guards,mocks,scripts,style,theme` |

In these four files `sonar.cpd.exclusions` also changes from `src/**/*.ts,src/**/*.html` to `**/*.ts,**/*.html`, so that the new folders are not checked for duplication either.

After the command block, run the following. The expected outputs of these checks, including the duplication check below, hold for the state before the base-ref condition was added to `sonar-pr.yml`. That file now holds expressions, so its lines no longer match.

```bash
grep -h 'sonar\.coverage\.exclusions=\|sonar\.test\.inclusions=' libs/*/sonar-project.properties default.sonar-project.properties .github/workflows/sonar*.yml | sed 's/^ *//; s/"//g; s/^-D//' | sort | uniq -c
grep -rnE 'logger[^,]*utils' libs/*/sonar-project.properties default.sonar-project.properties .github/workflows
grep -hE '^sonar\.(sources|tests)=' libs/*/sonar-project.properties | sort | uniq -c
for f in libs/*/sonar-project.properties; do for s in $(sed -n 's/^sonar\.sources=//p' "$f" | tr ',' ' '); do test -d "$(dirname "$f")/$s" || echo "NO DIR $f $s"; done; done
```

The first command prints exactly two lines, both starting with the number `21`. The second and the fourth print nothing. The third prints:

```text
     14 sonar.sources=src
      1 sonar.sources=src,cdk,guards,mocks,scripts,style,theme
      1 sonar.sources=src,mocks
      1 sonar.sources=src,mocks,testing
      1 sonar.sources=src,testing
     14 sonar.tests=src
      1 sonar.tests=src,cdk,guards,mocks,scripts,style,theme
      1 sonar.tests=src,mocks
      1 sonar.tests=src,mocks,testing
      1 sonar.tests=src,testing
```

Then check the duplication exclusions:

```bash
grep -h 'sonar\.cpd\.exclusions=' libs/*/sonar-project.properties .github/workflows/sonar*.yml | sed 's/^ *//; s/"//g; s/^-D//' | sort | uniq -c
```

It prints:

```text
      6 sonar.cpd.exclusions=**/*.ts,**/*.html
      9 sonar.cpd.exclusions=src/**/*.ts,src/**/*.html
      5 sonar.cpd.exclusions=src/**/*.ts,src/**/*.tsx,src/**/*.html
```

SonarCloud then analyses more files than before. New issues and a lower coverage percentage can appear. Do not add exclusions to hide them. The SonarCloud scans of onecx/onecx-portal-ui-libs#2120 passed for all 18 projects with the new `sonar-project.properties`, including the same folders in `sonar.sources` and `sonar.tests`. They used the old `-D` arguments of `sonar-pr.yml` on `main`, so no scan has run with the new `-D` arguments **(not verified)**.

Add these two sentences to the PR description, exactly as written:

```text
SonarCloud now analyses and measures more files (folders outside src and formerly excluded code), so new issues and a lower coverage percentage can appear; no exclusion was added to hide them.
Known gap: tools/sonar-staged.js is unchanged, so staged files in folders added to sonar.sources are not scanned before commit, staged .spec.tsx and .test.tsx files are not scanned before commit (as before: TEST_FILE matches only .ts, and the react libs' sonar.exclusions exclude them), and the comment above TEST_FILE is wrong.
```

### Step 4: `nx.json`

| Entry                                                                 | Old                                         | New                                                                            |
| --------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------ |
| `targetDefaults.test.inputs`                                          | contains `{workspaceRoot}/jest.preset.js`   | `default`, `^production` and the four files of [`nx.json`](#nxjson)            |
| `targetDefaults["test-vitest"]`                                       | exists                                      | deleted (no lib has this target any more)                                      |
| `namedInputs.production`                                              | contains `!{projectRoot}/jest.config.[jt]s` | line deleted; keep both `test-setup` lines (`react-utils` still has that file) |
| `generators["@nx/angular:application"]` and `["@nx/angular:library"]` | `"unitTestRunner": "jest"`                  | `"unitTestRunner": "vitest-analog"`                                            |

```bash
node -e '
const fs = require("fs")
const nx = JSON.parse(fs.readFileSync("nx.json", "utf8"))
const files = ["vitest-config-factory.ts", "vitest-setup-env-flags.ts", "vitest-setup-angular.ts", "tsconfig.base.json"]
nx.targetDefaults.test.inputs = ["default", "^production", ...files.map((file) => "{workspaceRoot}/" + file)]
delete nx.targetDefaults["test-vitest"]
nx.namedInputs.production = nx.namedInputs.production.filter((input) => input !== "!{projectRoot}/jest.config.[jt]s")
for (const name of ["@nx/angular:application", "@nx/angular:library"]) nx.generators[name].unitTestRunner = "vitest-analog"
fs.writeFileSync("nx.json", JSON.stringify(nx, null, 2) + "\n")
'
npx prettier --write nx.json
grep -nE 'jest|test-vitest' nx.json
grep -c '"unitTestRunner": "vitest-analog"' nx.json
```

The first `grep` prints nothing, the second prints `2`.

`vitest-analog` is a value of the `@nx/angular` 23.2.1 generators. A generated lib does not use the factory: set it up as in [Per-lib settings](#per-lib-settings) **(generator output not verified)**.

### Step 5: check the tests and the report paths

```bash
rm -rf reports coverage
npx nx run-many -t test --skip-nx-cache; echo "exit $?"
bash normalize-lcov.sh
ls reports | wc -l
for f in libs/*/sonar-project.properties; do l=$(basename "$(dirname "$f")"); test -f "reports/$l/coverage/lcov.info" && test -f "reports/$l/sonarqube_report.xml" || echo "MISSING $l"; done
cat reports/*/coverage/lcov.info | sed -n 's/^SF://p' | while read -r path; do test -f "$path" || echo "BAD PATH $path"; done
```

It must print `exit 0`, then `18` for `ls reports | wc -l`, and no `MISSING` or `BAD PATH` line. Run `normalize-lcov.sh` only once per test run: a second run writes `SF://`. Do not run `npm run sonar:all` or `npm run sonar:lib` for this check: they upload to SonarCloud.

### Files that need no change

Checked by reading the files, not by running them.

| File                                                                          | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `.github/workflows/release.yml`                                               | `npx nx run-many -t test --configuration=ci` works with the targets above                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sonar-all.js`, `sonar-single.js`                                             | they run the `test` targets, `normalize-lcov.sh` and the scanner; no Jest flag or file name                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `normalize-lcov.sh`                                                           | same paths and `SF:` format                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `tools/sonar-staged.js`                                                       | Not changed in #1913. It runs the scanner with the lib's `sonar-project.properties`, but limits `sonar.inclusions` to staged files under `src`. Known gap after step 3: staged files in folders added to `sonar.sources` are not scanned before commit, staged `.spec.tsx` and `.test.tsx` files are not scanned before commit (as before: `TEST_FILE` matches only `.ts`, and the react libs' `sonar.exclusions` exclude them), and the comment above `TEST_FILE` is wrong. Do not change the file; report this in the PR description (step 3). |
| `package.json` `scripts`                                                      | `test`, `test:tools` and the `sonar*` scripts pass no Jest flag. The Jest packages are removed in #1914                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `.husky/pre-commit`                                                           | runs `package.json` scripts by name; no Jest flag or file name                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `.vscode/tasks.json`                                                          | its test tasks call `nx` with `--no-interactive`, two also with `--coverage`; `forwardAllArgs: false` keeps the flags away from Vitest. The task `nx test release` stops working when #1914 deletes that target; the text of #1914 does not name this file. Do not change it in #1913; delete the task `nx test release` in #1914                                                                                                                                                                                                                |
| `.github/copilot-instructions.md`                                             | its Jest mentions are replaced in the docs issue onecx/internal-tasks#1912                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| root `project.json`                                                           | `targets` is empty                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `renovate.json`                                                               | names no test runner, report or Sonar file                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `.github/actions/setup-environment`, `ci-common.yml`, `ci-p.yml`, `ci-pr.yml` | they only install and call the workflows above                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `storybook-a11y.yml`                                                          | runs the Vitest gate of the stories (`test-storybook-a11y`, `@storybook/addon-vitest`); it uses no Jest                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ai-review.yml`                                                               | runs `node --test`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `build.yml`, `lint.yml` and the other workflows                               | run no unit tests                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

## Storybook accessibility gate

The stories of `angular-accelerator` run under Vitest too, in Chromium browser mode with `@storybook/addon-vitest`: `npx nx run angular-accelerator:test-storybook-a11y` (config: `libs/angular-accelerator/.storybook/vitest.config.mts`). This is the CI check "Storybook A11y". It needs the Playwright browser once (`npx playwright install chromium`). It is not part of the `test` target and has no coverage. See [Accessibility testing](./testing/a11y-testing.adoc).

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

| Run                                                                                  | Result                                                                                  |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `ngrx-accelerator`                                                                   | 11 files, 76 tests passed (Jest: 76)                                                    |
| `accelerator`                                                                        | 16 files, 122 tests passed (Jest: 122)                                                  |
| `build-utils` (includes the `jest.requireActual` conversion and the CJS case)        | 4 files, 68 tests passed (Jest: 68)                                                     |
| `ngrx-linter-rules`                                                                  | 19 tests passed                                                                         |
| `ngrx-accelerator`, one spec converted, both runners (`dependsOn`, Jest exclusion)   | 13 tests under Vitest, 63 under Jest                                                    |
| `ngrx-accelerator`, the switch as written above                                      | `nx test` with the CI flags: 76 tests passed; `nx lint` passed                          |
| `angular-linter-rules`                                                               | 226 tests passed                                                                        |
| `angular-accelerator` (happy-dom, `fakeAsync`, canvas, axe)                          | 106 files, 1674 tests, 1663 passed                                                      |
| `angular-utils` theme preset specs                                                   | 23 tests passed                                                                         |
| `angular-utils`, the `tsconfig.spec.json` change (specs converted mechanically only) | no `decorate` import errors; 23 of 29 files passed, the rest need the other conversions |
| `angular-utils`, the two `custom-use-style` specs                                    | 22 tests passed                                                                         |
| `angular-testing`                                                                    | 7 files, 26 tests passed                                                                |
| `react-webcomponents`                                                                | 5 tests passed                                                                          |
| `react-remote-components`                                                            | partly: tests failed on arrow constructor mocks                                         |

The failures in `angular-accelerator` were arrow functions used with `new` (`dialog-content.component.spec.ts`), and timeouts on a heavily loaded machine; the files with timeouts passed when run again without coverage (570 of 570). The run also reported unhandled errors from `done` callbacks. The default `testTimeout` of 5000 ms is kept in every lib except `angular-linter-rules` and `ngrx-linter-rules`. The `vitest.config.mts` of these two libs sets `testTimeout: 30000` with `mergeConfig(config, { test: { testTimeout: 30000 } })`, because the first type-aware case builds the TypeScript project service and can exceed 5000 ms with coverage.

Not run: `angular-auth`, `angular-integration-interface`, `angular-remote-components`, `angular-standalone-shell`, `angular-webcomponents`, `integration-interface`, `ngrx-integration-interface`, `react-auth`, `react-integration-interface`, `shell-auth`.

## Where this document overrides the migration issues

- **The spec file lists in the issues are incomplete.** Specs added after the issues were written are not listed. List the specs of a lib with `git ls-files libs/<lib> | grep -E '\.(spec|test)\.tsx?$'`. Before the switch of a lib, convert every file the command prints.
- **Issues titled `switch spec-less libs to Vitest`:** the libs they name do have specs. Convert them as in any issue whose title has no `batch`. Do not add `passWithNoTests`.
- "Same outputs as `test`": use `{workspaceRoot}/reports/<lib>` as shown above (`coverage/libs/<lib>` for a lib with `sonar: false`). The current `coverage/{projectRoot}` output does not match where the reports are written.
- "Add a `test-vitest` target": Only in an issue whose title contains `batch`. There, also add the `dependsOn`, the batch `include` and the Jest exclusion. In an issue without `batch` in the title, do not add `test-vitest`; go to [The switch](#the-switch-last-step-of-a-lib).
- "Remove Jest types": keep the existing `target` value.
- "Add the `vitest/globals` types to the spec tsconfig" together with the config: do not do this while Jest still runs in the lib. `@types/jest` and `vitest/globals` declare the same globals with different types (`TS6200` with `skipLibCheck: false`; the repository's `skipLibCheck: true` hides it). Change the types only in the switch.
- Test counts: the issues ask for the same number of tests. Use the test count gates above; `angular-utils` and `react-webcomponents` run more tests than under Jest.
- #1913 does not name the libs' `sonar-project.properties`; it has to change them too (see [CI and Sonar](#ci-and-sonar)).
- #1913 says to run the Sonar script locally without upload. `sonar-all.js` always uploads. Run step 5 of [CI and Sonar](#ci-and-sonar) instead.
- #1914 asks that `grep -ri jest` finds nothing. `@jest/globals` stays in `no-focused-or-skipped-tests.rule.ts` and its spec: the lint rule detects that import.
