const assert = require('node:assert/strict')
const { test } = require('node:test')
const { parseLines } = require('./mutation-changes.js')
const { judgeStatic } = require('./mutation-static.js')
const { newlyUndetected, sortMutants, verdict } = require('./mutation-verdict.js')

const FILE = 'libs/a/src/a.ts'
const SOURCE = ['first()', 'second()', 'third()'].join('\n')
const ENTRY = { file: FILE, mutator: 'BlockStatement', original: 'second()', mutated: '{}()', reason: 'r' }

const mutant = (status, line, extra = {}) => ({
  status,
  mutatorName: 'BlockStatement',
  replacement: '{}',
  location: { start: { line, column: 1 }, end: { line, column: 7 } },
  ...extra,
})
const report = (...mutants) => ({ files: { [FILE]: { source: SOURCE, mutants } } })
const startLines = (mutants) => mutants.map(({ location }) => location.start.line)

// Line 2 is new.
const sources = ({ testsChanged = false } = {}) =>
  new Map([[FILE, { before: FILE, testsChanged, lines: parseLines('@@ -1,0 +2 @@\n+second()\n') }]])
const sorted = (mutants, { entries = [], testsChanged } = {}) =>
  sortMutants(report(...mutants), sources({ testsChanged }), entries)
const result = (mutants, options) => verdict({ unmatched: [], notMutated: [], ...sorted(mutants, options) })

test('given an accepted Ignored mutant, when judging, then it passes', () => {
  const { failed, text } = result([mutant('Ignored', 2)], { entries: [ENTRY] })

  assert.equal(failed, false)
  assert.match(text, /Accepted in tools\/mutation-accepted\.json/)
})

test('given an unaccepted Ignored mutant on a new line, when judging, then it fails and is listed once', () => {
  const { failed, text } = result([mutant('Ignored', 2)])

  assert.equal(failed, true)
  assert.equal(text.match(/- Ignored: /g).length, 1)
})

test('given an unaccepted Ignored mutant on an old line, when judging, then both remedies are named', () => {
  const { failed, text } = result([mutant('Ignored', 3)])

  assert.equal(failed, true)
  assert.match(text, /Remove the Stryker comment or setting\..*angular ignorer.*dev-docs\/testing\/mutation\.md/)
})

test('given a static mutant that the run left out, when judging, then it does not count', () => {
  const { failed } = result([mutant('Ignored', 2, { static: true, coveredBy: [] })])

  assert.equal(failed, false)
})

test('given a static mutant that is ignored without coverage data, when judging, then it fails', () => {
  assert.equal(result([mutant('Ignored', 2, { static: true })]).failed, true)
})

test('given a static mutant that a comment hides, when judging static mutants, then it is not run again', () => {
  const hidden = report(mutant('Ignored', 2, { static: true }))

  const judged = judgeStatic(
    hidden,
    () => true,
    () => assert.fail('unexpected run')
  )

  assert.equal(judged, hidden)
})

test('given a survivor on a new line, when judging, then it fails', () => {
  assert.deepEqual(startLines(sorted([mutant('Survived', 2)]).changed), [2])
})

test('given a survivor on an old line and unchanged tests, when judging, then it passes', () => {
  assert.equal(result([mutant('Survived', 3)]).failed, false)
})

test('given a survivor on an old line and changed tests, when sorting, then it is a suspect', () => {
  assert.deepEqual(startLines(sorted([mutant('Survived', 3)], { testsChanged: true }).suspects), [3])
})

test('given a suspect that the merge base detects, when comparing, then the tests are weaker', () => {
  const { suspects } = sorted([mutant('Survived', 3)], { testsChanged: true })

  const weakened = newlyUndetected(suspects, report(mutant('Killed', 2)), sources({ testsChanged: true }))

  assert.deepEqual(startLines(weakened), [3])
})

test('given a suspect that the merge base misses too, when comparing, then it is not listed', () => {
  const { suspects } = sorted([mutant('Survived', 3)], { testsChanged: true })

  assert.deepEqual(newlyUndetected(suspects, report(mutant('Survived', 2)), sources({ testsChanged: true })), [])
})

test('given a suspect that the merge base left out as a debug log, when comparing, then it is not listed', () => {
  const head = ["import { createLogger } from './logger.utils'", 'const logger = other', "logger.debug('a')"]
  const base = [head[0], "const logger = createLogger('a')", head[2]].join('\n')
  const inCall = { location: { start: { line: 3, column: 14 }, end: { line: 3, column: 17 } } }
  const suspects = [{ ...mutant('Survived', 3, inCall), file: FILE }]
  const baseReport = { files: { [FILE]: { source: base, mutants: [mutant('Survived', 3, inCall)] } } }
  const unchanged = new Map([[FILE, { before: FILE, testsChanged: true, lines: parseLines('') }]])

  assert.deepEqual(newlyUndetected(suspects, baseReport, unchanged), [])
})

test('given an entry without a mutant, when judging, then it is listed as unused', () => {
  const { text } = result([mutant('Killed', 2)], { entries: [ENTRY] })

  assert.match(text, /match no undetected mutant/)
})
