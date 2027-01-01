const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { test } = require('node:test')
const { checkFiles, runStryker } = require('./mutation-check-files.js')

const FILE = 'libs/a/src/x.ts'
const mutant = {
  status: 'NoCoverage',
  mutatorName: 'BlockStatement',
  replacement: '{}',
  location: { start: { line: 1, column: 1 }, end: { line: 1, column: 4 } },
}
const report = { files: { [FILE]: { source: 'a()', mutants: [mutant] } } }

function createFakes() {
  const runs = []
  const printed = []
  const run = (lib, files) => {
    runs.push(...files)
    return report
  }
  return { runs, printed, options: { run, exists: () => true, print: (line) => printed.push(line) } }
}

test('given a path with ./ and the same absolute path, when checking, then the file is run once', () => {
  const { runs, options } = createFakes()

  const code = checkFiles([`./${FILE}`, resolve(__dirname, '..', FILE)], [], options)

  assert.equal(code, 1)
  assert.deepEqual(runs, [FILE])
})

test('given no file, when checking, then the exit code is 2', () => {
  const { options } = createFakes()

  const code = checkFiles([], [], options)

  assert.equal(code, 2)
})

test('given a path git does not know as deleted, when checking, then the exit code is 2', () => {
  const { options } = createFakes()

  const code = checkFiles(['libs/a/src/no-such-file.ts'], [], { ...options, exists: () => false })

  assert.equal(code, 2)
})

test('given a failing lib after one with open mutants, when checking, then they are printed and the exit code is 2', () => {
  const { printed, options } = createFakes()
  const run = (lib) => (lib === 'a' ? report : undefined)

  const code = checkFiles([FILE, 'libs/b/src/y.ts'], [], { ...options, run })

  assert.equal(code, 2)
  assert.deepEqual(printed, [`${FILE}:1 BlockStatement: a() -> {}`, 'checked files: 1 of 2'])
})

test('given a corrupt report, when checking, then the exit code is 2', () => {
  const { options } = createFakes()
  const run = () => JSON.parse('{')

  const code = checkFiles([FILE], [], { ...options, run })

  assert.equal(code, 2)
})

test('given a corrupt accepted list, when running the command, then the exit code is 2', (context) => {
  const root = mkdtempSync(join(tmpdir(), 'mutation-check-'))
  context.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'tools'))
  writeFileSync(join(root, 'tools/mutation-accepted.json'), '[')

  const { status } = spawnSync(process.execPath, [join(__dirname, 'mutation-check-files.js'), FILE], { cwd: root })

  assert.equal(status, 2)
})

test('given no report for the related specs, when running Stryker, then it is run with all specs', () => {
  const start = (lib, files, env, options) => (env.MUTATION_ALL_TESTS && options[0] === '--x' ? report : undefined)

  const result = runStryker('a', [FILE], { start, print: () => {}, options: ['--x'] })

  assert.equal(result, report)
})
