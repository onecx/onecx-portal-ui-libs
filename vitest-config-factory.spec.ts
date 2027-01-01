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

  it('excludes no modules or index files', () => {
    expect(coverage.exclude.join(' ')).not.toMatch(/module|index/)
  })

  it('excludes locales, stories, Storybook files, harnesses and the testing directory', () => {
    expect(coverage.exclude).toEqual(
      expect.arrayContaining([
        '**/angular-locales.ts',
        '**/*.stories.{ts,tsx}',
        '**/storybook-*.ts',
        '**/*.harness.ts',
        'testing/**',
      ])
    )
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
