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

  it('excludes the spec-only helpers', () => {
    expect(coverage.exclude).toContain('**/*.{spec-helpers,test-helpers}.ts')
    expect(coverage.exclude).toContain('**/filter-view-spec-support/**')
  })

  it('fails when the include list matches no spec', () => {
    expect(config.test?.passWithNoTests).toBe(false)
  })

  it('writes coverage into reports/<project>/coverage', () => {
    expect(coverage.reportsDirectory).toBe(resolve(import.meta.dirname, 'reports/demo/coverage'))
  })

  it('reports lcov and the Sonar test execution report', () => {
    expect(coverage.reporter).toContainEqual(['lcov', { projectRoot: '/' }])
    expect(config.test?.reporters).toContainEqual(['vitest-sonar-reporter', expect.anything()])
  })
})
