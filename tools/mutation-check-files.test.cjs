const assert = require('node:assert/strict')
const { test } = require('node:test')
const { checkFiles } = require('./mutation-check-files.js')

const FILE = 'libs/a/src/x.ts'
const mutant = {
  status: 'Survived',
  mutatorName: 'BlockStatement',
  replacement: '{}',
  location: { start: { line: 1, column: 1 }, end: { line: 1, column: 4 } },
}
const report = { files: { [FILE]: { source: 'a()', mutants: [mutant] } } }
const accepted = { file: FILE, mutator: 'BlockStatement', original: 'a()', mutated: '{}', reason: 'x' }

function createFakes() {
  const runs = []
  const printed = []
  const run = (lib, files) => {
    runs.push({ lib, files })
    return report
  }
  return { runs, printed, options: { run, exists: () => true, print: (line) => printed.push(line) } }
}

test('given a deleted file, when checking, then it is skipped and the exit code is 0', () => {
  const { printed, options } = createFakes()

  const code = checkFiles([FILE], [], { ...options, exists: () => false, isDeleted: () => true })

  assert.equal(code, 0)
  assert.deepEqual(printed, [`skipped (deleted file): ${FILE}`, 'checked files: 0 of 1'])
})

test('given a harness file, when checking, then Stryker is not run and the exit code is 0', () => {
  const { runs, options } = createFakes()

  const code = checkFiles(['libs/a/testing/x.harness.ts'], [], options)

  assert.equal(code, 0)
  assert.deepEqual(runs, [])
})

test('given a survived mutant, when checking, then it is printed and the exit code is 1', () => {
  const { printed, options } = createFakes()

  const code = checkFiles([FILE], [], options)

  assert.equal(code, 1)
  assert.deepEqual(printed, [`${FILE}:1 BlockStatement: a() -> {}`, 'checked files: 1 of 1'])
})

test('given an accepted mutant, when checking, then the exit code is 0', () => {
  const { options } = createFakes()

  const code = checkFiles([FILE], [accepted], options)

  assert.equal(code, 0)
})

test('given a failed Stryker run, when checking, then the exit code is 2', () => {
  const { options } = createFakes()

  const code = checkFiles([FILE], [], { ...options, run: () => undefined })

  assert.equal(code, 2)
})
