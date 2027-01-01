const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const { applyAccepted, parseAccepted } = require('./mutation-accepted.js')

const entry = {
  file: 'src/app/a.ts',
  mutator: 'BooleanLiteral',
  original: 'const quiet = true',
  mutated: 'const quiet = false',
  reason: 'only changes a log level',
}
const mutant = { file: entry.file, mutatorName: entry.mutator, original: entry.original, mutated: entry.mutated }

test('given the committed list, when parsing, then every entry is complete', () => {
  assert.ok(Array.isArray(parseAccepted(readFileSync(join(__dirname, 'mutation-accepted.json'), 'utf8'))))
})

test('given an entry without a reason, when parsing, then it is refused', () => {
  assert.throws(() => parseAccepted(JSON.stringify([{ ...entry, reason: ' ' }])), /reason missing/)
})

test('given an entry for a mutant, when applying, then the mutant is accepted whatever its line', () => {
  assert.deepEqual(applyAccepted([mutant], [entry]), { accepted: [mutant], open: [], unused: [] })
})

test('given another mutation or source text, when applying, then the mutant stays open', () => {
  const others = [
    { ...mutant, mutated: 'const quiet = !true' },
    { ...mutant, original: 'const loud = true' },
  ]

  assert.deepEqual(applyAccepted(others, [entry]), { accepted: [], open: others, unused: [entry] })
})

test('given two equal mutants and one entry, when applying, then both stay open', () => {
  const equal = [mutant, { ...mutant }]

  assert.deepEqual(applyAccepted(equal, [entry]), { accepted: [], open: equal, unused: [] })
})

test('given two equal mutants and three entries, when applying, then both are accepted and one entry is unused', () => {
  const equal = [mutant, { ...mutant }]

  assert.deepEqual(applyAccepted(equal, [entry, entry, entry]), { accepted: equal, open: [], unused: [entry] })
})
