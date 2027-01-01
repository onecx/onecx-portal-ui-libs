// Runs Stryker on single source files and fails on every mutant that is neither detected nor accepted.
const { spawnSync } = require('node:child_process')
const { existsSync, readFileSync, rmSync } = require('node:fs')
const { join, relative, resolve } = require('node:path')
const { applyAccepted, parseAccepted, withText } = require('./mutation-accepted.js')
const { splitDebugLogs } = require('./mutation-debug-logs.js')
const { isSource } = require('./mutation-sources.js')

const ROOT = join(__dirname, '..')
const STRYKER = 'node_modules/@stryker-mutator/core/bin/stryker.js'

function startStryker(lib, files, extraEnv, options = []) {
  const report = `reports/mutation/${lib}/mutation.json`
  rmSync(report, { force: true })
  const args = [STRYKER, 'run', 'stryker.config.mjs', '--mutate', files.join(','), ...options]
  const env = { ...process.env, ...extraEnv, MUTATION_LIB: lib }
  const { status } = spawnSync(process.execPath, args, { stdio: 'inherit', env })
  return status === 0 && existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : undefined
}

// Stryker fails if no spec imports any of the files. With all specs of the lib, their mutants are reported instead.
// `options` are further arguments of `stryker run`.
function runStryker(lib, files, { start = startStryker, print = console.log, options = [] } = {}) {
  const related = start(lib, files, {}, options)
  if (related) return related
  print(`Stryker failed for ${lib}, running it again with all specs of the lib`)
  return start(lib, files, { MUTATION_ALL_TESTS: 'true' }, options)
}

function git(args) {
  return spawnSync('git', ['--literal-pathspecs', ...args], { cwd: ROOT, encoding: 'utf8' }).stdout ?? ''
}

/** Whether git knows the path as a file that was deleted, compared with origin/main or the index. */
function isDeletedFile(path) {
  const diff = ['diff', '--merge-base', 'origin/main', '--no-renames', '--diff-filter=D', '--name-only', '--', path]
  return [git(diff), git(['ls-files', '--deleted', '--', path])].some((out) => out.split('\n').includes(path))
}

function openMutants(report, entries, note) {
  const { judged, leftOut } = splitDebugLogs(report)
  if (leftOut.length > 0) note(`mutants in debug log calls left out: ${leftOut.length}`)
  const mutants = judged.map((mutant) => withText(report, mutant))
  const undetected = mutants.filter(({ status }) => status !== 'Killed' && status !== 'Timeout')
  return applyAccepted(undetected, entries).open
}

/** Returns the open mutants of one lib, or `undefined` if they could not be determined. */
function checkLib(lib, files, { entries, run, print }) {
  try {
    const report = run(lib, files)
    return report && openMutants(report, entries, (text) => print(`${lib}: ${text}`))
  } catch (error) {
    print(`error in ${lib}: ${error.message}`)
    return undefined
  }
}

/** Prints why a path is not checked and returns the paths that cannot be skipped. */
function reportSkipped(paths, { exists, isDeleted, print }) {
  const missing = paths.filter((path) => !exists(path))
  const deleted = missing.filter((path) => isDeleted(path))
  const unknown = missing.filter((path) => !deleted.includes(path))
  deleted.forEach((path) => print(`skipped (deleted file): ${path}`))
  unknown.forEach((path) => print(`error (no such file): ${path}`))
  const outside = paths.filter((path) => exists(path) && !isSource(path))
  outside.forEach((path) => print(`skipped (not in mutation scope): ${path}`))
  return unknown
}

function checkSources(sources, options) {
  const open = []
  let checked = 0
  let failed = false
  for (const [lib, files] of Map.groupBy(sources, (path) => path.split('/')[1])) {
    const mutants = checkLib(lib, files, options)
    failed ||= !mutants
    checked += mutants ? files.length : 0
    open.push(...(mutants ?? []))
  }
  return { open, checked, failed }
}

/** Returns the exit code: 0 nothing open, 1 open mutants, 2 the check is incomplete. */
function checkFiles(args, entries, options = {}) {
  const { run = runStryker, exists = existsSync, isDeleted = isDeletedFile, print = console.log } = options
  if (args.length === 0) {
    print('usage: npm run mutation:files -- <file> [<file> ...]')
    return 2
  }
  const paths = [...new Set(args.map((path) => relative(ROOT, resolve(ROOT, path))))]
  const unknown = reportSkipped(paths, { exists, isDeleted, print })
  const sources = paths.filter((path) => exists(path) && isSource(path))
  const { open, checked, failed } = checkSources(sources, { entries, run, print })
  open.forEach((m) => print(`${m.file}:${m.location.start.line} ${m.mutatorName}: ${m.original} -> ${m.mutated}`))
  print(`checked files: ${checked} of ${paths.length}`)
  if (failed || unknown.length > 0) return 2
  return open.length > 0 ? 1 : 0
}

function main(args) {
  try {
    const entries = parseAccepted(readFileSync('tools/mutation-accepted.json', 'utf8'))
    return checkFiles(args, entries)
  } catch (error) {
    console.error(error.message)
    return 2
  }
}

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2))
}

module.exports = { checkFiles, runStryker }
