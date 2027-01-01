// Runs Stryker the way the pull request check does, on the working directory or on another commit.
const { execFileSync, spawnSync } = require('node:child_process')
const {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
} = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { git } = require('./mutation-changes.js')
const { isSource } = require('./mutation-sources.js')

const REPORTS = 'reports/mutation'
const FIRST_REPORTS = `${REPORTS}-first-run`
const STRYKER = 'node_modules/@stryker-mutator/core/bin/stryker.js'

const isCovered = ({ coveredBy = [] }) => coveredBy.length > 0

// Libs whose first source with a spec only runs at module load.
const COVERED = {
  accelerator: 'libs/accelerator/src/lib/utils/ensure-property.utils.ts',
  'angular-linter-rules': 'libs/angular-linter-rules/src/lib/rules/no-subscribe-assignment.rule.ts',
}

// A source with a spec is always mutated too: without coverage data Stryker writes no usable report.
function coveredSource(directory, lib) {
  const specs = globSync(`libs/${lib}/**/*.{spec,test}.{ts,tsx}`, { cwd: directory }).sort()
  const source =
    COVERED[lib] ??
    specs
      .map((spec) => spec.replace(/\.(spec|test)(\.tsx?)$/, '$2'))
      .find((file) => isSource(file) && existsSync(join(directory, file)))
  if (!source) throw new Error(`lib ${lib} has no source with a spec of the same name`)
  return source
}

function runLib(directory, [lib, targets], options) {
  const covered = coveredSource(directory, lib)
  const mutated = [...new Set([...targets, covered])]
  const reportPath = join(directory, REPORTS, lib, 'mutation.json')
  rmSync(reportPath, { force: true })
  const command = [STRYKER, 'run', 'stryker.config.mjs', '--mutate', mutated.join(','), ...options]
  const env = { ...process.env, MUTATION_LIB: lib }
  const { status } = spawnSync(process.execPath, command, { cwd: directory, stdio: 'inherit', env })
  if (status !== 0) throw new Error(`Stryker failed for ${targets}, see its output above`)
  const report = JSON.parse(readFileSync(reportPath, 'utf8'))
  if (String(report.config?.mutate) !== String(mutated)) throw new Error(`unexpected report for ${lib}`)
  if (!report.files[covered]?.mutants.some(isCovered)) throw new Error(`no spec covers ${covered}`)
  return report
}

// The targets are files, or places in files: `a.ts:1:0-2:5`. The report is about their files.
function run(directory, targets, options = []) {
  const groups = Map.groupBy(targets, (target) => target.split('/')[1])
  const reports = [...groups].map((group) => runLib(directory, group, options))
  const wanted = targets.map((target) => target.split(':')[0])
  const files = reports.flatMap((report) => Object.entries(report.files)).filter(([file]) => wanted.includes(file))
  return { ...reports[0], files: Object.fromEntries(files) }
}

/**
 * Runs Stryker on the files in the directory. It ignores the static mutants: those in code that no test runs
 * between its `beforeEach` and `afterEach`. Each of them needs all tests that load the file.
 */
function mutateFiles(directory, files) {
  rmSync(join(directory, FIRST_REPORTS), { recursive: true, force: true })
  return run(directory, files, ['--ignoreStatic'])
}

/** Runs Stryker on places in the directory, static mutants included. Keeps the report of the run before. */
function mutatePlaces(directory, places) {
  cpSync(join(directory, REPORTS), join(directory, FIRST_REPORTS), { recursive: true, force: true })
  return run(directory, places)
}

// Stryker and specs that load styles need a real `node_modules` directory: Stryker does not follow a linked one.
function linkDependencies(directory) {
  const target = join(directory, 'node_modules')
  mkdirSync(target)
  for (const name of readdirSync('node_modules')) {
    symlinkSync(resolve('node_modules', name), join(target, name))
  }
}

// The installed dependencies fit another commit only if it has the same lock file.
function installAt(commit, directory) {
  if (git('diff', '--name-only', commit, 'HEAD', '--', 'package-lock.json') === '') {
    linkDependencies(directory)
    return
  }
  execFileSync('npm', ['ci', '--ignore-scripts'], { cwd: directory, stdio: 'inherit' })
}

/** Runs Stryker on places in a temporary worktree of the commit, static mutants included. */
function mutatePlacesAt(commit, places) {
  const parent = mkdtempSync(join(tmpdir(), 'mutation-base-'))
  const directory = join(parent, 'checkout')
  try {
    git('worktree', 'add', '--detach', directory, commit)
    installAt(commit, directory)
    return run(directory, places)
  } finally {
    rmSync(parent, { recursive: true, force: true })
    git('worktree', 'prune')
  }
}

module.exports = { mutateFiles, mutatePlaces, mutatePlacesAt }
