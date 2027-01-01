const assert = require('node:assert/strict')
const { test } = require('node:test')
const { mutationSummary } = require('./mutation-summary.js')

const mutant = (status, line) => ({ status, mutatorName: 'StringLiteral', location: { start: { line } } })
const report = (...mutants) => ({ files: { 'src/app/a.ts': { mutants } } })

test('given detected and undetected mutants, when summarised, then the score and the survivors are shown', () => {
  const summary = mutationSummary(report(mutant('Killed', 1), mutant('Survived', 2), mutant('Ignored', 3)))

  assert.match(summary, /Score: \*\*33\.3 %\*\* \(1 of 3 mutants detected\)/)
  assert.match(summary, /- Survived: src\/app\/a\.ts:2 StringLiteral\n- Ignored: src\/app\/a\.ts:3 StringLiteral\n$/)
})

test('given a timed out and an uncovered mutant, when summarised, then only the uncovered one is undetected', () => {
  const summary = mutationSummary(report(mutant('Timeout', 1), mutant('NoCoverage', 2)))

  assert.match(summary, /\(1 of 2 mutants detected\)/)
  assert.match(summary, /- NoCoverage: src\/app\/a\.ts:2 StringLiteral\n$/)
})

test('given no valid mutant, when summarised, then that is said', () => {
  assert.equal(mutationSummary(report()), '## Mutation testing\n\nNo mutants to test.\n')
})

test('given a static mutant that the run left out, when summarised, then it is only counted in a note', () => {
  const ignored = { ...mutant('Ignored', 1), static: true, coveredBy: [] }

  const summary = mutationSummary(report(ignored, mutant('Killed', 2)))

  assert.match(summary, /\(1 of 1 mutants detected\)\n\nStatic mutants ignored: 1\. They are tested only where/)
  assert.doesNotMatch(summary, /- Ignored/)
})

test('given only static mutants that the run left out, when summarised, then there is no score', () => {
  const ignored = { ...mutant('Ignored', 1), static: true, coveredBy: [] }

  assert.equal(
    mutationSummary(report(ignored)),
    '## Mutation testing\n\nNo mutants to test.\nStatic mutants ignored: 1. They are tested only where a pull request changes their line.\n'
  )
})

test('given a mutant that crashed the tests, when summarised, then it is undetected and its reason is shown', () => {
  const crashed = { ...mutant('RuntimeError', 1), statusReason: 'worker\n  exited' }

  assert.match(mutationSummary(report(crashed)), /- RuntimeError: src\/app\/a\.ts:1 StringLiteral \(worker exited\)\n$/)
})
