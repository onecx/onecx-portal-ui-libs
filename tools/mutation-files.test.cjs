const assert = require('node:assert/strict')
const { test } = require('node:test')
const { mutationPlan, namesStryker } = require('./mutation-files.js')

const sources = [
  'libs/a/src/app/a/thing.service.ts',
  'libs/a/src/scope-polyfill/utils.ts',
  'libs/a/src/app/shared/generated/api.ts',
  'libs/a/src/app/a/types.d.ts',
  'libs/a/src/app/a/page.component.ts',
  'libs/a/src/app/a/focus.service.ts',
  'libs/a/src/app/a/legacy-style.utils.ts',
  'libs/a/src/lib/x.ts',
  'libs/a/src/main.ts',
  'libs/a/src/bootstrap.ts',
  'libs/a/src/test-setup.ts',
  'libs/a/src/a/view.tsx',
  'libs/a/src/a/config.cjs',
  'libs/a/src/a/page.stories.ts',
]
const exists = (file) => sources.includes(file)

const modified = (file) => ({ before: file, after: file })
const plan = (...changes) => mutationPlan(changes, exists)
const files = (...changed) => plan(...changed.map(modified)).sources.map(({ file }) => file)

test('given a changed source, when planning, then it is mutated without a comparison', () => {
  const thing = 'libs/a/src/app/a/thing.service.ts'

  assert.deepEqual(plan(modified(thing)).sources, [{ file: thing, before: thing, testsChanged: false }])
})

test('given a changed spec and its changed source, when planning, then the source is listed once and compared', () => {
  const thing = 'libs/a/src/app/a/thing.service.ts'

  assert.deepEqual(plan(modified('libs/a/src/app/a/thing.service.spec.ts'), modified(thing)).sources, [
    { file: thing, before: thing, testsChanged: true },
  ])
})

test('given a changed spec for one aspect, when planning, then the source it tests is mutated', () => {
  assert.deepEqual(files('libs/a/src/app/a/thing.service.errors.spec.ts'), ['libs/a/src/app/a/thing.service.ts'])
})

test('given a source in any directory under src, when it or its spec changes, then it is mutated', () => {
  assert.deepEqual(files('libs/a/src/lib/x.ts'), ['libs/a/src/lib/x.ts'])
})

test('given a changed file with a name of Stryker, when looking for them, then only files under src are listed', () => {
  const contents = {
    'libs/a/src/app/a/focus.spec.ts': 'if (globalThis.__stryker__) fail()',
    'libs/a/src/app/a/focus.service.ts': 'const industryCovered = true',
    'tools/a.js': '__stryker__',
  }
  const changes = [...Object.keys(contents).map(modified), { before: 'libs/a/src/app/a/removed.ts' }]

  assert.deepEqual(
    namesStryker(changes, (file) => contents[file]),
    ['libs/a/src/app/a/focus.spec.ts']
  )
})

test('given changed test helpers, when planning, then the source they help to test is mutated', () => {
  for (const kind of ['harness']) {
    assert.deepEqual(files(`libs/a/src/app/a/thing.${kind}.ts`), ['libs/a/src/app/a/thing.service.ts'])
  }
})

test('given a spec without a source of its name, when planning, then it is reported as unmatched', () => {
  const spec = 'libs/a/src/app/a/other.spec.ts'

  assert.deepEqual(plan(modified(spec)), { sources: [], unmatched: [spec], notMutated: [] })
})

test('given files that are neither sources nor tests, when planning, then nothing is mutated', () => {
  const generated = ['libs/a/src/app/shared/generated/api.ts', 'libs/a/src/app/a/types.d.ts']

  assert.deepEqual(files(...generated, 'libs/a/src/test-setup.ts', 'README.md'), [])
})

test('given a source whose name Stryker would misread, when planning, then it is refused', () => {
  assert.throws(() => files('libs/a/src/app/a/a,b.ts'), /Rename libs\/a\/src\/app\/a\/a,b\.ts/)
})

