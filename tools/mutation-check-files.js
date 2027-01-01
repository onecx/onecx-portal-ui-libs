// Runs Stryker on single source files and fails on every mutant that is neither detected nor accepted.
const { spawnSync } = require('node:child_process')
const { existsSync, readFileSync, rmSync } = require('node:fs')
const { applyAccepted, parseAccepted, withText } = require('./mutation-accepted.js')
const { isSource } = require('./mutation-sources.js')

const STRYKER = 'node_modules/@stryker-mutator/core/bin/stryker.js'

function runStryker(lib, files) {
  const report = `reports/mutation/${lib}/mutation.json`
  rmSync(report, { force: true })
  const args = [STRYKER, 'run', 'stryker.config.mjs', '--mutate', files.join(',')]
  const env = { ...process.env, MUTATION_LIB: lib }
  const { status } = spawnSync(process.execPath, args, { stdio: 'inherit', env })
  return status === 0 && existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : undefined
}

function openMutants(report, entries) {
  const mutants = Object.entries(report.files).flatMap(([file, content]) =>
    content.mutants.map((mutant) => withText(report, { ...mutant, file }))
  )
  const undetected = mutants.filter(({ status }) => status !== 'Killed' && status !== 'Timeout')
  return applyAccepted(undetected, entries).open
}

/** Returns the exit code: 0 nothing open, 1 open mutants, 2 Stryker failed. */
function checkFiles(paths, entries, { run = runStryker, exists = existsSync, print = console.log } = {}) {
  paths.filter((path) => !exists(path)).forEach((path) => print(`skipped (file does not exist): ${path}`))
  const existing = paths.filter((path) => exists(path))
  existing.filter((path) => !isSource(path)).forEach((path) => print(`skipped (not in mutation scope): ${path}`))
  const open = []
  for (const [lib, files] of Map.groupBy(existing.filter(isSource), (path) => path.split('/')[1])) {
    const report = run(lib, files)
    if (!report) return 2
    open.push(...openMutants(report, entries))
  }
  open.forEach((m) => print(`${m.file}:${m.location.start.line} ${m.mutatorName}: ${m.original} -> ${m.mutated}`))
  return open.length > 0 ? 1 : 0
}

if (require.main === module) {
  const entries = parseAccepted(readFileSync('tools/mutation-accepted.json', 'utf8'))
  process.exitCode = checkFiles(process.argv.slice(2), entries)
}

module.exports = { checkFiles }
