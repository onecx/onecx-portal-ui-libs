const assert = require('node:assert/strict')
const { test } = require('node:test')
const { parseLines } = require('./mutation-changes.js')
const { check } = require('./mutation-gate.js')

const FILE = 'libs/a/src/app/a.ts'
const SOURCE = ['first()', 'second()', 'third()', 'fourth()'].join('\n')

const mutant = (status, line, extra = {}) => ({
  status,
  mutatorName: 'BlockStatement',
  replacement: '{}',
  location: { start: { line, column: 1 }, end: { line, column: 7 } },
  ...extra,
})
const report = (...mutants) => ({ files: { [FILE]: { source: SOURCE, mutants } } })
const unexpectedBaseRun = () => assert.fail('the merge base must not be mutated')
const unexpectedSecondRun = () => assert.fail('no static mutant can block')

const options = (overrides) => ({
  plan: { sources: [{ file: FILE, before: FILE, testsChanged: false }], unmatched: [], notMutated: [] },
  entries: [],
  // Line 2 is new, so lines 3 and 4 were lines 2 and 3.
  linesOf: () => parseLines('@@ -1,0 +2 @@\n+second()\n'),
  mutatePlaces: unexpectedSecondRun,
  mutateBase: unexpectedBaseRun,
  ...overrides,
})
const changedTests = {
  plan: { sources: [{ file: FILE, before: FILE, testsChanged: true }], unmatched: [], notMutated: [] },
}

test('given an undetected mutant on a new line, when checking, then it fails and names the mutant', () => {
  for (const status of ['Survived', 'NoCoverage']) {
    const { failed, text } = check(options({ mutateFiles: () => report(mutant(status, 2)) }))

    assert.equal(failed, true)
    assert.ok(text.includes(`${status}: ${FILE}:2 BlockStatement: \`second()\` became \`{}()\``))
  }
})

test('given detected mutants on a new line, when checking, then it passes', () => {
  assert.equal(check(options({ mutateFiles: () => report(mutant('Killed', 2), mutant('Timeout', 2)) })).failed, false)
})

test('given an old undetected mutant and unchanged tests, when checking, then it is listed but passes', () => {
  const { failed, text } = check(options({ mutateFiles: () => report(mutant('Survived', 3)) }))

  assert.equal(failed, false)
  assert.match(text, /- Survived: libs\/a\/src\/app\/a\.ts:3/)
})

test('given changed tests and a mutant the merge base misses too, when checking, then it passes', () => {
  const mutateFiles = () => report(mutant('NoCoverage', 3))
  const mutateBase = () => report(mutant('Survived', 2))

  assert.equal(check(options({ ...changedTests, mutateFiles, mutateBase })).failed, false)
})

test('given changed tests and a mutant the merge base detects, when checking, then it fails', () => {
  const mutateFiles = () => report(mutant('Survived', 3), mutant('Survived', 4))
  const mutateBase = () => report(mutant('Killed', 2), mutant('Survived', 3))

  const { failed, text } = check(options({ ...changedTests, mutateFiles, mutateBase }))

  assert.equal(failed, true)
  assert.match(text, /noticed these mutants before.*\n\n- Survived: libs\/a\/src\/app\/a\.ts:3 .*\n\n/)
})

test('given changed tests that detect everything, when checking, then the merge base is not mutated', () => {
  assert.equal(check(options({ ...changedTests, mutateFiles: () => report(mutant('Killed', 3)) })).failed, false)
})

test('given a mutant hidden by a comment, when checking, then it fails on any line and shows the comment', () => {
  // The last one is static too, but Stryker did not decide to ignore it: the list of covering tests is missing.
  for (const flags of [{}, { static: false }, { static: true }]) {
    const hidden = mutant('Ignored', 3, { statusReason: 'Static mutant', ...flags })
    const { failed, text } = check(options({ mutateFiles: () => report(hidden) }))

    assert.equal(failed, true)
    assert.match(
      text,
      /ignores these mutants.*\n\n- Ignored: libs\/a\/src\/app\/a\.ts:3 BlockStatement \(Static mutant\)/
    )
  }
})

test('given a mutant with an error on a new line, when checking, then it fails and shows the reason', () => {
  const { failed, text } = check(
    options({ mutateFiles: () => report(mutant('RuntimeError', 2, { statusReason: 'crash' })) })
  )

  assert.equal(failed, true)
  assert.match(text, /- RuntimeError: libs\/a\/src\/app\/a\.ts:2 BlockStatement \(crash\)/)
})

test('given changed tests and a mutant with an error in the merge base too, when checking, then it passes', () => {
  const mutateFiles = () => report(mutant('Survived', 3))
  const mutateBase = () => report(mutant('RuntimeError', 2))

  assert.equal(check(options({ ...changedTests, mutateFiles, mutateBase })).failed, false)
})

test('given an accepted mutant and an outdated entry, when checking, then it passes and reports the entry', () => {
  const accepted = { file: FILE, mutator: 'BlockStatement', original: 'second()', mutated: '{}()', reason: 'x' }
  const entries = [accepted, { ...accepted, original: 'removed()' }, { ...accepted, file: 'libs/a/src/app/deleted.ts' }]
  const { failed, text } = check(options({ entries, mutateFiles: () => report(mutant('Survived', 2)) }))

  assert.equal(failed, false)
  assert.match(text, /match no undetected mutant.*\n\n- libs\/a\/src\/app\/a\.ts BlockStatement: `removed\(\)` became/)
  assert.match(text, /- libs\/a\/src\/app\/deleted\.ts BlockStatement/)
})

test('given nothing to mutate, when checking, then it passes without a run and names unchecked tests', () => {
  const plan = { sources: [], unmatched: ['libs/a/src/app/b.spec.ts'], notMutated: ['libs/a/src/app/b.html'] }
  const { failed, text } = check(options({ plan, mutateFiles: () => assert.fail('must not run') }))

  assert.equal(failed, false)
  assert.match(text, /not checked:\n\n- libs\/a\/src\/app\/b\.spec\.ts/)
  assert.match(text, /cannot judge:\n\n- libs\/a\/src\/app\/b\.html/)
})

test('given a mutant that spans lines, when checking, then the whole lines are shown before and after', () => {
  const location = { start: { line: 1, column: 6 }, end: { line: 2, column: 9 } }
  const { text } = check(options({ mutateFiles: () => report(mutant('Survived', 1, { location })) }))

  assert.ok(text.includes('`first() second()` became `first{}`'))
})

test('given a source with a line break that git does not count, when checking, then it is refused', () => {
  for (const lineBreak of ['\u2028', '\u2029', '\r']) {
    const files = { [FILE]: { source: `first()${lineBreak}second()`, mutants: [mutant('Killed', 1)] } }

    assert.throws(() => check(options({ mutateFiles: () => ({ files }) })), /a\.ts contains a line break/)
  }
})

test('given a source with Windows line breaks, when checking, then it is accepted', () => {
  const files = { [FILE]: { source: 'first()\r\nsecond()', mutants: [mutant('Killed', 1)] } }

  assert.equal(check(options({ mutateFiles: () => ({ files }) })).failed, false)
})

test('given a changed file with a name of Stryker, when checking, then it fails without a source to mutate too', () => {
  const plan = { sources: [], unmatched: [], notMutated: [], aware: ['libs/a/src/app/b.spec.ts'] }
  const { failed, text } = check(options({ plan }))

  assert.equal(failed, true)
  assert.match(text, /names of Stryker.*\n\n- libs\/a\/src\/app\/b\.spec\.ts/)
})
