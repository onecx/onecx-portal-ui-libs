const assert = require('node:assert/strict')
const { test } = require('node:test')
const { mutationPlan } = require('./mutation-files.js')

const planned = (changed, ...sources) =>
  mutationPlan([{ before: changed, after: changed }], (file) => sources.includes(file))
const mutated = (changed, ...sources) => planned(changed, ...sources).sources.map(({ file }) => file)

for (const type of ['topic', 'directive', 'pipe', 'provider', 'providers', 'guard', 'model', 'rule', 'gatherer']) {
  test(`given a changed spec of a ${type}, when planning, then the ${type} is mutated`, () => {
    const source = `libs/a/src/x.${type}.ts`

    assert.deepEqual(mutated('libs/a/src/x.spec.ts', source), [source])
  })
}

test('given a changed spec for one aspect of a directive, when planning, then the directive is mutated', () => {
  const directive = 'libs/a/src/loading-indicator.directive.ts'

  assert.deepEqual(mutated('libs/a/src/loading-indicator.screen-reader.spec.ts', directive), [directive])
})

for (const suffix of ['spec-helpers', 'test-helpers', 'assertions', 'setup', 'spec-setup', 'harness']) {
  test(`given a changed ${suffix} file, when planning, then its source is mutated and compared`, () => {
    const source = 'libs/a/src/x.component.ts'

    assert.deepEqual(planned(`libs/a/src/x.${suffix}.ts`, source).sources, [
      { file: source, before: source, testsChanged: true },
    ])
  })
}

const SUPPORT = [
  'libs/a/src/test-setup.ts',
  'libs/a/testing/index.ts',
  'libs/a/testing/x.harness.ts',
  'libs/a/src/filter-view-spec-support/module.ts',
  'libs/a/vitest.config.mts',
]
for (const file of SUPPORT) {
  test(`given the changed support file ${file} without a source, when planning, then it is reported`, () => {
    assert.deepEqual(planned(file), { sources: [], unmatched: [file], notMutated: [] })
  })
}

test('given a deleted spec of a renamed source, when planning, then the source is compared with its old path', () => {
  const changes = [
    { before: 'libs/a/src/old.pipe.ts', after: 'libs/a/src/new.pipe.ts' },
    { before: 'libs/a/src/old.spec.ts' },
  ]

  assert.deepEqual(mutationPlan(changes, (file) => file === 'libs/a/src/new.pipe.ts').sources, [
    { file: 'libs/a/src/new.pipe.ts', before: 'libs/a/src/old.pipe.ts', testsChanged: true },
  ])
})

test('given a changed spec in src/lib, when planning, then the source beside it is mutated', () => {
  assert.deepEqual(mutated('libs/a/src/lib/x.spec.ts', 'libs/a/src/lib/x.ts'), ['libs/a/src/lib/x.ts'])
})

test('given a changed .test.tsx spec, when planning, then the tsx source is mutated', () => {
  assert.deepEqual(mutated('libs/a/src/lib/view.test.tsx', 'libs/a/src/lib/view.tsx'), ['libs/a/src/lib/view.tsx'])
})

test('given a changed excluded file, when planning, then it is listed as not mutated', () => {
  const generated = 'libs/a/src/lib/generated/api.ts'

  assert.deepEqual(planned(generated, generated), { sources: [], unmatched: [], notMutated: [generated] })
})

test('given changed sources in two libs, when planning, then both are mutated', () => {
  const changed = ['libs/b/src/lib/y.ts', 'libs/a/src/lib/x.ts']
  const changes = changed.map((file) => ({ before: file, after: file }))

  const plan = mutationPlan(changes, (file) => changed.includes(file))

  assert.deepEqual(
    plan.sources.map(({ file }) => file),
    ['libs/a/src/lib/x.ts', 'libs/b/src/lib/y.ts']
  )
})
