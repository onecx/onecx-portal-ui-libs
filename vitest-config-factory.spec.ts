import { resolve } from 'node:path'
import { BaseCoverageProvider } from 'vitest/node'
import { createVitestConfig } from './vitest-config-factory'

describe('createVitestConfig', () => {
  const project = {
    projectName: 'demo',
    projectRoot: resolve(import.meta.dirname, 'libs/demo'),
    environment: 'node' as const,
  }
  const config = createVitestConfig(project)
  const coverage = config.test?.coverage as {
    include: string[]
    exclude: string[]
    reportsDirectory: string
    reporter: unknown[]
  }

  // Vitest's own matching of the coverage globs against the absolute path of a file.
  function isCovered(lib: string, file: string): boolean {
    const projectRoot = resolve(import.meta.dirname, 'libs', lib)
    const coverageOptions = createVitestConfig({ ...project, projectRoot }).test?.coverage
    const provider = Object.assign(new BaseCoverageProvider(), { options: coverageOptions, roots: [projectRoot] })
    return provider.isIncluded(resolve(projectRoot, file))
  }

  it('covers every source directory of the project', () => {
    expect(coverage.include).toEqual([
      `${project.projectRoot}/{src,testing,mocks,guards,cdk,style,theme,scripts}/**/*.{ts,tsx,js,jsx,cjs,mjs}`,
    ])
  })

  it('given a lib whose folder name ends with testing, when matching its sources, then they are covered', () => {
    expect(isCovered('angular-testing', 'src/lib/utils.ts')).toBe(true)
  })

  it('given a lib whose folder name ends with testing, when matching a file outside its source directories, then it is not covered', () => {
    expect(isCovered('angular-testing', 'eslint.config.mjs')).toBe(false)
  })

  it('given a testing directory of a lib, when matching its files, then they are not covered', () => {
    expect(isCovered('angular-accelerator', 'testing/instance-scoped-id.ts')).toBe(false)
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
        `${project.projectRoot}/testing/**`,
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
    expect(createVitestConfig({ ...project, include }).test?.include).toEqual(include)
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

  it('loads the env flags, the Angular setup and then the own setup files', () => {
    const setupFiles = ['own-setup.ts']
    const angular = createVitestConfig({ ...project, environment: 'happy-dom', angular: true, setupFiles })
    expect(angular.test?.setupFiles).toEqual([
      resolve(import.meta.dirname, 'vitest-setup-env-flags.ts'),
      resolve(import.meta.dirname, 'vitest-setup-angular.ts'),
      'own-setup.ts',
    ])
  })

  it('loads no shared setup file without Angular', () => {
    expect(createVitestConfig({ ...project, environment: 'happy-dom' }).test?.setupFiles).toEqual([])
  })
})