test('given a deleted source, when planning, then it is not mutated', () => {
  assert.deepEqual(plan({ before: 'libs/a/src/app/a/removed.ts' }).sources, [])
})

test('given a deleted spec, when planning, then its source is mutated and compared', () => {
  assert.deepEqual(plan({ before: 'libs/a/src/app/a/focus.spec.ts' }).sources, [
    { file: 'libs/a/src/app/a/focus.service.ts', before: 'libs/a/src/app/a/focus.service.ts', testsChanged: true },
  ])
})

test('given a new spec, when planning, then its source is mutated without a comparison', () => {
  assert.deepEqual(plan({ after: 'libs/a/src/app/a/focus.spec.ts' }).sources, [
    { file: 'libs/a/src/app/a/focus.service.ts', before: 'libs/a/src/app/a/focus.service.ts', testsChanged: false },
  ])
})

test('given a moved source and its deleted spec, when planning, then the source is compared with its old path', () => {
  const changes = [
    { before: 'libs/a/src/app/old/focus.service.ts', after: 'libs/a/src/app/a/focus.service.ts' },
    { before: 'libs/a/src/app/old/focus.service.spec.ts' },
  ]

  assert.deepEqual(plan(...changes).sources, [
    { file: 'libs/a/src/app/a/focus.service.ts', before: 'libs/a/src/app/old/focus.service.ts', testsChanged: true },
  ])
})

test('given a test helper that became a source, when planning, then all of it is new', () => {
  const change = { before: 'libs/a/src/app/a/focus.harness.ts', after: 'libs/a/src/app/a/focus.service.ts' }

  assert.equal(plan(change).sources[0].before, undefined)
})

test('given a spec for one part of a component or utility, when planning, then that is mutated', () => {
  assert.deepEqual(files('libs/a/src/app/a/page-favicon.component.spec.ts'), ['libs/a/src/app/a/page.component.ts'])
  assert.deepEqual(files('libs/a/src/app/a/legacy-style.selectors.spec.ts'), ['libs/a/src/app/a/legacy-style.utils.ts'])
})

test('given a new source that fits a changed spec better, when planning, then the former source is compared too', () => {
  const [polyfill, update] = ['libs/a/src/scope-polyfill/polyfill.ts', 'libs/a/src/scope-polyfill/polyfill.update.ts']
  const changes = [{ after: update }, modified('libs/a/src/scope-polyfill/polyfill.update.spec.ts')]

  assert.deepEqual(mutationPlan(changes, (file) => [polyfill, update].includes(file)).sources, [
    { file: polyfill, before: polyfill, testsChanged: true },
    { file: update, before: undefined, testsChanged: true },
  ])
})

test('given changed files that are neither mutated nor tests, when planning, then those under src are listed', () => {
  const template = 'libs/a/src/app/a/page.component.html'
  const changes = [
    modified(template),
    { before: 'libs/a/package.json' },
    modified('README.md'),
    modified('libs/a/src/app/a/focus.spec.ts'),
  ]

  assert.deepEqual(plan(...changes).notMutated, [template, 'libs/a/package.json'])
})

test('given a changed spec without a source and a new source, when planning, then the spec is unmatched', () => {
  const spec = 'libs/a/src/app/a/zzz.spec.ts'

  assert.deepEqual(plan({ after: 'libs/a/src/app/a/focus.service.ts' }, modified(spec)).unmatched, [spec])
})

test('given a changed tsx spec, when planning, then the tsx source is mutated', () => {
  assert.deepEqual(files('libs/a/src/a/view.spec.tsx'), ['libs/a/src/a/view.tsx'])
})

test('given a changed cjs source, when planning, then it is mutated', () => {
  assert.deepEqual(files('libs/a/src/a/config.cjs'), ['libs/a/src/a/config.cjs'])
})

test('given a changed stories file, when planning, then it is not mutated', () => {
  assert.deepEqual(files('libs/a/src/a/page.stories.ts'), [])
})
