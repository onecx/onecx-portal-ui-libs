import angular from '@analogjs/vite-plugin-angular'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { normalizePath, transformWithEsbuild, type Plugin } from 'vite'
import type { ViteUserConfig } from 'vitest/config'

const SOURCE_DIRS = '{src,testing,mocks,guards,cdk,style,theme,scripts}'
const SUPPORT_FILES = [
  '**/*.{spec,test}.{ts,tsx}',
  '**/*.{spec-setup,setup,assertions}.ts',
  '**/*.{spec-helpers,test-helpers}.ts',
  '**/filter-view-spec-support/**',
  '**/test-{setup,env-flags}.ts',
]

const NON_PRODUCTION_FILES = ['**/angular-locales.ts', '**/*.stories.{ts,tsx}', '**/storybook-*.ts', '**/*.harness.ts']

type TestOptions = NonNullable<ViteUserConfig['test']>

export interface VitestProjectOptions {
  projectName: string
  projectRoot: string
  environment: 'happy-dom' | 'jsdom' | 'node'
  angular?: boolean
  strictTemplates?: boolean
  setupFiles?: string[]
  include?: string[]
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

// Vitest matches the coverage globs anywhere in the absolute path: without the project root,
// `testing/**` also matches every file of libs/angular-testing.
function createCoverage(projectRoot: string, reportsDirectory: string): TestOptions['coverage'] {
  const root = normalizePath(projectRoot)
  return {
    enabled: true,
    provider: 'v8' as const,
    include: [`${root}/${SOURCE_DIRS}/**/*.{ts,tsx,js,jsx,cjs,mjs}`],
    exclude: [...SUPPORT_FILES, ...NON_PRODUCTION_FILES, `${root}/testing/**`, '**/*.d.ts', '**/generated/**'],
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

function createReportOptions({ projectName, projectRoot }: VitestProjectOptions) {
  const reportsRoot = resolve(import.meta.dirname, 'reports', projectName)
  return { coverage: createCoverage(projectRoot, `${reportsRoot}/coverage`), reporters: createReporters(reportsRoot) }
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
