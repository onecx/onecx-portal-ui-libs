const assert = require('node:assert/strict')
const { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { test } = require('node:test')
const { mutateFiles, mutatePlaces } = require('./mutation-run.js')

const COVERED = 'libs/a/src/covered.ts'
const FILE = 'libs/a/src/a.ts'
const OTHER = 'libs/a/src/b.ts'
const REPORT = 'reports/mutation/a/mutation.json'
const covered = { mutants: [{ status: 'Killed', coveredBy: ['1'] }] }
const report = (...files) => ({
  config: { mutate: [...files, COVERED] },
  files: { ...Object.fromEntries(files.map((file) => [file, { mutants: [] }])), [COVERED]: covered },
})
const write = (content) => `require('node:fs').writeFileSync('${REPORT}', '${JSON.stringify(content)}')`

function project(context, code) {
  const directory = mkdtempSync(join(tmpdir(), 'mutation-run-'))
  context.after(() => rmSync(directory, { recursive: true }))
  for (const folder of ['node_modules/@stryker-mutator/core/bin', 'reports/mutation/a', 'libs/a/src']) {
    mkdirSync(join(directory, folder), { recursive: true })
  }
  writeFileSync(join(directory, COVERED), '')
  writeFileSync(join(directory, 'libs/a/src/covered.spec.ts'), '')
  writeFileSync(join(directory, 'node_modules/@stryker-mutator/core/bin/stryker.js'), code)
  return directory
}

test('given a report about the files, when running, then the added source is left out', (context) => {
  const directory = project(context, write(report(FILE, OTHER)))

  assert.deepEqual(Object.keys(mutateFiles(directory, [FILE, OTHER]).files), [FILE, OTHER])
})

test('given files of two libs, when running, then one report has the files of both', (context) => {
  const second = 'libs/b/src/b.ts'
  const content = { config: { mutate: [second, 'libs/b/src/covered.ts'] }, files: {} }
  content.files = { [second]: { mutants: [] }, 'libs/b/src/covered.ts': covered }
  const code = `const first = process.env.MUTATION_LIB === 'a'
  require('node:fs').writeFileSync(
    'reports/mutation/' + process.env.MUTATION_LIB + '/mutation.json',
    first ? '${JSON.stringify(report(FILE))}' : '${JSON.stringify(content)}'
  )`
  const directory = project(context, code)
  mkdirSync(join(directory, 'reports/mutation/b'), { recursive: true })
  mkdirSync(join(directory, 'libs/b/src'), { recursive: true })
  writeFileSync(join(directory, 'libs/b/src/covered.ts'), '')
  writeFileSync(join(directory, 'libs/b/src/covered.spec.ts'), '')

  assert.deepEqual(Object.keys(mutateFiles(directory, [FILE, second]).files), [FILE, second])
})

test('given a lib without a source that has a spec, when running, then it fails and names the lib', (context) => {
  const directory = project(context, '')

  assert.throws(() => mutateFiles(directory, ['libs/c/src/c.ts']), /lib c has no source with a spec of the same name/)
})

test('given the added source itself, when running, then its mutants are kept', (context) => {
  const directory = project(context, write(report()))

  assert.deepEqual(mutateFiles(directory, [COVERED]).files, { [COVERED]: covered })
})

test('given a crash after the report, when running, then it fails', (context) => {
  const directory = project(context, `${write(report(FILE))}; process.exit(1)`)

  assert.throws(() => mutateFiles(directory, [FILE]), /Stryker failed/)
})

test('given only the report of an earlier run, when running, then it fails', (context) => {
  const directory = project(context, '')
  writeFileSync(join(directory, REPORT), JSON.stringify(report(FILE)))

  assert.throws(() => mutateFiles(directory, [FILE]), /ENOENT/)
})

test('given a report about other files, when running, then it fails', (context) => {
  const directory = project(context, write(report(OTHER)))

  assert.throws(() => mutateFiles(directory, [FILE]), /unexpected report for a/)
})

test('given a report without coverage data, when running, then it fails', (context) => {
  const uncovered = { mutants: [{ status: 'Timeout' }] }
  const directory = project(context, write({ ...report(FILE), files: { [COVERED]: uncovered } }))

  assert.throws(() => mutateFiles(directory, [FILE]), /no spec covers/)
})

test('given places in a file, when running, then the report before is kept', (context) => {
  const places = [`${FILE}:1:0-1:5`]
  const directory = project(context, write({ config: { mutate: [...places, COVERED] }, files: report(FILE).files }))
  writeFileSync(join(directory, 'reports/mutation/a/mutation.html'), '')

  assert.deepEqual(Object.keys(mutatePlaces(directory, places).files), [FILE])
  assert.equal(existsSync(join(directory, 'reports/mutation-first-run/a/mutation.html')), true)
})

test('given files, when running, then static mutants are ignored', (context) => {
  const code = `if (process.argv.includes('--ignoreStatic')) process.exit(1); ${write(report(FILE))}`
  const directory = project(context, code)

  assert.throws(() => mutateFiles(directory, [FILE]), /Stryker failed/)
})
