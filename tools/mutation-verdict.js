// Decides which mutants of a pull request run block it, see dev-docs/testing/mutation.md.
const { existsSync } = require('node:fs')
const { applyAccepted, withText } = require('./mutation-accepted.js')
const { splitDebugLogs } = require('./mutation-debug-logs.js')
const { identity } = require('./mutation-place.js')
const { allMutants, describe, isStatic, isUndetected } = require('./mutation-summary.js')

// A Stryker comment or setting ignores these. A person can accept them, for example the Angular options objects.
const isHidden = ({ status }) => status === 'Ignored'

/**
 * Sorts the undetected mutants of the pull request. `sources` maps each mutated file to its entry of the mutation plan
 * and its `lines`. `suspects` were not touched, but a test of their source was: they block if the merge base detects
 * them. Static mutants that the run left out do not count.
 */
function sortMutants(report, sources, entries) {
  const undetected = allMutants(report)
    .map((mutant) => withText(report, mutant))
    .filter(isUndetected)
  const { accepted, open, unused } = applyAccepted(undetected, entries)
  const survived = open.filter((mutant) => !isHidden(mutant))
  const isChanged = ({ file, location: { start, end } }) => sources.get(file).lines.touches(start.line, end.line)
  const untouched = survived.filter((mutant) => !isChanged(mutant))
  return {
    hidden: open.filter(isHidden),
    changed: survived.filter(isChanged),
    suspects: untouched.filter(({ file }) => sources.get(file).testsChanged),
    accepted,
    unused: unused.filter(({ file }) => sources.has(file) || !existsSync(file)),
  }
}

/** The suspects that are not undetected in the merge base too. Lines are matched through the diff. */
function newlyUndetected(suspects, baseReport, sources) {
  // With the mutants in debug logs: the merge base may have left out what HEAD judges, if a logger changed.
  const { judged, leftOut } = splitDebugLogs(baseReport)
  const known = [...judged, ...leftOut].filter(isUndetected)
  const before = new Set(known.map((mutant) => identity(mutant.file, mutant)))
  return suspects.filter((mutant) => {
    const source = sources.get(mutant.file)
    return !before.has(identity(source.before, mutant, source.lines.before))
  })
}

const listed = (mutant) => `${describe(mutant)}: \`${mutant.original}\` became \`${mutant.mutated}\``

const section = (title, lines) => (lines.length > 0 ? [title, '', ...lines, ''] : [])

const files = (paths) => paths.map((path) => `- ${path}`)

const HIDDEN =
  'Stryker ignores these mutants. Remove the Stryker comment or setting. For a mutant of the angular ignorer, add an entry to tools/mutation-accepted.json, see dev-docs/testing/mutation.md:'

/** The result of the check, as a flag and as Markdown. */
function verdict({ unmatched, notMutated, aware = [], ...mutants }) {
  const { hidden = [], changed = [], weakened = [], accepted = [], unused = [] } = mutants
  const failed = aware.length + hidden.length + changed.length + weakened.length > 0
  const lines = [
    `## Mutation check: ${failed ? 'failed' : 'passed'}`,
    '',
    ...section('Remove the names of Stryker from these files. They let a test detect the mutation run:', files(aware)),
    ...section('No test notices these mutants on lines this pull request adds or changes:', changed.map(listed)),
    ...section(
      'The tests noticed these mutants before this pull request changed the tests, and do not any more:',
      weakened.map(listed)
    ),
    ...section(HIDDEN, hidden.map(listed)),
    ...section('Accepted in tools/mutation-accepted.json:', accepted.map(listed)),
    ...section(
      'Entries of tools/mutation-accepted.json that match no undetected mutant. A person should remove them:',
      unused.map(
        ({ file, mutator, original, mutated }) => `- ${file} ${mutator}: \`${original}\` became \`${mutated}\``
      )
    ),
    ...section('Changed test files without a source of that name, not checked:', files(unmatched)),
    ...section('Changed files this check cannot judge:', files(notMutated)),
  ]
  return { failed, text: lines.join('\n') }
}

module.exports = { newlyUndetected, sortMutants, verdict }
