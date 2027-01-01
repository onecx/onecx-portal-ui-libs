const assert = require('node:assert/strict')
const { test } = require('node:test')
const { parseLines } = require('./mutation-changes.js')
const { check } = require('./mutation-gate.js')

const FILE = 'libs/a/src/app/a.ts'
const SOURCE = ['first()', 'second()', 'third()', 'fourth()'].join('\n')
const STATIC = { static: true, coveredBy: [] }

const mutant = (status, line, extra = {}) => ({
  status,
  mutatorName: 'BlockStatement',
  replacement: '{}',
  location: { start: { line, column: 1 }, end: { line, column: 7 } },
  ...extra,
})
const report = (...mutants) => ({ files: { [FILE]: { source: SOURCE, mutants } } })

// Line 2 is new. `runs` are the results for all lines, for the static mutants, and for the merge base.
function checkRuns(testsChanged, runs) {
  const places = {}
  const run = (name) => (list) => {
    places[name] = list
    return runs[name] ?? assert.fail(`unexpected run: ${name}`)
  }
  const result = check({
    plan: { sources: [{ file: FILE, before: FILE, testsChanged }], unmatched: [], notMutated: [] },
    entries: [],
    linesOf: () => parseLines('@@ -1,0 +2 @@\n+second()\n'),
    mutateFiles: run('files'),
    mutatePlaces: run('places'),
    mutateBase: run('base'),
  })
  return { ...result, places }
}

test('given a static mutant on a new line that no test notices, when checking, then it fails', () => {
  const { failed, text, places } = checkRuns(false, {
    files: report(mutant('Ignored', 2, STATIC)),
    places: report(mutant('Survived', 2, STATIC)),
  })

  assert.equal(failed, true)
  assert.match(text, /- Survived: libs\/a\/src\/app\/a\.ts:2 BlockStatement/)
  assert.deepEqual(places.places, [`${FILE}:2:0-2:6`])
})

test('given a static mutant on a new line that a test notices, when checking, then it passes', () => {
  const { failed, text } = checkRuns(false, {
    files: report(mutant('Ignored', 2, STATIC), mutant('Killed', 3)),
    places: report(mutant('Killed', 2, STATIC)),
  })

  assert.equal(failed, false)
  assert.match(text, /2 of 2 mutants detected/)
})

test('given a static mutant on an old line and unchanged tests, when checking, then it is only counted', () => {
  const { failed, text } = checkRuns(false, { files: report(mutant('Ignored', 3, STATIC)) })

  assert.equal(failed, false)
  assert.match(text, /unchanged lines ignored: 1/)
})

test('given a test that moved into beforeAll and lost its assertion, when checking, then it fails', () => {
  const { failed, text, places } = checkRuns(true, {
    files: report(mutant('Ignored', 3, STATIC)),
    places: report(mutant('Survived', 3, STATIC)),
    base: report(mutant('Killed', 2)),
  })

  assert.equal(failed, true)
  assert.match(text, /noticed these mutants before/)
  assert.deepEqual(places.base, [`${FILE}:2:0-2:6`])
})

test('given a static mutant the merge base misses too, when checking, then it passes', () => {
  const { failed } = checkRuns(true, {
    files: report(mutant('Ignored', 3, STATIC)),
    places: report(mutant('Survived', 3, STATIC)),
    base: report(mutant('Survived', 2, STATIC)),
  })

  assert.equal(failed, false)
})

test('given a mutant that only the result of beforeAll shows, when checking, then all tests judge it', () => {
  const alsoCovered = { static: true, coveredBy: ['1'] }
  const { failed } = checkRuns(false, {
    files: report(mutant('Survived', 2, alsoCovered)),
    places: report(mutant('Killed', 2, alsoCovered)),
  })

  assert.equal(failed, false)
})

test('given a second run without the static mutant, when checking, then it refuses to judge', () => {
  assert.throws(
    () => checkRuns(false, { files: report(mutant('Ignored', 2, STATIC)), places: report() }),
    /did not judge the static mutant at libs\/a\/src\/app\/a\.ts:2:0-2:6/
  )
})
